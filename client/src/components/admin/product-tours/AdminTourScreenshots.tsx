"use client";

import { ArrowDown, ArrowUp, GripVertical, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { TourImage } from "@/components/product-tour/TourImage";
import { maxImageBytes, maxScreenshots, platformNames, type Platform, type Screenshot, type Tour } from "@shared/product-tour";
import { cn } from "@/lib/utils";
import { button, field, input, moveItem, panel, tourRequest } from "./manager-ui";

export function AdminTourScreenshots({ tour, projectId, onChange, onUploading }: {
  tour: Tour;
  projectId: string;
  onChange: (screenshots: Screenshot[], coverId: string) => void;
  onUploading: (uploading: boolean) => void;
}) {
  const [uploadPlatform, setUploadPlatform] = useState<Platform>();
  const [filterPlatform, setFilterPlatform] = useState<Platform | "all">("all");
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const dragging = useRef<string | undefined>(undefined);
  const [dropTarget, setDropTarget] = useState("");
  const platform = uploadPlatform && tour.platforms.includes(uploadPlatform) ? uploadPlatform : tour.platforms[0];
  const visibleScreenshots = tour.screenshots.map((shot, index) => ({ shot, index }))
    .filter(({ shot }) => filterPlatform === "all" || shot.platform === filterPlatform);

  function moveVisible(from: number, to: number) {
    const indices = visibleScreenshots.map(item => item.index);
    const reordered = moveItem(indices, from, to);
    const screenshots = [...tour.screenshots];
    indices.forEach((index, position) => { screenshots[index] = tour.screenshots[reordered[position]]; });
    onChange(screenshots, tour.coverId);
  }

  function changeShot(imageId: string, change: Partial<Screenshot>) {
    onChange(tour.screenshots.map(shot => shot.imageId === imageId ? { ...shot, ...change } : shot), tour.coverId);
  }

  function removeShot(imageId: string) {
    const remaining = tour.screenshots.filter(shot => shot.imageId !== imageId);
    onChange(remaining, tour.coverId === imageId ? remaining[0]?.imageId ?? "" : tour.coverId);
  }

  async function upload(files: File[]) {
    if (!platform || !files.length) return;
    if (files.length + tour.screenshots.length > maxScreenshots) {
      setError(`A tour can have up to ${maxScreenshots} screenshots.`);
      return;
    }
    setError("");
    onUploading(true);
    const added: Screenshot[] = [];
    const problems: string[] = [];
    try {
      for (const [index, file] of files.entries()) {
        setProgress(`Uploading screenshot ${index + 1} of ${files.length}…`);
        try {
          if (file.size > maxImageBytes) throw new Error("Images must be up to 4 MB.");
          const body = new FormData();
          body.set("image", file);
          const { imageId } = await tourRequest<{ imageId: string }>(`/${projectId}/screenshots`, { method: "POST", body });
          added.push({ imageId, platform, title: "", description: "", alt: "" });
        } catch (problem) {
          problems.push(`${file.name}: ${problem instanceof Error ? problem.message : "Upload failed."}`);
        }
      }
      if (added.length) {
        onChange([...tour.screenshots, ...added], tour.coverId || added[0].imageId);
      }
      if (problems.length) setError(problems.join("\n"));
    } finally {
      onUploading(false);
      setProgress("");
    }
  }

  return (
    <section className={panel} aria-labelledby="screenshot-editor">
      <h3 id="screenshot-editor" className="text-lg font-bold">Screenshots</h3>
      <p className="mt-2 text-sm text-white/68" id="upload-help">Upload PNG, JPEG or WebP screenshots up to 4 MB each. Drag the handle or use the arrow buttons to change their order.</p>
      <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="Filter screenshots by platform">
        <span className="mr-1 text-sm font-semibold text-white/75">Show:</span>
        <button type="button" aria-pressed={filterPlatform === "all"} onClick={() => setFilterPlatform("all")}
          className={cn("rounded-lg border px-3 py-2 text-sm font-semibold", filterPlatform === "all" ? "border-violet-400 bg-violet-500/20 text-white" : "border-white/15 text-white/70 hover:bg-white/5")}>All platforms</button>
        {tour.platforms.map(value => <button key={value} type="button" aria-pressed={filterPlatform === value} onClick={() => setFilterPlatform(value)}
          className={cn("rounded-lg border px-3 py-2 text-sm font-semibold", filterPlatform === value ? "border-violet-400 bg-violet-500/20 text-white" : "border-white/15 text-white/70 hover:bg-white/5")}>{platformNames[value]}</button>)}
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-[minmax(9rem,auto)_1fr]">
        <div className={field}>
          <label htmlFor="tour-upload-platform">Upload platform</label>
          <select id="tour-upload-platform" value={platform ?? ""} onChange={event => setUploadPlatform(event.target.value as Platform)} className={input}>
            {tour.platforms.length ? tour.platforms.map(value => <option key={value} value={value}>{platformNames[value]}</option>) : <option value="">Choose a platform above</option>}
          </select>
        </div>
        <label className={field}>Upload screenshots
          <input type="file" multiple accept="image/png,image/jpeg,image/webp" aria-describedby="upload-help"
            disabled={!platform || tour.screenshots.length >= maxScreenshots}
            onChange={event => {
              const files = Array.from(event.target.files ?? []);
              event.target.value = "";
              void upload(files);
            }}
            className={input + " file:mr-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-1 file:text-white disabled:opacity-50"} />
        </label>
      </div>
      <p className="mt-2 text-sm text-violet-200" role="status">{progress}</p>
      {error && <p className="mt-2 whitespace-pre-line break-words text-sm text-red-200" role="alert">{error}</p>}
      {tour.screenshots.length ? (
        <ol className="mt-4 grid gap-4">
          {visibleScreenshots.map(({ shot, index }, visibleIndex) => (
            <li key={shot.imageId} onDragOver={event => {
              if (!dragging.current) return;
              event.preventDefault();
              event.dataTransfer.dropEffect = "move";
              setDropTarget(shot.imageId);
            }} onDrop={event => {
              event.preventDefault();
              const from = visibleScreenshots.findIndex(item => item.shot.imageId === dragging.current);
              moveVisible(from, visibleIndex);
              dragging.current = undefined;
              setDropTarget("");
            }} className={cn("grid gap-4 rounded-2xl border border-white/10 bg-[#080d1a] p-3 sm:grid-cols-[132px_minmax(0,1fr)]",
              dropTarget === shot.imageId && "border-violet-400")}>
              <div className="grid content-start gap-2">
                <div className="relative aspect-video overflow-hidden rounded-xl border border-white/10 bg-[radial-gradient(ellipse_at_center,rgba(65,77,125,.28),transparent),#090e1c] p-1.5 shadow-inner">
                  <TourImage id={shot.imageId} size="thumbnail" alt={shot.alt || `Screenshot ${index + 1}`} preview />
                </div>
                <label className="flex items-center gap-2 py-1 text-sm">
                  <input type="radio" name="cover-screenshot" checked={tour.coverId === shot.imageId}
                    onChange={() => onChange(tour.screenshots, shot.imageId)} className="accent-violet-500" /> Cover screenshot
                </label>
                <div className="flex flex-wrap items-center gap-1">
                  <span draggable title="Drag to reorder screenshot"
                    onDragStart={event => {
                      dragging.current = shot.imageId;
                      event.dataTransfer.effectAllowed = "move";
                      event.dataTransfer.setData("text/plain", "screenshot");
                    }}
                    onDragEnd={() => { dragging.current = undefined; setDropTarget(""); }}
                    className="cursor-grab rounded p-1 text-white/65 active:cursor-grabbing">
                    <GripVertical aria-hidden className="h-5 w-5" />
                  </span>
                  <button type="button" className={button + " px-2"} disabled={visibleIndex === 0}
                    onClick={() => moveVisible(visibleIndex, visibleIndex - 1)} aria-label={`Move screenshot ${visibleIndex + 1} up`}>
                    <ArrowUp aria-hidden className="h-4 w-4" />
                  </button>
                  <button type="button" className={button + " px-2"} disabled={visibleIndex === visibleScreenshots.length - 1}
                    onClick={() => moveVisible(visibleIndex, visibleIndex + 1)} aria-label={`Move screenshot ${visibleIndex + 1} down`}>
                    <ArrowDown aria-hidden className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="grid min-w-0 gap-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-bold">Screenshot {index + 1}</h4>
                  <button type="button" className="grid h-10 w-10 place-items-center rounded-lg text-red-200 hover:bg-red-400/10"
                    onClick={() => removeShot(shot.imageId)} aria-label={`Remove screenshot ${index + 1}`}><Trash2 aria-hidden className="h-4 w-4" /></button>
                </div>
                <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(8rem,auto)]">
                  <label className={field}>Screenshot title
                    <input className={input} value={shot.title} maxLength={120} onChange={event => changeShot(shot.imageId, { title: event.target.value })} />
                  </label>
                  <div className={field}>
                    <label htmlFor={`platform-${shot.imageId}`}>Screenshot platform</label>
                    <select id={`platform-${shot.imageId}`} className={input} value={shot.platform} onChange={event => changeShot(shot.imageId, { platform: event.target.value as Platform })}>
                      {tour.platforms.map(value => <option key={value} value={value}>{platformNames[value]}</option>)}
                    </select>
                  </div>
                </div>
                <label className={field}>Screenshot description
                  <textarea className={input} rows={2} value={shot.description} maxLength={1000} onChange={event => changeShot(shot.imageId, { description: event.target.value })} />
                </label>
                <label className={field}>Screenshot alt text
                  <input className={input} value={shot.alt} maxLength={300} onChange={event => changeShot(shot.imageId, { alt: event.target.value })} />
                </label>
              </div>
            </li>
          ))}
          {!visibleScreenshots.length ? <li className="rounded-xl border border-white/10 bg-[#080d1a] px-4 py-6 text-center text-sm text-white/60">No screenshots for {platformNames[filterPlatform as Platform]}.</li> : null}
        </ol>
      ) : null}
    </section>
  );
}
