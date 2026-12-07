// Sauvegarde et partage des recettes de l'application Popote, dans un bucket R2.
//   devices/<deviceId>.json  copie des données d'un téléphone
//   images/<nom>             photos des recettes
//   pins/<pinHash>           codes déjà attribués
// Seules les recettes (et leurs photos) sont redistribuées ; planning et courses restent privés.
import { getCloudflareContext } from "@opennextjs/cloudflare";

type StoredObject = {
  body: ReadableStream;
  text(): Promise<string>;
  httpMetadata?: { contentType?: string };
};

/** Sous-ensemble de l'API R2 utilisé ici. */
export type Bucket = {
  get(key: string): Promise<StoredObject | null>;
  head(key: string): Promise<object | null>;
  put(
    key: string,
    value: string | ArrayBuffer,
    options?: { onlyIf?: Headers; httpMetadata?: { contentType: string } },
  ): Promise<object | null>;
  delete(keys: string[]): Promise<void>;
  list(options: { prefix: string; cursor?: string }): Promise<{
    objects: { key: string }[];
    truncated: boolean;
    cursor?: string;
  }>;
};

type Recipe = {
  id: string;
  imagePath: string | null;
  ownerDeviceId: string;
  ownerPinHash: string;
  lastModified: number;
  ingredients: { ingredientId: string }[];
};

type Ingredient = { id: string };

type DeviceFile = {
  deviceId: string;
  recipes: Recipe[];
  ingredients: Ingredient[];
  mealPlan: unknown[];
  shopping: unknown[];
};

const MAX_BACKUP_BYTES = 2_000_000;
const MAX_IMAGE_BYTES = 10_000_000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PIN_HASH = /^[0-9a-f]{64}$/;
const IMAGE_NAME = /^[0-9a-f-]{36}\.[a-z0-9]{1,8}$/i;

export const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

const fail = (status: number, error: string) => json({ error }, status);

function sameSecret(received: string, expected: string): boolean {
  const a = new TextEncoder().encode(received);
  const b = new TextEncoder().encode(expected);
  let difference = a.length ^ b.length;
  for (let i = 0; i < b.length; i++) difference |= (a[i] ?? 0) ^ b[i];
  return difference === 0;
}

/** Vérifie la clé de l'application avant d'ouvrir le stockage. */
export async function withBucket(
  request: Request,
  handle: (bucket: Bucket) => Promise<Response>,
): Promise<Response> {
  const env = getCloudflareContext().env as unknown as {
    POPOTE_BUCKET?: Bucket;
    POPOTE_API_TOKEN?: string;
  };
  if (!env.POPOTE_BUCKET || !env.POPOTE_API_TOKEN) return fail(503, "non configuré");
  const received = request.headers.get("authorization") ?? "";
  if (!sameSecret(received, `Bearer ${env.POPOTE_API_TOKEN}`)) return fail(401, "refusé");
  return handle(env.POPOTE_BUCKET);
}

async function readDevices(bucket: Bucket): Promise<DeviceFile[]> {
  const keys: string[] = [];
  let cursor: string | undefined;
  do {
    const page = await bucket.list({ prefix: "devices/", cursor });
    keys.push(...page.objects.map((object) => object.key));
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  const files = await Promise.all(
    keys.map(async (key) => {
      const object = await bucket.get(key);
      return object ? (JSON.parse(await object.text()) as DeviceFile) : null;
    }),
  );
  return files.filter((file) => file !== null);
}

const writeDevice = (bucket: Bucket, file: DeviceFile) =>
  bucket.put(`devices/${file.deviceId}.json`, JSON.stringify(file), {
    httpMetadata: { contentType: "application/json" },
  });

const imageName = (path: string | null) => path?.replace(/^recipes\//, "") ?? "";

const imagesOf = (files: DeviceFile[]) =>
  new Set(
    files.flatMap((file) => file.recipes.map((r) => imageName(r.imagePath))).filter(Boolean),
  );

function isRecipe(value: unknown): value is Recipe {
  const r = value as Record<string, unknown> | null;
  return (
    !!r &&
    typeof r.id === "string" &&
    UUID.test(r.id) &&
    typeof r.title === "string" &&
    typeof r.defaultServings === "number" &&
    typeof r.lastModified === "number" &&
    typeof r.ownerDeviceId === "string" &&
    typeof r.ownerPinHash === "string" &&
    Array.isArray(r.instructions) &&
    Array.isArray(r.tags) &&
    Array.isArray(r.ingredients) &&
    (r.imagePath === null ||
      (typeof r.imagePath === "string" &&
        r.imagePath.startsWith("recipes/") &&
        IMAGE_NAME.test(imageName(r.imagePath))))
  );
}

function parseBackup(text: string): DeviceFile | null {
  let body: Partial<DeviceFile> | null;
  try {
    body = JSON.parse(text);
  } catch {
    return null;
  }
  if (!body || typeof body.deviceId !== "string" || !UUID.test(body.deviceId)) return null;
  const { deviceId, recipes, ingredients, mealPlan, shopping } = body;
  if (!Array.isArray(recipes) || !recipes.every(isRecipe)) return null;
  if (!Array.isArray(ingredients) || !Array.isArray(mealPlan) || !Array.isArray(shopping)) {
    return null;
  }
  return { deviceId, recipes, ingredients, mealPlan, shopping };
}

/** Remplace la copie d'un téléphone. Répond les photos que le serveur n'a pas encore. */
export async function saveBackup(bucket: Bucket, request: Request): Promise<Response> {
  const text = await request.text();
  if (text.length > MAX_BACKUP_BYTES) return fail(413, "trop volumineux");
  const backup = parseBackup(text);
  if (!backup) return fail(400, "sauvegarde invalide");

  const files = await readDevices(bucket);
  const imagesBefore = imagesOf(files);
  const others = files.filter((file) => file.deviceId !== backup.deviceId);
  // Recettes réattribuées à la main (code oublié) que le nouveau téléphone n'a pas encore reprises.
  const pending =
    files
      .find((file) => file.deviceId === backup.deviceId)
      ?.recipes.filter((r) => r.ownerDeviceId !== backup.deviceId) ?? [];

  // Une version reprise par un autre téléphone l'emporte sur celle de l'ancien.
  const mine = new Map(
    backup.recipes
      .filter(
        (r) =>
          r.ownerDeviceId === backup.deviceId &&
          !others.some((f) =>
            f.recipes.some((o) => o.id === r.id && o.lastModified > r.lastModified),
          ) &&
          !pending.some((p) => p.id === r.id && p.lastModified >= r.lastModified),
      )
      .map((r) => [r.id, r]),
  );
  const saved: DeviceFile = {
    ...backup,
    recipes: [...mine.values(), ...pending.filter((p) => !mine.has(p.id))],
  };
  await writeDevice(bucket, saved);

  for (const file of others) {
    const kept = file.recipes.filter((r) => {
      const taken = mine.get(r.id);
      return !taken || r.lastModified > taken.lastModified;
    });
    if (kept.length === file.recipes.length) continue;
    file.recipes = kept;
    await writeDevice(bucket, file);
  }

  const imagesAfter = imagesOf([saved, ...others]);
  const unused = [...imagesBefore].filter((name) => !imagesAfter.has(name));
  if (unused.length > 0) await bucket.delete(unused.map((name) => `images/${name}`));

  // Codes créés avant la mise en ligne : on les réserve ici.
  const hashes = new Set([...mine.values()].map((r) => r.ownerPinHash));
  for (const hash of hashes) {
    if (PIN_HASH.test(hash)) await bucket.put(`pins/${hash}`, "");
  }

  const missingImages: string[] = [];
  for (const { imagePath } of mine.values()) {
    if (imagePath && !(await bucket.head(`images/${imageName(imagePath)}`))) {
      missingImages.push(imagePath);
    }
  }
  return json({ missingImages });
}

/** Toutes les recettes sans les codes, ou seulement celles d'un code. */
export async function listRecipes(bucket: Bucket, pinHash: string | null): Promise<Response> {
  if (pinHash !== null && !PIN_HASH.test(pinHash)) return fail(400, "code invalide");

  const files = await readDevices(bucket);
  const newest = new Map<string, Recipe>();
  const ingredients = new Map<string, Ingredient>();
  for (const file of files) {
    for (const ingredient of file.ingredients) ingredients.set(ingredient.id, ingredient);
    for (const recipe of file.recipes) {
      const known = newest.get(recipe.id);
      if (!known || recipe.lastModified > known.lastModified) newest.set(recipe.id, recipe);
    }
  }

  const recipes = [...newest.values()]
    .filter((r) => pinHash === null || r.ownerPinHash === pinHash)
    .map((r) => (pinHash === null ? { ...r, ownerPinHash: "" } : r));
  const used = new Set(recipes.flatMap((r) => r.ingredients.map((line) => line.ingredientId)));
  return json({ recipes, ingredients: [...ingredients.values()].filter((i) => used.has(i.id)) });
}

export async function reservePin(bucket: Bucket, request: Request): Promise<Response> {
  const body = (await request.json().catch(() => null)) as { pinHash?: unknown } | null;
  const pinHash = body?.pinHash;
  if (typeof pinHash !== "string" || !PIN_HASH.test(pinHash)) return fail(400, "code invalide");
  // Écriture seulement si l'objet n'existe pas : deux téléphones ne peuvent pas obtenir le même code.
  const created = await bucket.put(`pins/${pinHash}`, "", {
    onlyIf: new Headers({ "If-None-Match": "*" }),
  });
  return created ? json({}, 201) : fail(409, "déjà pris");
}

export async function saveImage(bucket: Bucket, name: string, request: Request): Promise<Response> {
  if (!IMAGE_NAME.test(name)) return fail(400, "nom invalide");
  if (Number(request.headers.get("content-length")) > MAX_IMAGE_BYTES) {
    return fail(413, "trop volumineux");
  }
  const data = await request.arrayBuffer();
  if (data.byteLength > MAX_IMAGE_BYTES) return fail(413, "trop volumineux");
  const type = request.headers.get("content-type") ?? "";
  await bucket.put(`images/${name}`, data, {
    httpMetadata: { contentType: type.startsWith("image/") ? type : "image/jpeg" },
  });
  return json({}, 201);
}

export async function readImage(bucket: Bucket, name: string): Promise<Response> {
  const object = IMAGE_NAME.test(name) ? await bucket.get(`images/${name}`) : null;
  if (!object) return fail(404, "introuvable");
  return new Response(object.body, {
    headers: {
      "Content-Type": object.httpMetadata?.contentType ?? "image/jpeg",
      "Cache-Control": "no-store",
    },
  });
}
