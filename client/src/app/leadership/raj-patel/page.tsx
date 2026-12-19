import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ArrowUpRight, BriefcaseBusiness, Building2, Check, ChevronRight, Cpu, Github, Linkedin, MapPin, Target } from "lucide-react";
import { ExecutivePortrait, LeadershipMessage } from "@/components/executive-profile";
import { LEADERSHIP_PATH, ORGANIZATION_ID, PERSON_ID, SITE_URL, WEBSITE_ID, personStructuredData, profileImageUrl, readPublicLeadershipProfile, toJsonLd } from "@server/services/leadership";
import { leadershipPortraitUrl } from "@shared/leadership-media";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const profile = await readPublicLeadershipProfile();
  if (!profile) return { title: "Executive Profile", robots: { index: false, follow: false } };
  const image = `${SITE_URL}${leadershipPortraitUrl(profile.profileImageId)}`;
  return {
    title: { absolute: profile.seoTitle }, description: profile.seoDescription,
    alternates: { canonical: LEADERSHIP_PATH },
    openGraph: { type: "profile", title: profile.seoTitle, description: profile.seoDescription, url: `${SITE_URL}${LEADERSHIP_PATH}`, siteName: "KenoraTech", locale: "en_IN", images: [{ url: image, alt: `${profile.name}, Founder & CEO of KenoraTech` }] },
    twitter: { card: "summary_large_image", title: profile.seoTitle, description: profile.seoDescription, images: [image] },
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large" } }
  };
}

export default async function RajPatelLeadershipPage() {
  const profile = await readPublicLeadershipProfile();
  if (!profile) notFound();
  const profileSchema = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "ProfilePage", "@id": `${SITE_URL}${LEADERSHIP_PATH}#profilepage`, url: `${SITE_URL}${LEADERSHIP_PATH}`, name: profile.seoTitle, description: profile.seoDescription, isPartOf: { "@id": WEBSITE_ID }, about: { "@id": ORGANIZATION_ID }, mainEntity: { "@id": PERSON_ID }, breadcrumb: { "@id": `${SITE_URL}${LEADERSHIP_PATH}#breadcrumb` } },
      personStructuredData(profile),
      { "@type": "BreadcrumbList", "@id": `${SITE_URL}${LEADERSHIP_PATH}#breadcrumb`, itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` }, { "@type": "ListItem", position: 2, name: "Leadership", item: `${SITE_URL}/about` }, { "@type": "ListItem", position: 3, name: profile.name, item: `${SITE_URL}${LEADERSHIP_PATH}` }] }
    ]
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toJsonLd(profileSchema) }} />
      <section className="relative isolate overflow-hidden bg-[#030711] text-white">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_12%_12%,rgba(39,133,255,.16),transparent_29rem),radial-gradient(ellipse_at_88%_42%,rgba(138,66,255,.12),transparent_32rem)]" aria-hidden="true" />
        <div className="container relative pb-20 pt-7 sm:pb-28 sm:pt-10">
          <nav aria-label="Breadcrumb" className="mb-8 flex items-center gap-2 text-sm text-white/50"><Link href="/" className="transition hover:text-white">Home</Link><ChevronRight className="h-3.5 w-3.5" aria-hidden="true" /><Link href="/about" className="transition hover:text-white">Leadership</Link><ChevronRight className="h-3.5 w-3.5" aria-hidden="true" /><span aria-current="page" className="text-white/80">{profile.name}</span></nav>
          <section aria-labelledby="executive-name" className="grid items-center gap-8 lg:grid-cols-[.86fr_1.14fr] lg:gap-14">
            <div className="relative min-h-[420px] overflow-hidden rounded-[1.7rem] border border-white/[0.12] bg-[#0a1221] p-3 shadow-[0_32px_100px_rgba(0,0,0,.34)] sm:min-h-[560px]">
              {profile.coverImageId ? <Image src={profileImageUrl(profile.coverImageId)} alt="" fill priority className="object-cover opacity-25" sizes="(max-width: 1024px) 100vw, 42vw" /> : null}
              <div className="absolute inset-3 overflow-hidden rounded-[1.3rem] border border-white/[0.08] bg-gradient-to-br from-[#30c5ff]/65 via-[#6b6cff]/55 to-[#a850ff]/65 p-px"><div className="h-full overflow-hidden rounded-[1.25rem] bg-[#07101d]"><ExecutivePortrait profile={profile} className="h-full w-full" large /></div></div>
              <div className="absolute bottom-7 left-7 right-7 flex items-center justify-between gap-4 rounded-xl border border-white/[0.1] bg-[#050a15]/75 px-4 py-3 backdrop-blur-xl"><span className="text-xs font-semibold uppercase tracking-[0.18em] text-white/72">KenoraTech</span><span className="h-px flex-1 bg-gradient-to-r from-white/30 to-transparent" aria-hidden="true" /><span className="text-xs text-white/50">Executive Leadership</span></div>
            </div>
            <div className="py-4 lg:py-10">
              <p className="inline-flex items-center gap-2 rounded-full border border-sky-300/20 bg-sky-200/[0.05] px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-sky-200"><span className="h-1.5 w-1.5 rounded-full bg-sky-300" />Founder &amp; CEO</p>
              <h1 id="executive-name" className="mt-6 text-5xl font-semibold leading-[1.03] tracking-[-0.065em] sm:text-6xl xl:text-7xl">{profile.name}</h1>
              <p className="mt-5 text-lg font-medium text-white/74">{profile.designation}, KenoraTech</p><p className="mt-3 flex items-center gap-2 text-sm text-white/50"><MapPin className="h-4 w-4 text-sky-200/80" aria-hidden="true" />Valsad, Gujarat, India</p>
              <div className="my-8 h-px w-24 bg-gradient-to-r from-[#36caff] via-[#8773ff] to-transparent" />
              <p className="max-w-2xl text-lg leading-8 text-white/75">{profile.biography.split(/\n\s*\n/)[0]}</p>
              <div className="mt-8 flex flex-wrap gap-3"><Link href="/contact" className="inline-flex min-h-12 items-center gap-3 rounded-lg bg-gradient-to-r from-[#773cff] to-[#1b9de9] px-5 text-sm font-semibold text-white shadow-[0_12px_32px_rgba(70,93,255,.2)] transition hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-300">Contact KenoraTech <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>{profile.verifiedSocials.linkedin && profile.socialLinks.linkedin ? <a href={profile.socialLinks.linkedin} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-white/[0.14] bg-white/[0.04] px-4 text-sm font-semibold text-white/85 transition hover:bg-white/[0.08] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-300"><Linkedin className="h-4 w-4" aria-hidden="true" />LinkedIn <ArrowUpRight className="h-4 w-4" aria-hidden="true" /></a> : null}{profile.verifiedSocials.github && profile.socialLinks.github ? <a href={profile.socialLinks.github} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-white/[0.14] bg-white/[0.04] px-4 text-sm font-semibold text-white/85 transition hover:bg-white/[0.08] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-300"><Github className="h-4 w-4" aria-hidden="true" />GitHub <ArrowUpRight className="h-4 w-4" aria-hidden="true" /></a> : null}</div>
            </div>
          </section>
        </div>
      </section>

      <section className="section-band bg-card/35 py-16 sm:py-20"><div className="container grid gap-10 lg:grid-cols-[.7fr_1.3fr]"><div><p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">Executive profile</p><h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">Leadership grounded in useful technology.</h2><p className="mt-5 flex items-center gap-2 text-sm text-muted-foreground"><Building2 className="h-4 w-4" aria-hidden="true" />Independent technology business</p></div><div className="space-y-5 text-base leading-8 text-muted-foreground">{profile.biography.split(/\n\s*\n/).slice(1).map((paragraph, index) => <p key={index}>{paragraph}</p>)}<p>KenoraTech is a sole proprietorship based in Valsad, Gujarat, India.</p></div></div></section>

      {profile.messageStatus === "published" && profile.message.trim() ? <section className="bg-[#030711] py-12 text-white"><div className="container"><LeadershipMessage profile={profile} /></div></section> : null}

      <section className="section-band py-16 sm:py-20"><div className="container grid gap-6 md:grid-cols-2">
        <article className="rounded-2xl border bg-card/70 p-7 shadow-inner-border sm:p-9"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><Target className="h-5 w-5" aria-hidden="true" /></div><p className="mt-6 text-xs font-semibold uppercase tracking-[0.2em] text-primary">Leadership philosophy</p><h2 className="mt-3 text-2xl font-semibold tracking-tight">Build with purpose.</h2><p className="mt-4 leading-7 text-muted-foreground">{profile.philosophy}</p></article>
        <article className="rounded-2xl border bg-card/70 p-7 shadow-inner-border sm:p-9"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><BriefcaseBusiness className="h-5 w-5" aria-hidden="true" /></div><p className="mt-6 text-xs font-semibold uppercase tracking-[0.2em] text-primary">Strategic vision</p><h2 className="mt-3 text-2xl font-semibold tracking-tight">Trusted technology. Meaningful impact.</h2><p className="mt-4 leading-7 text-muted-foreground">{profile.vision}</p></article>
      </div></section>

      <section className="section-band bg-card/35 py-16 sm:py-20"><div className="container"><div className="max-w-2xl"><p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">Core responsibilities</p><h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">Stewardship across the business.</h2></div><div className="mt-9 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{profile.responsibilities.map((item, index) => <article key={item} className="flex min-h-16 items-center gap-4 rounded-xl border bg-background/70 px-4 py-3 shadow-inner-border"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-xs font-semibold text-primary">{String(index + 1).padStart(2, "0")}</span><h3 className="font-medium">{item}</h3></article>)}</div></div></section>

      <section className="section-band py-16 sm:py-20"><div className="container grid gap-10 lg:grid-cols-2">
        <div><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><Cpu className="h-5 w-5" aria-hidden="true" /></div><p className="mt-5 text-xs font-semibold uppercase tracking-[0.22em] text-primary">Technology expertise</p><h2 className="mt-3 text-3xl font-semibold tracking-tight">Capabilities for the digital economy.</h2><div className="mt-6 flex flex-wrap gap-2">{profile.technologyExpertise.map((item) => <span key={item} className="inline-flex items-center gap-2 rounded-full border bg-card/70 px-3 py-2 text-sm text-muted-foreground"><Check className="h-3.5 w-3.5 text-primary" aria-hidden="true" />{item}</span>)}</div></div>
        <div className="grid gap-5 sm:grid-cols-2"><article className="rounded-2xl border bg-card/70 p-6 shadow-inner-border"><p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Business initiatives</p><h3 className="mt-3 text-xl font-semibold">Turning ideas into delivery.</h3><p className="mt-3 text-sm leading-7 text-muted-foreground">Strategy, product innovation, business development and digital transformation guide KenoraTech&apos;s work.</p></article><article className="rounded-2xl border bg-card/70 p-6 shadow-inner-border"><p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Product ecosystem</p><h3 className="mt-3 text-xl font-semibold">Connected digital solutions.</h3><p className="mt-3 text-sm leading-7 text-muted-foreground">Software engineering, web and mobile experiences, AI initiatives, business automation and next-generation digital products.</p><Link href="/services" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">Explore services <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link></article></div>
      </div></section>

      <section className="container pb-20 sm:pb-24"><div className="rounded-[1.6rem] border border-[#5265bd]/25 bg-[linear-gradient(120deg,rgba(82,53,170,.12),rgba(21,110,170,.1))] p-7 sm:flex sm:items-center sm:justify-between sm:gap-8 sm:p-10"><div><p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">Connect with KenoraTech</p><h2 className="mt-3 text-2xl font-semibold tracking-tight">Have a technology initiative in mind?</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Contact our team to discuss your project or business needs.</p></div><Link href="/contact" className="mt-6 inline-flex min-h-12 items-center gap-3 rounded-lg bg-gradient-to-r from-[#773cff] to-[#1b9de9] px-5 text-sm font-semibold text-white sm:mt-0">Contact KenoraTech <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link></div></section>
    </>
  );
}
