import type { Metadata } from "next";
import { CtaSection } from "@/components/sections/cta-section";
import { HomeThreeHero } from "@/components/sections/home-three-hero";
import { ServicesSection } from "@/components/sections/services-section";
import { LeadershipTeaser } from "@/components/executive-profile";
import { readPublicLeadershipProfile } from "@server/services/leadership";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  alternates: { canonical: "/" }
};

export default async function Home() {
  const leader = await readPublicLeadershipProfile();
  return (
    <>
      <HomeThreeHero />
      <ServicesSection />
      {leader ? <LeadershipTeaser profile={leader} /> : null}
      <CtaSection />
    </>
  );
}
