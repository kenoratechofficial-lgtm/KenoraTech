import "server-only";
import type { NextRequest } from "next/server";
import { getMongoDb } from "@server/config/database";
import { maxImageBytes } from "@shared/product-tour";
import { storeTourImage } from "@server/media/product-tour-media";
import { projectObjectId } from "@server/services/product-tours";
import { TourError } from "@server/validators/product-tour-validation";
import { adminTourRequest, type ProjectParams } from "../../handler";

export const runtime = "nodejs";

export function POST(request: NextRequest, { params }: ProjectParams) {
  return adminTourRequest(request, async () => {
    const projectId = projectObjectId((await params).projectId);
    if (Number(request.headers.get("content-length")) > maxImageBytes + 16384) throw new TourError("Maximum image size is 4 MB.", 413);
    const data = await request.formData().catch(() => null);
    const file = data?.get("image");
    if (!(file instanceof File)) throw new TourError("Select a screenshot.");
    const imageId = await storeTourImage(await getMongoDb(), projectId, file);
    return { imageId };
  });
}
