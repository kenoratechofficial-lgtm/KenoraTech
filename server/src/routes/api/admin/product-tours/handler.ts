import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { isAuthorizedAdmin } from "@server/middleware/admin-auth";
import { DatabaseConnectionError } from "@server/config/database";
import { TourError } from "@server/validators/product-tour-validation";

export type ProjectParams = { params: Promise<{ projectId: string }> };

export async function adminTourRequest(request: NextRequest, action: () => Promise<unknown>) {
  if (!isAuthorizedAdmin(request)) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  try {
    return NextResponse.json(await action(), { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (error instanceof TourError) return NextResponse.json({ error: error.message }, { status: error.status });
    if (error instanceof SyntaxError) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    if (error instanceof DatabaseConnectionError) return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
    console.error("Product tour request failed", error);
    return NextResponse.json({ error: "Could not complete the product tour request." }, { status: 500 });
  }
}
