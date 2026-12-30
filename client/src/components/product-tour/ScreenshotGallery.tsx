"use client";

import { ChevronLeft, ChevronRight, Maximize2, X, ZoomIn, ZoomOut } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { platformNames, type Platform, type Tour } from "@shared/product-tour";
import { cn } from "@/lib/utils";
import { TourImage } from "./TourImage";

const control = "inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#424b6e] bg-[#0c1225] px-3 text-sm font-semibold text-[#dbe3ff] transition hover:border-violet-400 hover:bg-[#202044] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300 disabled:opacity-45";

type Props = Pick<Tour, "platforms" | "screenshots" | "coverId"> & { preview?: boolean };

export function ScreenshotGallery({ platforms, screenshots, coverId, preview }: Props) {
  const cover = screenshots.find(shot => shot.imageId === coverId);
  const [platform, setPlatform] = useState<Platform | undefined>(cover?.platform ?? platforms[0]);
  const [active, setActive] = useState(cover?.imageId);
  const [fullscreen, setFullscreen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const zoomViewport = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const selectedThumb = useRef<HTMLButtonElement>(null);
  const items = screenshots.filter(shot => shot.platform === platform);
  const index = Math.max(0, items.findIndex(shot => shot.imageId === active));
  const shot = items[index];

  useEffect(() => {
    const track = strip.current;
    const thumb = selectedThumb.current;
    if (!track || !thumb) return;
    const { left, right } = track.getBoundingClientRect();
    const box = thumb.getBoundingClientRect();
    if (box.left < left) track.scrollLeft += box.left - left - 5;
    if (box.right > right) track.scrollLeft += box.right - right + 5;
  }, [active]);

  function show(id: string) {
    setActive(id);
    setZoom(1);
    zoomViewport.current?.scrollTo(0, 0);
  }

  function move(direction: -1 | 1) {
    if (items.length > 1) show(items[(index + direction + items.length) % items.length].imageId);
  }

  function navigate(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    if (event.target === zoomViewport.current && zoom > 1) return;
    event.preventDefault();
    move(event.key === "ArrowLeft" ? -1 : 1);
  }

  function arrow(direction: -1 | 1, showLabel = false) {
    const label = direction === -1 ? "Previous" : "Next";
    return (
      <button type="button" aria-label={`${label} screenshot`} onClick={() => move(direction)}
        disabled={items.length < 2} className={control}>
        {direction === -1 && <ChevronLeft className="h-4 w-4" aria-hidden />}
        {showLabel && label}
        {direction === 1 && <ChevronRight className="h-4 w-4" aria-hidden />}
      </button>
    );
  }

  return (
    <section aria-label="Screenshot gallery" className="grid gap-4">
      {platforms.length > 1 ? (
        <div role="group" aria-label="Supported screenshot platforms" className="flex flex-wrap gap-2">
          {platforms.map(item => (
            <button key={item} type="button" aria-pressed={platform === item}
              onClick={() => { setPlatform(item); show(screenshots.find(value => value.platform === item)?.imageId ?? ""); }}
              className={cn(control, platform === item && "border-violet-400 bg-violet-600/30 text-white")}>
              {platformNames[item]}
            </button>
          ))}
        </div>
      ) : null}
      {shot ? (
        <>
          <div className="grid gap-4" onKeyDown={navigate}>
            <figure className="mx-auto w-full max-w-[1060px]">
              <button ref={opener} type="button" aria-label="Open fullscreen screenshot"
                onClick={() => { setZoom(1); setFullscreen(true); dialog.current?.showModal(); }}
                className="relative block h-[clamp(280px,70vh,720px)] w-full overflow-hidden rounded-2xl border border-white/15 bg-[radial-gradient(ellipse_at_50%_45%,rgba(65,77,125,.32),transparent_68%),linear-gradient(145deg,#11182d,#070b16)] p-3 shadow-[0_18px_60px_rgba(0,0,0,.38),inset_0_1px_0_rgba(255,255,255,.08)] transition hover:border-violet-400/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300 sm:p-5">
                <TourImage key={shot.imageId} id={shot.imageId} alt={shot.alt} preview={preview} eager />
                <span className="absolute right-3 top-3 flex min-h-10 items-center gap-2 rounded-lg border border-white/20 bg-[#080d1d]/90 px-3 text-sm font-semibold shadow-md">
                  <Maximize2 className="h-4 w-4" aria-hidden />
                  <span className="hidden sm:inline">Fullscreen</span>
                </span>
              </button>
              <figcaption aria-live="polite" aria-atomic="true" className="px-1 pt-3">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="min-w-0 break-words font-bold">{shot.title}</p>
                  <p className="shrink-0 text-xs text-[#b2bddb]">{index + 1} / {items.length}</p>
                </div>
                {shot.description ? <p className="mt-1 whitespace-pre-line break-words text-sm leading-6 text-[#c1cbe5]">{shot.description}</p> : null}
              </figcaption>
            </figure>
            <div className="grid grid-cols-2 items-center gap-3 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
              <div className="justify-self-start">{arrow(-1, true)}</div>
              <div ref={strip} role="group" aria-label="Screenshot thumbnails"
                className="col-span-2 row-start-1 flex min-w-0 gap-2 overflow-x-auto rounded-lg px-1 py-2 sm:col-span-1 sm:row-start-auto">
                {items.map((item, i) => (
                  <button key={item.imageId} type="button" aria-pressed={index === i} ref={index === i ? selectedThumb : undefined}
                    aria-label={`Screenshot ${i + 1}${item.title ? " · " + item.title : ""}`}
                    onClick={() => show(item.imageId)}
                    className={cn("relative h-14 w-24 shrink-0 overflow-hidden rounded-lg border-2 bg-[radial-gradient(ellipse_at_center,rgba(65,77,125,.28),transparent),#090e1c] p-1 shadow-md transition first:ml-auto last:mr-auto sm:h-16 sm:w-28",
                      index === i ? "border-violet-400 shadow-[0_0_12px_#8054ff66]" : "border-[#39425f] hover:border-violet-400")}>
                    <TourImage id={item.imageId} size="thumbnail" alt="" preview={preview} />
                  </button>
                ))}
              </div>
              <div className="justify-self-end">{arrow(1, true)}</div>
            </div>
          </div>
          <dialog ref={dialog} aria-label="Fullscreen screenshot" onKeyDown={navigate}
            onClose={() => { setFullscreen(false); opener.current?.focus(); }}
            className="m-0 h-[100dvh] max-h-none w-screen max-w-none bg-[#050815] text-white backdrop:bg-black/90">
            <div className="flex h-full flex-col">
              <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3 border-b border-white/15 p-3 sm:p-4">
                <p className="min-w-0 break-words font-semibold" aria-live="polite">{shot.title} <span className="ml-1 text-sm text-white/65">({index + 1} / {items.length})</span></p>
                <div className="flex flex-wrap items-center gap-2">
                  {arrow(-1)}
                  {arrow(1)}
                  <button type="button" aria-label="Zoom out" className={control} onClick={() => setZoom(value => Math.max(1, value - 0.5))} disabled={zoom <= 1}>
                    <ZoomOut className="h-4 w-4" aria-hidden />
                  </button>
                  <span className="min-w-10 text-center text-xs tabular-nums" aria-live="polite">{zoom * 100}%</span>
                  <button type="button" aria-label="Zoom in" className={control} onClick={() => setZoom(value => Math.min(3, value + 0.5))} disabled={zoom >= 3}>
                    <ZoomIn className="h-4 w-4" aria-hidden />
                  </button>
                  <button type="button" aria-label="Close fullscreen screenshot" className={control} onClick={() => dialog.current?.close()} autoFocus>
                    <X className="h-4 w-4" aria-hidden />
                  </button>
                </div>
              </div>
              <div ref={zoomViewport} tabIndex={zoom > 1 ? 0 : -1} aria-label="Screenshot viewport"
                className="relative min-h-0 flex-1 overflow-auto overscroll-contain">
                {fullscreen && (
                  <div className="relative" style={{ width: `${zoom * 100}%`, height: `${zoom * 100}%` }}>
                    <TourImage key={shot.imageId} id={shot.imageId} alt={shot.alt} preview={preview} eager />
                  </div>
                )}
              </div>
              {shot.description && <p className="max-h-[20vh] overflow-y-auto px-4 py-3 text-sm text-white/75">{shot.description}</p>}
            </div>
          </dialog>
        </>
      ) : <p className="rounded-xl border border-[#39425f] bg-[#0d1323] px-4 py-8 text-center text-white/70">No screenshots for this platform yet.</p>}
    </section>
  );
}
