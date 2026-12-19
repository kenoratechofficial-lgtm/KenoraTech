import "server-only";
import { Readable } from "node:stream";
import { NextResponse, type NextRequest } from "next/server";
import { isAuthorizedAdmin } from "@server/middleware/admin-auth";
import { getMongoDb } from "@server/config/database";
import { tourBucket, tourFiles } from "@server/media/product-tour-media";
import { publishedTour } from "@server/services/product-tours";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const headers = { "Cache-Control": "private, no-store", Vary: "Authorization", "X-Content-Type-Options": "nosniff" };
const missing = () => new NextResponse(null, { status: 404, headers });

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const size = request.nextUrl.searchParams.get("size") ?? "full";
  if (!/^[0-9a-f]{24}$/.test(id) || !["full", "card", "thumbnail"].includes(size)) return missing();
  try {
    const db = await getMongoDb();
    const file = await tourFiles(db).findOne({ filename: `${id}-${size}` });
    if (!file) return missing();
    if (!isAuthorizedAdmin(request)) {
      const project = await db.collection("portfolioProjects").findOne({
        _id: file.metadata.projectId, ...publishedTour, "tour.screenshots.imageId": id
      }, { projection: { _id: 1 } });
      if (!project) return missing();
    }
    const stream = tourBucket(db).openDownloadStream(file._id);
    return new NextResponse(Readable.toWeb(stream) as ReadableStream, {
      headers: { ...headers, "Content-Type": "image/webp", "Content-Length": String(file.length) }
    });
  } catch {
    return new NextResponse(null, { status: 503, headers });
  }
}
