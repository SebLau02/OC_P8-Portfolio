import { saveBackup, withBucket } from "@/lib/popote";

export const dynamic = "force-dynamic";

export function PUT(request: Request) {
  return withBucket(request, (bucket) => saveBackup(bucket, request));
}
