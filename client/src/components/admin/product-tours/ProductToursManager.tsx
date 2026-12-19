"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { EmptyState } from "@/components/admin/EmptyState";
import { Loading } from "@/components/admin/Loading";
import { PageHeader } from "@/components/admin/PageHeader";
import { productTourUrl, type Tour, type TourProject } from "@shared/product-tour";
import { AdminTourEditor } from "./AdminTourEditor";
import { button, field, input, panel, primary, tourRequest } from "./manager-ui";

export function ProductToursManager() {
  const [projects, setProjects] = useState<TourProject[]>();
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [picking, setPicking] = useState(false);
  const [newProjectId, setNewProjectId] = useState("");
  const [editingId, setEditingId] = useState("");
  const editor = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const request = new AbortController();
    tourRequest<{ projects: TourProject[] }>("", { signal: request.signal })
      .then(result => { if (!request.signal.aborted) setProjects(result.projects); })
      .catch(problem => { if (!request.signal.aborted) setError(problem.message); });
    return () => request.abort();
  }, [retry]);

  const available = projects?.filter(project => !project.tour) ?? [];
  const tours = projects?.filter(project => project.tour) ?? [];
  const editing = projects?.find(project => project.id === editingId);

  function update(projectId: string, tour?: Tour) {
    setProjects(current => current?.map(project => project.id === projectId ? { ...project, tour } : project));
    if (!tour) setEditingId("");
  }

  function edit(projectId: string) {
    setEditingId(projectId);
    setPicking(false);
    requestAnimationFrame(() => {
      editor.current?.focus({ preventScroll: true });
      editor.current?.scrollIntoView({ block: "start" });
    });
  }

  return (
    <div className="grid gap-6">
      <PageHeader title="Product Tours" description="Manage screenshots and walkthroughs for your portfolio projects."
        action={<button type="button" className={primary} aria-expanded={picking}
          disabled={!available.length || Boolean(editing)} onClick={() => { setPicking(value => !value); setNewProjectId(""); }}>
          <Plus className="h-4 w-4" aria-hidden /> New tour
        </button>} />
      {error ? (
        <div role="alert" className={panel}>
          <p className="mb-3 text-red-200">{error}</p>
          <button type="button" className={button} onClick={() => { setError(""); setRetry(value => value + 1); }}>Retry</button>
        </div>
      ) : null}
      {!projects && !error ? <div role="status"><span className="sr-only">Loading product tours</span><Loading /></div> : null}
      {picking && available.length ? (
        <form className={panel} onSubmit={event => { event.preventDefault(); edit(newProjectId); }}>
          <div className={field}>
            <label htmlFor="tour-portfolio-project">Portfolio project</label>
            <select id="tour-portfolio-project" className={input} required value={newProjectId} onChange={event => setNewProjectId(event.target.value)}>
              <option value="">Choose a project</option>
              {available.map(project => <option key={project.id} value={project.id}>{project.title}{project.status === "draft" ? " (Portfolio draft)" : ""}</option>)}
            </select>
          </div>
          <button className={primary + " mt-4"} disabled={!newProjectId}>Create tour</button>
        </form>
      ) : null}
      {editing ? (
        <div ref={editor} tabIndex={-1} className="scroll-mt-24 outline-none">
          <AdminTourEditor key={editing.id} project={editing} onSave={tour => update(editing.id, tour)}
            onDelete={() => update(editing.id)} onClose={() => setEditingId("")} />
        </div>
      ) : null}
      {tours.length ? (
        <section className={panel} aria-labelledby="saved-tours">
          <h2 id="saved-tours" className="text-xl font-bold">Saved tours</h2>
          <ul className="mt-2 divide-y divide-white/10">
            {tours.map(({ id, title, status, tour }) => tour && (
              <li key={id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div className="min-w-0">
                  <p className="break-words font-semibold">{title}</p>
                  <p className="mt-1 text-sm text-white/65">
                    {tour.status === "draft" ? "Draft" : status === "draft" ? "Hidden because the portfolio project is a draft" : "Published"}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {tour.status === "published" && status === "published" ? <Link className={button} href={productTourUrl(tour.slug)} aria-label={`View ${title} on the site`}>View live</Link> : null}
                  <button type="button" className={button} disabled={Boolean(editing)}
                    onClick={() => edit(id)} aria-label={`Edit ${title}`}>Edit</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {projects && !tours.length && !editing && !picking ? (
        <EmptyState title="No product tours yet" description={available.length ? "Select New tour to start with a portfolio project." : "Add a portfolio project before creating its tour."} />
      ) : null}
    </div>
  );
}
