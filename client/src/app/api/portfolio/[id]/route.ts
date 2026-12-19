// Next.js route configuration stays here so the framework can analyze it.
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export { DELETE, PUT } from "@server/routes/api/portfolio/[id]/route";
