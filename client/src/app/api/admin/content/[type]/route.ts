// Next.js route configuration stays here so the framework can analyze it.
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export { GET, POST, PATCH, PUT, DELETE } from "@server/routes/api/admin/content/[type]/route";
