import type { MetadataRoute } from "next";
import { readPublicLeadershipProfile, SITE_URL } from "@server/services/leadership";
import { publishedTourSlugs } from "@server/services/product-tours";
import { productTourUrl } from "@shared/product-tour";

export const dynamic = "force-dynamic";

const pages: Array<{ path: string; changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"]; priority: number }> = [
  { path: "", changeFrequency: "weekly", priority: 1 },
  { path: "/services", changeFrequency: "monthly", priority: 0.9 },
  { path: "/portfolio", changeFrequency: "monthly", priority: 0.9 },
  { path: "/about", changeFrequency: "monthly", priority: 0.8 },
  { path: "/pricing", changeFrequency: "monthly", priority: 0.8 },
  { path: "/process", changeFrequency: "monthly", priority: 0.8 },
  { path: "/faq", changeFrequency: "monthly", priority: 0.7 },
  { path: "/contact", changeFrequency: "monthly", priority: 0.8 },
  { path: "/book-consultation", changeFrequency: "monthly", priority: 0.7 },
  { path: "/careers", changeFrequency: "weekly", priority: 0.7 },
  { path: "/privacy-policy", changeFrequency: "yearly", priority: 0.3 },
  { path: "/terms-and-conditions", changeFrequency: "yearly", priority: 0.3 },
  { path: "/cookie-policy", changeFrequency: "yearly", priority: 0.3 },
  { path: "/copyright-notice", changeFrequency: "yearly", priority: 0.2 }
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const routes = [...pages];
  const [profile, slugs] = await Promise.all([
    readPublicLeadershipProfile(),
    publishedTourSlugs().catch(error => {
      console.error("Unable to list product tours for sitemap", error);
      return [];
    })
  ]);
  for (const slug of slugs) routes.push({ path: productTourUrl(slug), changeFrequency: "weekly", priority: 0.8 });
  if (profile) routes.splice(3, 0, { path: "/leadership/raj-patel", changeFrequency: "monthly", priority: 0.7 });
  return routes.map(({ path, changeFrequency, priority }) => ({
    url: `${SITE_URL}${path}`,
    changeFrequency,
    priority
  }));
}
