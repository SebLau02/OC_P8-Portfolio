import { listRecipes, withBucket } from "@/lib/popote";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  const pinHash = new URL(request.url).searchParams.get("pinHash");
  return withBucket(request, (bucket) => listRecipes(bucket, pinHash));
}
