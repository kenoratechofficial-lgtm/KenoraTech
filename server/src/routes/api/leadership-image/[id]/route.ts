import "server-only";
import { GridFSBucket, ObjectId } from "mongodb";
import { NextResponse } from "next/server";
import { getMongoDb } from "@server/config/database";

export const runtime = "nodejs";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!ObjectId.isValid(id)) return new NextResponse(null, { status: 404 });
  try {
    const db = await getMongoDb();
    const file = await db.collection("leadership_images.files").findOne({ _id: new ObjectId(id) });
    if (!file) return new NextResponse(null, { status: 404 });
    const contentType = typeof file.metadata?.contentType === "string" ? file.metadata.contentType : "";
    if (!["image/jpeg", "image/png", "image/webp"].includes(contentType)) return new NextResponse(null, { status: 404 });
    const stream = new GridFSBucket(db, { bucketName: "leadership_images" }).openDownloadStream(new ObjectId(id));
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        stream.on("data", (chunk: Buffer) => controller.enqueue(new Uint8Array(chunk)));
        stream.on("end", () => controller.close());
        stream.on("error", (error) => controller.error(error));
      }
    });
    return new NextResponse(body, { headers: { "Content-Type": contentType, "X-Content-Type-Options": "nosniff", "Cache-Control": "public, max-age=31536000, immutable" } });
  } catch {
    return new NextResponse(null, { status: 404 });
  }
}
