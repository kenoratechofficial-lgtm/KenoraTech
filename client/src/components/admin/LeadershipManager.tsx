"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ImagePlus, RotateCcw, Save, Trash2, Upload } from "lucide-react";
import type { LeadershipProfile } from "@shared/types/leadership";
import { leadershipPortraitUrl } from "@shared/leadership-media";
const profileImageUrl = (id: string) => id ? `/api/leadership-image/${encodeURIComponent(id)}` : "";

type ImageKind = "portrait" | "cover" | "signature";
type ImageKey = "profileImageId" | "coverImageId" | "signatureImageId";
type ImageState = Record<ImageKind, File | null>;
type Previews = Record<ImageKind, string>;

const imageKeys: Record<ImageKind, ImageKey> = { portrait: "profileImageId", cover: "coverImageId", signature: "signatureImageId" };
const initialFiles: ImageState = { portrait: null, cover: null, signature: null };
const initialPreviews: Previews = { portrait: "", cover: "", signature: "" };
const inputClass = "h-11 w-full rounded-xl border border-white/[0.1] bg-[#050816] px-4 text-sm text-white outline-none transition placeholder:text-white/32 focus:border-sky-400/55 focus:ring-2 focus:ring-sky-400/10";
const areaClass = `${inputClass} h-auto min-h-28 py-3 leading-6`;

export function LeadershipManager() {
  const [profile, setProfile] = useState<LeadershipProfile>({} as LeadershipProfile);
  const [files, setFiles] = useState<ImageState>(initialFiles);
  const [previews, setPreviews] = useState<Previews>(initialPreviews);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [error, setError] = useState("");
  const [responsibilityText, setResponsibilityText] = useState("");
  const [expertiseText, setExpertiseText] = useState("");

  const token = useCallback(() => window.localStorage.getItem("kenora-admin-token") || "", []);
  const imageUrls = useMemo(() => ({
    portrait: previews.portrait || leadershipPortraitUrl(profile.profileImageId),
    cover: previews.cover || (profile.coverImageId ? profileImageUrl(profile.coverImageId) : ""),
    signature: previews.signature || (profile.signatureImageId ? profileImageUrl(profile.signatureImageId) : "")
  }), [previews, profile.profileImageId, profile.coverImageId, profile.signatureImageId]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/leadership", { headers: { Authorization: `Bearer ${token()}` }, cache: "no-store" });
      const body = await response.json().catch(() => null);
      if (!response.ok || !body?.profile) throw new Error(body?.error || "Could not load the leadership profile. Check the database connection.");
      setProfile(body.profile);
      setResponsibilityText(body.profile.responsibilities.join("\n"));
      setExpertiseText(body.profile.technologyExpertise.join("\n"));
      setFiles(initialFiles);
      setPreviews(initialPreviews);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load leadership profile.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => () => { Object.values(previews).forEach((url) => { if (url.startsWith("blob:")) URL.revokeObjectURL(url); }); }, [previews]);

  const update = <K extends keyof LeadershipProfile>(key: K, value: LeadershipProfile[K]) => setProfile((current) => ({ ...current, [key]: value }));
  const setFile = (kind: ImageKind, file: File | null) => {
    setPreviews((current) => { if (current[kind].startsWith("blob:")) URL.revokeObjectURL(current[kind]); return { ...current, [kind]: file ? URL.createObjectURL(file) : "" }; });
    setFiles((current) => ({ ...current, [kind]: file }));
    if (!file) update(imageKeys[kind], "");
  };

  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setStatusMessage("");
    const uploaded: string[] = [];
    try {
      const payload: LeadershipProfile = {
        ...profile,
        responsibilities: responsibilityText.split(/\r?\n/).map((item) => item.trim()).filter(Boolean),
        technologyExpertise: expertiseText.split(/\r?\n/).map((item) => item.trim()).filter(Boolean)
      };
      for (const kind of ["portrait", "cover", "signature"] as const) {
        const file = files[kind];
        if (!file) continue;
        const form = new FormData();
        form.set("image", file);
        form.set("kind", kind);
        const response = await fetch("/api/admin/leadership", { method: "POST", headers: { Authorization: `Bearer ${token()}` }, body: form });
        const body = await response.json().catch(() => null);
        if (!response.ok || !body?.imageId) throw new Error(body?.error || `Unable to upload ${kind} image.`);
        uploaded.push(body.imageId);
        payload[imageKeys[kind]] = body.imageId;
      }
      const response = await fetch("/api/admin/leadership", { method: "PUT", headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const body = await response.json().catch(() => null);
      if (!response.ok || !body?.profile) throw new Error(body?.error || "Unable to save leadership profile.");
      setProfile(body.profile);
      setFiles(initialFiles);
      setPreviews(initialPreviews);
      setStatusMessage("Leadership profile saved.");
    } catch (saveError) {
      await Promise.all(uploaded.map((id) => fetch(`/api/admin/leadership?imageId=${encodeURIComponent(id)}`, { method: "DELETE", headers: { Authorization: `Bearer ${token()}` } }).catch(() => undefined)));
      setError(saveError instanceof Error ? saveError.message : "Unable to save leadership profile.");
    } finally {
      setSaving(false);
    }
  };

  const imageField = (kind: ImageKind, label: string, description: string) => (
    <div className="rounded-2xl border border-white/[0.08] bg-[#080e1c] p-4">
      <div className="flex items-center justify-between gap-3"><div><h3 className="text-sm font-semibold text-white">{label}</h3><p className="mt-1 text-xs leading-5 text-white/45">{description}</p></div>{imageUrls[kind] ? <button type="button" onClick={() => setFile(kind, null)} className="inline-flex h-9 items-center gap-2 rounded-lg border border-red-300/15 px-3 text-xs font-semibold text-red-200/80 hover:bg-red-400/10"><Trash2 className="h-3.5 w-3.5" /> Remove</button> : null}</div>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <div className={`relative grid place-items-center overflow-hidden rounded-xl border border-white/10 bg-[#050816] ${kind === "cover" ? "h-20 w-full" : kind === "signature" ? "h-16 w-44" : "h-24 w-24"}`}>
          {imageUrls[kind] ? <Image src={imageUrls[kind]} alt={`${label} preview`} fill sizes={kind === "cover" ? "500px" : "180px"} unoptimized className="object-contain" /> : <ImagePlus className="h-6 w-6 text-white/24" aria-hidden="true" />}
        </div>
        <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-white/12 px-3 text-xs font-semibold text-white/75 transition hover:border-sky-300/35 hover:bg-white/[0.04]">
          <Upload className="h-3.5 w-3.5" aria-hidden="true" />{files[kind] ? "Choose another image" : imageUrls[kind] ? "Replace image" : "Upload image"}
          <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(event) => { const selected = event.target.files?.[0] || null; if (selected && selected.size > 8 * 1024 * 1024) { setError("Images must be 8 MB or smaller."); event.target.value = ""; return; } setFile(kind, selected); event.target.value = ""; }} />
        </label>
        <span className="text-xs text-white/35">JPG, PNG, WebP · 8 MB max</span>
      </div>
    </div>
  );

  const textArea = (label: string, key: "biography" | "message" | "philosophy" | "vision", rows = 5) => (
    <label className="grid gap-2 text-sm font-medium text-white/75">{label}<textarea rows={rows} value={profile[key]} onChange={(event) => update(key, event.target.value)} className={areaClass} /></label>
  );

  return (
    <div className="mx-auto grid max-w-6xl gap-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-sky-300">Public website content</p><h1 className="mt-2 text-3xl font-black text-white">Leadership Management</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-white/55">Manage Raj R. Patel&apos;s public executive profile, media, social links and search metadata.</p></div><button type="button" onClick={() => void load()} className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/10 px-3 text-sm font-semibold text-white/70 hover:bg-white/[0.04]"><RotateCcw className="h-4 w-4" /> Reload</button></div>
      {error ? <div role="alert" className="rounded-xl border border-red-300/20 bg-red-400/10 px-4 py-3 text-sm text-red-100">{error}</div> : null}
      {statusMessage ? <div role="status" className="rounded-xl border border-emerald-300/20 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-100">{statusMessage}</div> : null}
      {loading ? <div className="rounded-2xl border border-white/[0.08] bg-[#0D1323]/78 p-7 text-sm text-white/55">Loading leadership profile…</div> : (
        <form onSubmit={(event) => void save(event)} className="grid gap-6">
          <section className="grid gap-5 rounded-3xl border border-white/[0.08] bg-[#0D1323]/78 p-5 sm:p-7">
            <div><h2 className="text-lg font-bold text-white">Executive identity</h2><p className="mt-1 text-xs text-white/45">Raj&apos;s supplied portrait appears by default. Upload another photograph here to replace it.</p></div>
            <div className="grid gap-4 md:grid-cols-2"><label className="grid gap-2 text-sm font-medium text-white/75">Full name<input value={profile.name} onChange={(event) => update("name", event.target.value)} maxLength={160} required className={inputClass} /></label><label className="grid gap-2 text-sm font-medium text-white/75">Public designation<input value={profile.designation} onChange={(event) => update("designation", event.target.value)} maxLength={160} required className={inputClass} /></label></div>
            <div className="grid gap-4 lg:grid-cols-2">{imageField("portrait", "Profile photograph", "Displayed in the About and executive profile pages.")}{imageField("cover", "Cover photograph", "Optional background accent for the executive profile hero.")}</div>
            {textArea("Professional biography", "biography", 8)}
          </section>

          <section className="grid gap-5 rounded-3xl border border-white/[0.08] bg-[#0D1323]/78 p-5 sm:p-7">
            <div><h2 className="text-lg font-bold text-white">Message from the CEO</h2><p className="mt-1 max-w-3xl text-xs leading-5 text-white/45">The supplied statement starts as a draft and remains hidden from the public until its status is changed to Published.</p></div>
            {textArea("CEO message", "message", 6)}
            <div className="grid gap-4 md:grid-cols-[1fr_1fr]"><label className="grid gap-2 text-sm font-medium text-white/75">Message status<select value={profile.messageStatus} onChange={(event) => update("messageStatus", event.target.value as LeadershipProfile["messageStatus"])} className={inputClass}><option value="draft">Draft — not public</option><option value="published">Published</option></select></label>{imageField("signature", "Signature image", "Optional. Upload only a real signature provided for publication.")}</div>
          </section>

          <section className="grid gap-5 rounded-3xl border border-white/[0.08] bg-[#0D1323]/78 p-5 sm:p-7"><div><h2 className="text-lg font-bold text-white">Leadership direction</h2><p className="mt-1 text-xs text-white/45">Rendered as the philosophy and vision sections on the public profile.</p></div>{textArea("Leadership philosophy", "philosophy", 3)}{textArea("Vision statement", "vision", 3)}<div className="grid gap-4 md:grid-cols-2"><label className="grid gap-2 text-sm font-medium text-white/75">Responsibilities <span className="text-xs font-normal text-white/40">One item per line</span><textarea rows={8} value={responsibilityText} onChange={(event) => setResponsibilityText(event.target.value)} className={areaClass} /></label><label className="grid gap-2 text-sm font-medium text-white/75">Technology expertise <span className="text-xs font-normal text-white/40">One item per line</span><textarea rows={8} value={expertiseText} onChange={(event) => setExpertiseText(event.target.value)} className={areaClass} /></label></div></section>

          <section className="grid gap-5 rounded-3xl border border-white/[0.08] bg-[#0D1323]/78 p-5 sm:p-7"><div><h2 className="text-lg font-bold text-white">Professional links</h2><p className="mt-1 text-xs text-white/45">Only valid HTTPS social profile links are accepted. Confirm account ownership before marking a link verified; unverified links stay private.</p></div><div className="grid gap-4 md:grid-cols-2"><div className="grid gap-3"><label className="grid gap-2 text-sm font-medium text-white/75">LinkedIn URL<input type="url" value={profile.socialLinks.linkedin} onChange={(event) => { update("socialLinks", { ...profile.socialLinks, linkedin: event.target.value }); update("verifiedSocials", { ...profile.verifiedSocials, linkedin: false }); }} placeholder="https://www.linkedin.com/in/..." className={inputClass} /></label><label className="flex items-center gap-2 text-xs text-white/60"><input type="checkbox" checked={profile.verifiedSocials.linkedin} onChange={(event) => update("verifiedSocials", { ...profile.verifiedSocials, linkedin: event.target.checked })} className="h-4 w-4 accent-sky-400" />Account ownership is confirmed</label></div><div className="grid gap-3"><label className="grid gap-2 text-sm font-medium text-white/75">GitHub URL<input type="url" value={profile.socialLinks.github} onChange={(event) => { update("socialLinks", { ...profile.socialLinks, github: event.target.value }); update("verifiedSocials", { ...profile.verifiedSocials, github: false }); }} placeholder="https://github.com/..." className={inputClass} /></label><label className="flex items-center gap-2 text-xs text-white/60"><input type="checkbox" checked={profile.verifiedSocials.github} onChange={(event) => update("verifiedSocials", { ...profile.verifiedSocials, github: event.target.checked })} className="h-4 w-4 accent-sky-400" />Account ownership is confirmed</label></div></div></section>

          <section className="grid gap-5 rounded-3xl border border-white/[0.08] bg-[#0D1323]/78 p-5 sm:p-7"><div><h2 className="text-lg font-bold text-white">Search metadata and visibility</h2><p className="mt-1 text-xs text-white/45">Canonical URL and page schema are managed by the application.</p></div><label className="grid gap-2 text-sm font-medium text-white/75">SEO title<input value={profile.seoTitle} onChange={(event) => update("seoTitle", event.target.value)} maxLength={180} required className={inputClass} /></label><label className="grid gap-2 text-sm font-medium text-white/75">SEO description<textarea rows={3} value={profile.seoDescription} onChange={(event) => update("seoDescription", event.target.value)} maxLength={320} required className={areaClass} /></label><div className="grid gap-4 sm:grid-cols-2"><label className="grid gap-2 text-sm font-medium text-white/75">Profile publication status<select value={profile.status} onChange={(event) => update("status", event.target.value as LeadershipProfile["status"])} className={inputClass}><option value="draft">Draft — hidden</option><option value="published">Published</option></select></label><label className="flex min-h-11 items-center gap-3 rounded-xl border border-white/[0.08] bg-[#050816] px-4 text-sm text-white/75"><input type="checkbox" checked={profile.isVisible} onChange={(event) => update("isVisible", event.target.checked)} className="h-4 w-4 accent-sky-400" />Visible on the public site</label></div></section>

          <div className="sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#080e1c]/95 p-4 shadow-2xl backdrop-blur-xl"><p className="text-xs text-white/45">The public profile appears only when status is Published and visibility is enabled.</p><button type="submit" disabled={saving} className="inline-flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] px-5 text-sm font-bold text-white disabled:cursor-wait disabled:opacity-60"><Save className="h-4 w-4" />{saving ? "Saving changes…" : "Save leadership profile"}</button></div>
        </form>
      )}
    </div>
  );
}
