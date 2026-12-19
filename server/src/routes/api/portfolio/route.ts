import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { isAuthorizedAdmin } from "@server/middleware/admin-auth";
import { DatabaseConnectionError } from "@server/config/database";
import { createPortfolioProject, listPortfolioProjects } from "@server/services/portfolio";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const projects = await listPortfolioProjects();
    const admin = isAuthorizedAdmin(request);
    return NextResponse.json({ projects: admin ? projects : projects.filter((project) => project.status === "published") });
  } catch (error) {
    if (error instanceof DatabaseConnectionError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }

    return NextResponse.json({ error: "Unable to load projects." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!isAuthorizedAdmin(request)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const project = await createPortfolioProject(await request.json());
    return NextResponse.json({ project }, { status: 201 });
  } catch (error) {
    if (error instanceof DatabaseConnectionError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to create project." },
      { status: 400 }
    );
  }
}
