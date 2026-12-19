"use client";

import { useEffect, useState } from "react";
import { ProjectCard } from "@/components/portfolio/ProjectCard";
import type { PortfolioProject } from "@shared/types/portfolio";

export function ProjectsGrid() {
  const [projects, setProjects] = useState<PortfolioProject[]>([]);
  useEffect(() => {
    void fetch("/api/portfolio", { cache: "no-store" })
      .then((response) => response.json())
      .then((body) => {
        setProjects(Array.isArray(body?.projects) ? body.projects : []);
      })
      .catch(() => setProjects([]));
  }, []);

  if (!projects.length) return null;
  return <section aria-labelledby="portfolio-projects-heading" className="container relative z-10 grid gap-12 pb-5">
    <div>
      <h2 id="portfolio-projects-heading" className="mb-6 text-3xl font-black text-white">Projects</h2>
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{projects.map((project, index) => <ProjectCard key={project.id} project={project} index={index} />)}</div>
    </div>
  </section>;
}
