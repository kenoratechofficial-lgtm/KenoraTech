import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowRight, BadgeCheck, Check, ChevronRight, Code2, Github, Home, Linkedin } from "lucide-react";
import { platformNames, type Tour } from "@shared/product-tour";
import { cn } from "@/lib/utils";
import { ScreenshotGallery } from "./ScreenshotGallery";

const panel = "rounded-2xl border border-[#3b4463] bg-gradient-to-br from-[#181d31] to-[#0b1020]";

type Developer = { name: string; designation: string; linkedinUrl?: string; githubUrl?: string };

export function TourDetail({ title, tour, developers = [], preview }: { title: string; tour: Tour; developers?: Developer[]; preview?: boolean }) {
  return (
    <article className="motion-safe:animate-[tour-enter_.35s_ease-out] pt-7">
      {!preview ? (
        <nav aria-label="Breadcrumb" className="mb-7 text-sm text-[#c5cfe9]">
          <ol className="flex flex-wrap items-center gap-2">
            <li><Link href="/" aria-label="Home" className="inline-flex hover:text-white"><Home className="h-4 w-4" aria-hidden /></Link></li>
            <li aria-hidden><ChevronRight className="h-4 w-4 text-[#9ca8c8]" /></li>
            <li><Link href="/portfolio" className="hover:text-white hover:underline">Portfolio</Link></li>
            <li aria-hidden><ChevronRight className="h-4 w-4 text-[#9ca8c8]" /></li>
            <li aria-current="page" className="break-words text-white">{title}</li>
          </ol>
        </nav>
      ) : null}
      <header className="mb-6">
        <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(15rem,auto)] md:items-start">
          <div className="min-w-0">
            <h1 className="break-words text-4xl font-black leading-tight tracking-tight lg:text-5xl">{title}</h1>
            <p className="mt-2 max-w-4xl whitespace-pre-line break-words text-lg leading-7 text-[#bfcae6]">{tour.description}</p>
          </div>
          {!preview && developers.length ? <aside aria-label={`Developed by ${developers.map(person => person.name).join(", ")}`} className="relative isolate overflow-hidden rounded-2xl border border-violet-400/50 bg-[#080d23] p-4 shadow-[0_0_30px_rgba(103,47,255,.16),inset_0_1px_0_rgba(255,255,255,.08)] md:w-[19rem]">
            <span aria-hidden className="pointer-events-none absolute -left-12 -top-16 -z-10 h-36 w-36 rounded-full bg-violet-600/20 blur-3xl" />
            <div className="flex items-center justify-center gap-2 border-b border-white/10 pb-3 text-[11px] font-bold uppercase tracking-[0.2em] text-[#c3c9e4]">
              <Code2 className="h-5 w-5 text-fuchsia-400" aria-hidden />Developed by
            </div>
            <div className="grid gap-4 pt-4">
              {developers.map(person => <div key={person.name} className="flex min-w-0 items-center gap-3">
                <span className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-full border border-violet-400/60 bg-[#050817] shadow-[0_0_18px_rgba(67,91,255,.35)]">
                  <Image src="/kenora-tech-logo.png" alt="KenoraTech logo" width={56} height={56} className="h-full w-full object-contain p-2" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="break-words text-lg font-extrabold leading-tight text-white">{person.name}</p>
                  <p className="mt-1 flex items-center gap-1 text-xs font-medium text-[#b7c1df]">{person.designation || "Developer"} <BadgeCheck className="h-4 w-4 shrink-0 fill-violet-500 text-violet-200" aria-label="Verified" /></p>
                  {person.linkedinUrl || person.githubUrl ? <div className="mt-2 flex gap-2">
                    {person.githubUrl ? <a href={person.githubUrl} target="_blank" rel="noopener noreferrer" aria-label={`${person.name} on GitHub`} className="grid h-8 w-8 place-items-center rounded-lg border border-white/15 bg-white/[0.04] text-[#dce5ff] transition hover:border-violet-300 hover:text-white"><Github className="h-4 w-4" aria-hidden /></a> : null}
                    {person.linkedinUrl ? <a href={person.linkedinUrl} target="_blank" rel="noopener noreferrer" aria-label={`${person.name} on LinkedIn`} className="grid h-8 w-8 place-items-center rounded-lg border border-white/15 bg-white/[0.04] text-[#dce5ff] transition hover:border-violet-300 hover:text-white"><Linkedin className="h-4 w-4" aria-hidden /></a> : null}
                  </div> : null}
                </div>
              </div>)}
            </div>
          </aside> : null}
        </div>
        {tour.platforms.length === 1 ? (
          <ul aria-label="Supported platforms" className="mt-4 flex flex-wrap gap-2">
            {tour.platforms.map(platform => <li key={platform} className="rounded-full bg-[#403675] px-3 py-1 text-xs font-semibold text-violet-50">{platformNames[platform]}</li>)}
          </ul>
        ) : null}
      </header>
      <ScreenshotGallery platforms={tour.platforms} screenshots={tour.screenshots} coverId={tour.coverId} preview={preview} />
      {tour.steps.length ? (
        <section className="mt-8">
          <h2 className="mb-3 text-2xl font-extrabold sm:text-3xl">How it works</h2>
          <ol className={cn(panel, "grid gap-5 p-5", tour.steps.length === 2 && "md:grid-cols-2", tour.steps.length > 2 && "md:grid-cols-3")}>
            {tour.steps.map((step, index) => (
              <li key={index} className="flex min-w-0 items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#8a46fa] to-[#5b35d6] font-bold" aria-hidden>{index + 1}</span>
                <div className="min-w-0">
                  <h3 className="break-words font-bold">{step.title}</h3>
                  <p className="mt-1 whitespace-pre-line break-words text-sm leading-6 text-[#c6d0ed]">{step.description}</p>
                </div>
                {index + 1 < tour.steps.length && (index + 1) % 3 !== 0 ? <ArrowRight aria-hidden className="ml-auto hidden h-4 w-4 shrink-0 self-center text-violet-300 md:block" /> : null}
              </li>
            ))}
          </ol>
        </section>
      ) : null}
      {tour.features.length ? <TourList title="Key features" items={tour.features} /> : null}
      {tour.useCases.length ? <TourList title="Product use cases" items={tour.useCases} /> : null}
      {!preview ? (
        <div className="mt-9 flex flex-wrap items-center gap-4">
          <Link href="/portfolio" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#454e70] px-4 text-sm font-semibold transition hover:border-violet-400">
            <ArrowLeft className="h-4 w-4" aria-hidden /> Back to Portfolio
          </Link>
        </div>
      ) : null}
    </article>
  );
}

function TourList({ title, items }: { title: string; items: string[] }) {
  return (
    <section className="mt-7">
      <h2 className="mb-3 text-2xl font-extrabold sm:text-3xl">{title}</h2>
      <ul className={`${panel} grid gap-x-8 gap-y-3 p-5 md:grid-cols-2`}>
        {items.map((item, index) => (
          <li key={index} className="flex min-w-0 items-start gap-3">
            <Check aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-violet-400" />
            <span className="min-w-0 whitespace-pre-line break-words text-sm leading-6 text-[#e0e6f7]">{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
