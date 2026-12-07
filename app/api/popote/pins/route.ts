import { reservePin, withBucket } from "@/lib/popote";

export const dynamic = "force-dynamic";

export function POST(request: Request) {
  return withBucket(request, (bucket) => reservePin(bucket, request));
}
