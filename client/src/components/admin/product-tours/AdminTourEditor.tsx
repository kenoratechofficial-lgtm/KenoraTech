"use client";

import { ArrowDown, ArrowUp, Eye, Plus, Trash2, X } from "lucide-react";
import { useRef, useState } from "react";
import { adminToast } from "@/components/admin/AdminToaster";
import { TourDetail } from "@/components/product-tour/TourDetail";
import { newTour, platformNames, platforms, type Platform, type Tour, type TourProject } from "@shared/product-tour";
import { AdminTourScreenshots } from "./AdminTourScreenshots";
import { button, field, input, moveItem, panel, primary, tourRequest } from "./manager-ui";

export function AdminTourEditor({ project, onSave, onDelete, onClose }: {
  project: TourProject;
  onSave: (tour: Tour) => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const [tour, setTour] = useState(() => project.tour ?? newTour(project));
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const previewDialog = useRef<HTMLDialogElement>(null);
  const dirty = JSON.stringify(tour) !== JSON.stringify(project.tour ?? newTour(project));
  const working = busy || uploading;

  function update(change: Partial<Tour>) {
    setTour(current => ({ ...current, ...change }));
  }

  function togglePlatform(platform: Platform) {
    if (tour.platforms.includes(platform) && tour.screenshots.some(shot => shot.platform === platform)) {
      setError(`Reassign or remove the ${platformNames[platform]} screenshots before removing that platform.`);
      return;
    }
    setError("");
    update({ platforms: platforms.filter(value => value === platform ? !tour.platforms.includes(value) : tour.platforms.includes(value)) });
  }

  function changeStep(index: number, change: Partial<Tour["steps"][number]>) {
    update({ steps: tour.steps.map((step, position) => position === index ? { ...step, ...change } : step) });
  }

  async function submit(status: Tour["status"], unpublish = false) {
    setError("");
    setMessage("");
    setBusy(true);
    try {
      const { tour: saved } = await tourRequest<{ tour: Tour }>(`/${project.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...(unpublish ? project.tour : tour), status })
      });
      if (unpublish) update({ status: saved.status, revision: saved.revision, slug: saved.slug });
      else setTour(saved);
      onSave(saved);
      setMessage(unpublish ? "Tour unpublished." : saved.status === "draft" ? "Draft saved." : "Published changes are live.");
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Could not save changes.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!project.tour || !window.confirm(`Delete the product tour for ${project.title}? This cannot be undone.`)) return;
    setError("");
    setMessage("");
    setBusy(true);
    try {
      await tourRequest(`/${project.id}?revision=${project.tour.revision}`, { method: "DELETE" });
      adminToast.success("Product tour deleted.");
      onDelete();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Could not delete the tour.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-label="Tour editor" className="grid gap-5">
      <div className={panel + " flex flex-wrap items-start justify-between gap-4"}>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-violet-200">{tour.status === "published" ? "Published tour" : "Draft tour"}</p>
          <h2 className="mt-1 break-words text-2xl font-bold">{project.title}</h2>
        </div>
        <button type="button" className={button} disabled={working}
          onClick={() => { if (!dirty || window.confirm("Close the editor and discard unsaved changes?")) onClose(); }}>
          <X className="h-4 w-4" aria-hidden /> Close editor
        </button>
      </div>
      <fieldset disabled={working} className="grid min-w-0 gap-5">
        <legend className="sr-only">Edit product tour</legend>
        <section className={panel + " grid gap-4"} aria-labelledby="tour-details">
          <h3 id="tour-details" className="text-lg font-bold">Product details</h3>
          <label className={field}>Short description
            <textarea rows={2} className={input} maxLength={240} value={tour.shortDescription} onChange={event => update({ shortDescription: event.target.value })} placeholder={project.description} />
          </label>
          <label className={field}>Product description
            <textarea rows={4} className={input} maxLength={4000} value={tour.description} onChange={event => update({ description: event.target.value })} placeholder={project.description} />
          </label>
          <p className="text-sm text-white/68">Empty descriptions use the available portfolio description.</p>
          <fieldset className="flex flex-wrap gap-x-5 gap-y-2">
            <legend className="mb-2 text-sm font-semibold">Supported platforms</legend>
            {platforms.map(platform => (
              <label key={platform} className="flex min-h-8 items-center gap-2 text-sm">
                <input type="checkbox" checked={tour.platforms.includes(platform)} onChange={() => togglePlatform(platform)} className="accent-violet-500" /> {platformNames[platform]}
              </label>
            ))}
          </fieldset>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={tour.isGame} onChange={event => update({ isGame: event.target.checked })} className="accent-violet-500" /> Include in Games
          </label>
        </section>
        <AdminTourScreenshots tour={tour} projectId={project.id}
          onChange={(screenshots, coverId) => update({ screenshots, coverId })} onUploading={setUploading} />
        <section className={panel + " grid gap-4"} aria-labelledby="tour-steps">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 id="tour-steps" className="text-lg font-bold">Walkthrough steps</h3>
            <button type="button" className={button} disabled={tour.steps.length >= 40}
              onClick={() => update({ steps: [...tour.steps, { title: "", description: "" }] })}>
              <Plus aria-hidden className="h-4 w-4" /> Add step
            </button>
          </div>
          {tour.steps.length ? (
            <ol className="grid gap-3">
              {tour.steps.map((step, index) => (
                <li key={index} className="grid gap-3 rounded-2xl border border-white/10 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-sm font-bold">Step {index + 1}</h4>
                    <div className="flex gap-2">
                      <button type="button" className={button + " px-2"} disabled={index === 0}
                        onClick={() => update({ steps: moveItem(tour.steps, index, index - 1) })} aria-label={`Move step ${index + 1} up`}><ArrowUp aria-hidden className="h-4 w-4" /></button>
                      <button type="button" className={button + " px-2"} disabled={index === tour.steps.length - 1}
                        onClick={() => update({ steps: moveItem(tour.steps, index, index + 1) })} aria-label={`Move step ${index + 1} down`}><ArrowDown aria-hidden className="h-4 w-4" /></button>
                      <button type="button" className={button + " px-2 text-red-200"}
                        onClick={() => update({ steps: tour.steps.filter((_, position) => position !== index) })} aria-label={`Remove step ${index + 1}`}><Trash2 aria-hidden className="h-4 w-4" /></button>
                    </div>
                  </div>
                  <label className={field}>Step title
                    <input className={input} maxLength={120} value={step.title} onChange={event => changeStep(index, { title: event.target.value })} />
                  </label>
                  <label className={field}>Step description
                    <textarea className={input} rows={2} maxLength={1500} value={step.description} onChange={event => changeStep(index, { description: event.target.value })} />
                  </label>
                </li>
              ))}
            </ol>
          ) : null}
        </section>
        <div className={panel + " grid gap-4 md:grid-cols-2"}>
          <label className={field}>Key features
            <textarea rows={5} className={input} placeholder="One feature per line" value={tour.features.join("\n")}
              onChange={event => update({ features: event.target.value.split("\n") })} />
          </label>
          <label className={field}>Use cases
            <textarea rows={5} className={input} placeholder="One use case per line" value={tour.useCases.join("\n")}
              onChange={event => update({ useCases: event.target.value.split("\n") })} />
          </label>
        </div>
        <section className={panel + " grid gap-4"} aria-labelledby="tour-seo">
          <h3 id="tour-seo" className="text-lg font-bold">Search and social metadata</h3>
          <label className={field}>SEO title
            <input className={input} value={tour.seoTitle} maxLength={120} onChange={event => update({ seoTitle: event.target.value })} />
          </label>
          <label className={field}>SEO description
            <textarea className={input} rows={2} value={tour.seoDescription} maxLength={320} onChange={event => update({ seoDescription: event.target.value })} />
          </label>
          <p className="text-sm text-white/68">The cover screenshot is used when sharing the tour.</p>
        </section>
        <div className={panel + " grid gap-3"}>
          {project.status === "draft" ? <p className="text-sm text-amber-200">Publish this project in the portfolio before publishing its tour.</p> : null}
          <div className="flex flex-wrap gap-3">
            <button type="button" className={button} onClick={() => { setPreview(true); previewDialog.current?.showModal(); }}>
              <Eye aria-hidden className="h-4 w-4" /> Preview tour
            </button>
            {tour.status === "draft" ? (
              <>
                <button type="button" className={button} onClick={() => void submit("draft")}>Save draft</button>
                <button type="button" className={primary} disabled={project.status === "draft"} onClick={() => void submit("published")}>Publish tour</button>
              </>
            ) : (
              <>
                <button type="button" className={primary} disabled={!dirty || project.status === "draft"} onClick={() => void submit("published")}>Save changes</button>
                <button type="button" className={button} onClick={() => void submit("draft", true)}>Unpublish tour</button>
              </>
            )}
            {project.tour ? <button type="button" className={button + " text-red-200 hover:border-red-400/55"} onClick={() => void remove()}>Delete tour</button> : null}
          </div>
        </div>
      </fieldset>
      <div className="grid gap-2 text-sm">
        {busy || message ? <p role="status" className="rounded-xl border border-white/10 bg-[#0d1323] px-4 py-2 text-white/85">{busy ? "Saving…" : message}</p> : null}
        {error ? <p role="alert" className="rounded-xl border border-red-400/30 bg-[#251220] px-4 py-2 text-red-200">{error}</p> : null}
      </div>
      <dialog ref={previewDialog} aria-labelledby="tour-preview-label" onClose={() => setPreview(false)}
        className="max-h-[94dvh] w-[min(72rem,96vw)] max-w-none overflow-y-auto overscroll-contain rounded-2xl border border-white/20 bg-[#050816] text-white backdrop:bg-black/75">
        <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0d1323] px-4 py-3 sm:px-6">
          <p id="tour-preview-label" className="font-semibold text-violet-200">Private tour preview</p>
          <button type="button" className={button} onClick={() => previewDialog.current?.close()} autoFocus>
            <X aria-hidden className="h-4 w-4" /> Close preview
          </button>
        </div>
        {preview ? (
          <div className="px-4 pb-8 sm:px-6">
            <TourDetail title={project.title} tour={{ ...tour, description: tour.description || project.description }} preview />
          </div>
        ) : null}
      </dialog>
    </section>
  );
}
