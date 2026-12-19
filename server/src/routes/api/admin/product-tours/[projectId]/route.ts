import "server-only";
import type { NextRequest } from "next/server";
import { deleteTour, saveTour } from "@server/services/product-tours";
import { TourError } from "@server/validators/product-tour-validation";
import { adminTourRequest, type ProjectParams } from "../handler";

export function PUT(request: NextRequest, { params }: ProjectParams) {
  return adminTourRequest(request, async () => {
    if (Number(request.headers.get("content-length")) > 1_000_000) throw new TourError("Tour data too large.", 413);
    return { tour: await saveTour((await params).projectId, await request.json()) };
  });
}

export function DELETE(request: NextRequest, { params }: ProjectParams) {
  return adminTourRequest(request, async () => {
    await deleteTour((await params).projectId, request.nextUrl.searchParams.get("revision") || "");
    return { ok: true };
  });
}
