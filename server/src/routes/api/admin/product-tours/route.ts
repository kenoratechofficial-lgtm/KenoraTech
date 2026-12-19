import "server-only";
import type { NextRequest } from "next/server";
import { listTourProjects } from "@server/services/product-tours";
import { adminTourRequest } from "./handler";

export const dynamic = "force-dynamic";

export function GET(request: NextRequest) {
  return adminTourRequest(request, async () => ({ projects: await listTourProjects() }));
}
