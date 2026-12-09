"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Github, Linkedin, MoveUpRight, Quote } from "lucide-react";
import type { LeadershipProfile } from "@/lib/leadership";

const profileImageUrl = (id: string) => id ? `/api/leadership-image/${encodeURIComponent(id)}` : "";

function InitialsPortrait({ large = false }: { large?: boolean }) {
  return (
    <div className="relative grid h-full w-full place-items-center overflow-hidden bg-[radial-gradient(ellipse_at_25%_18%,rgba(64,185,255,.3),transparent_45%),radial-gradient(ellipse_at_80%_78%,rgba(137,76,255,.32),transparent_42%),linear-gradient(145deg,#111a2b,#080d19_62%,#10192c)]">
      <div className="absolute inset-4 rounded-[1.35rem] border border-white/[0.08]" aria-hidden="true" />
      <div className="absolute inset-x-8 bottom-8 h-px bg-gradient-to-r from-transparent via-white/35 to-transparent" aria-hidden="true" />
      <span className={`relative font-semibold tracking-[-0.08em] text-white/90 ${large ? "text-[9rem] sm:text-[12rem]" : "text-7xl"}`} aria-label="Raj R. Patel initials">RP</span>
      <span className="absolute bottom-12 text-[0.65rem] font-semibold uppercase tracking-[0.3em] text-white/50">KenoraTech Leadership</span>
    </div>
  );
}

export function ExecutivePortrait({ profile, className = "", large = false }: { profile: LeadershipProfile; className?: string; large?: boolean }) {
  return (
    <div className={`relative overflow-hidden ${className}`}>
      {profile.profileImageId ? <Image src={profileImageUrl(profile.profileImageId)} alt={`${profile.name}, ${profile.designation} of KenoraTech`} fill priority={large} sizes={large ? "(max-width: 1024px) 100vw, 36rem" : "(max-width: 768px) 90vw, 33rem"} className="object-cover object-center" /> : <InitialsPortrait large={large} />}
    </div>
  );
}

export function LeadershipFeature({ profile }: { profile: LeadershipProfile }) {
  const reducedMotion = useReducedMotion();
  return (
    <motion.section id="leadership" aria-labelledby="leadership-heading" initial={reducedMotion ? false : { opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ duration: reducedMotion ? 0 : 0.55, ease: "easeOut" }} className="relative isolate overflow-hidden bg-[#030711] py-20 text-white sm:py-24">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_14%_44%,rgba(32,119,255,.16),transparent_28rem),radial-gradient(ellipse_at_85%_70%,rgba(130,49,255,.16),transparent_30rem)]" aria-hidden="true" />
      <div className="container relative">
        <div className="mb-10 max-w-2xl"><p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#93a6c5]">Leadership</p><h2 id="leadership-heading" className="mt-3 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">Founder-led. Built for what&apos;s next.</h2></div>
        <div className="grid overflow-hidden rounded-[1.6rem] border border-white/[0.1] bg-white/[0.035] shadow-[0_30px_100px_rgba(0,0,0,.28)] backdrop-blur-xl lg:grid-cols-[.82fr_1.18fr]">
          <div className="relative min-h-[380px] border-b border-white/[0.08] p-3 sm:min-h-[480px] lg:border-b-0 lg:border-r">
            <div className="absolute inset-3 rounded-[1.25rem] bg-gradient-to-br from-[#38c6ff]/70 via-[#7864ff]/60 to-[#c16fff]/55 p-px"><div className="h-full overflow-hidden rounded-[1.2rem] bg-[#09101e]"><ExecutivePortrait profile={profile} className="h-full w-full" /></div></div>
            <div className="absolute bottom-8 left-8 rounded-full border border-white/[0.12] bg-[#060b17]/75 px-4 py-2 text-xs font-medium tracking-wide text-white/75 backdrop-blur-md">KenoraTech <span className="mx-1 text-white/35">/</span> Executive Leadership</div>
          </div>
          <div className="flex flex-col justify-center p-7 sm:p-10 lg:p-14">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#78d8ff]">{profile.designation}</p>
            <h3 className="mt-3 text-4xl font-semibold tracking-[-0.055em] sm:text-5xl">{profile.name}</h3>
            <p className="mt-3 text-sm text-white/52">Valsad, Gujarat, India</p>
            <div className="my-7 h-px w-20 bg-gradient-to-r from-[#40c7ff] via-[#8571ff] to-transparent" />
            <div className="space-y-4 text-[0.98rem] leading-8 text-white/72">{profile.biography.split(/\n\s*\n/).filter(Boolean).map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-white/[0.08] bg-white/[0.035] p-4"><p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-[#90a8cb]">Leadership philosophy</p><p className="mt-2 text-sm leading-6 text-white/70">{profile.philosophy}</p></div>
              <div className="rounded-xl border border-white/[0.08] bg-white/[0.035] p-4"><p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-[#90a8cb]">Vision</p><p className="mt-2 text-sm leading-6 text-white/70">{profile.vision}</p></div>
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/leadership/raj-patel" className="inline-flex min-h-12 items-center gap-3 rounded-lg bg-gradient-to-r from-[#773cff] to-[#1b9de9] px-5 text-sm font-semibold text-white shadow-[0_12px_32px_rgba(70,93,255,.2)] transition hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-300">View Executive Profile <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
              {profile.verifiedSocials.linkedin && profile.socialLinks.linkedin ? <a href={profile.socialLinks.linkedin} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-white/[0.14] bg-white/[0.04] px-4 text-sm font-semibold text-white/85 transition hover:bg-white/[0.08] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-300"><Linkedin className="h-4 w-4" aria-hidden="true" /> LinkedIn <MoveUpRight className="h-3.5 w-3.5" aria-hidden="true" /></a> : null}
              {profile.verifiedSocials.github && profile.socialLinks.github ? <a href={profile.socialLinks.github} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-white/[0.14] bg-white/[0.04] px-4 text-sm font-semibold text-white/85 transition hover:bg-white/[0.08] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-300"><Github className="h-4 w-4" aria-hidden="true" /> GitHub <MoveUpRight className="h-3.5 w-3.5" aria-hidden="true" /></a> : null}
            </div>
          </div>
        </div>
        {profile.messageStatus === "published" && profile.message.trim() ? <LeadershipMessage profile={profile} /> : null}
      </div>
    </motion.section>
  );
}

export function LeadershipTeaser({ profile }: { profile: LeadershipProfile }) {
  const reducedMotion = useReducedMotion();
  return (
    <motion.section aria-label={`Leadership: ${profile.name}, ${profile.designation}`} initial={reducedMotion ? false : { opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: reducedMotion ? 0 : 0.45 }} className="container py-14 sm:py-18">
      <div className="flex flex-col gap-6 rounded-2xl border border-white/[0.1] bg-[#08101e]/90 p-5 text-white shadow-[0_24px_70px_rgba(0,0,0,.22)] sm:flex-row sm:items-center sm:p-7">
        <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-white/10 bg-[#0c1830]"><ExecutivePortrait profile={profile} className="h-full w-full" /></div>
        <div className="min-w-0 flex-1"><p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7bcfff]">Founder &amp; CEO</p><h2 className="mt-1 text-2xl font-semibold tracking-tight">{profile.name}</h2><p className="mt-1 text-sm text-white/60">Leading KenoraTech&apos;s strategy, technology and product innovation.</p></div>
        <Link href="/leadership/raj-patel" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-white/15 px-4 text-sm font-semibold text-white/85 transition hover:border-sky-300/55 hover:bg-white/[0.05] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-300">Meet our founder <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
      </div>
    </motion.section>
  );
}

export function LeadershipMessage({ profile }: { profile: LeadershipProfile }) {
  return (
    <section className="relative mt-10 overflow-hidden rounded-[1.4rem] border border-white/[0.1] bg-[#090f1d]/75 p-7 sm:p-10">
      <div className="pointer-events-none absolute inset-0 opacity-60 [background-image:linear-gradient(135deg,transparent_0%,rgba(90,109,255,.06)_48%,transparent_49%),radial-gradient(circle_at_90%_10%,rgba(53,188,255,.12),transparent_18rem)]" aria-hidden="true" />
      <div className="relative max-w-4xl"><Quote className="h-8 w-8 text-[#73ceff]" aria-hidden="true" /><p className="mt-5 whitespace-pre-line text-xl font-medium leading-9 tracking-[-0.02em] text-white/90 sm:text-2xl sm:leading-10">{profile.message}</p>
        <div className="mt-8 flex items-end justify-between gap-6 border-t border-white/[0.1] pt-6"><div><p className="font-semibold text-white">{profile.name}</p><p className="mt-1 text-sm text-white/55">{profile.designation}, KenoraTech</p></div>{profile.signatureImageId ? <Image src={profileImageUrl(profile.signatureImageId)} alt={`Signature of ${profile.name}`} width={170} height={64} className="max-h-14 w-auto object-contain opacity-85" /> : null}</div>
      </div>
    </section>
  );
}
