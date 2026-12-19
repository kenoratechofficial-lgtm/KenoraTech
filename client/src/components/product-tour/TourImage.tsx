"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { screenshotUrl, type ImageSize } from "@shared/product-tour";

type Props = { id: string; alt: string; size?: ImageSize; preview?: boolean; eager?: boolean };

// Bypass the public image optimizer cache. Each rendition already comes from Sharp
// and the server must re-check publication even for a previously visited URL.
export function TourImage({ id, alt, size = "full", preview, eager }: Props) {
  const url = screenshotUrl(id, size);
  const [privateImage, setPrivateImage] = useState<{ url: string; src: string }>();
  const [failed, setFailed] = useState("");
  useEffect(() => {
    if (!preview) return;
    const controller = new AbortController();
    let src = "";
    fetch(url, {
      signal: controller.signal,
      headers: { Authorization: `Bearer ${localStorage.getItem("kenora-admin-token") || ""}` },
      cache: "no-store"
    }).then(async response => {
      if (!response.ok) throw new Error();
      const blob = await response.blob();
      if (!controller.signal.aborted) {
        src = URL.createObjectURL(blob);
        setPrivateImage({ url, src });
      }
    }).catch(() => { if (!controller.signal.aborted) setFailed(url); });
    return () => {
      controller.abort();
      if (src) URL.revokeObjectURL(src);
    };
  }, [url, preview]);
  const src = preview ? privateImage?.url === url && privateImage.src : url;
  if (failed === url) return <span role="img" aria-label={alt} className="absolute inset-0 grid place-items-center text-center text-xs text-white/70">Image unavailable</span>;
  if (!src) return <span role="status" className="absolute inset-0 animate-pulse bg-white/5"><span className="sr-only">Loading screenshot</span></span>;
  return <Image unoptimized fill loading={eager ? "eager" : "lazy"} src={src} alt={alt} onError={() => setFailed(url)} className="object-contain" />;
}
