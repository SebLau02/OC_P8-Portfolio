import { readImage, saveImage, withBucket } from "@/lib/popote";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ name: string }> };

export async function GET(request: Request, { params }: Context) {
  const { name } = await params;
  return withBucket(request, (bucket) => readImage(bucket, name));
}

export async function PUT(request: Request, { params }: Context) {
  const { name } = await params;
  return withBucket(request, (bucket) => saveImage(bucket, name, request));
}
