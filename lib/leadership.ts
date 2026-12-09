import "server-only";
import type { Document } from "mongodb";
import { DatabaseConnectionError, getMongoDb } from "@/lib/mongodb";
import { leadershipPortraitUrl } from "@/lib/leadership-media";

export const SITE_URL = "https://www.kenoratech.com";
export const LEADERSHIP_PATH = "/leadership/raj-patel";
export const ORGANIZATION_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;
export const PERSON_ID = `${SITE_URL}${LEADERSHIP_PATH}#person`;
export const LEADERSHIP_SLUG = "raj-patel";

export type LeadershipProfile = {
  slug: string;
  name: string;
  designation: string;
  profileImageId: string;
  coverImageId: string;
  biography: string;
  message: string;
  messageStatus: "draft" | "published";
  signatureImageId: string;
  philosophy: string;
  vision: string;
  responsibilities: string[];
  technologyExpertise: string[];
  socialLinks: { linkedin: string; github: string };
  verifiedSocials: { linkedin: boolean; github: boolean };
  seoTitle: string;
  seoDescription: string;
  isVisible: boolean;
  status: "draft" | "published";
  updatedAt?: string;
};

export const DEFAULT_LEADERSHIP_PROFILE: LeadershipProfile = {
  slug: LEADERSHIP_SLUG,
  name: "Raj R. Patel",
  designation: "Founder & CEO",
  profileImageId: "",
  coverImageId: "",
  biography:
    "Raj R. Patel is the Founder and Chief Executive Officer of KenoraTech, an independent technology business focused on building innovative, intelligent and scalable digital solutions.\n\nHe leads the company's strategic direction, technology development, product innovation and business growth, with a vision of transforming ideas into impactful digital experiences.\n\nUnder his leadership, KenoraTech focuses on software engineering, artificial intelligence, web development, mobile applications, business automation and next-generation digital products.\n\nHis vision is to build KenoraTech into a trusted technology brand recognized for innovation, quality, reliability and meaningful digital transformation.",
  message:
    "At KenoraTech, our vision goes beyond building software. We aim to transform ideas into meaningful digital experiences, solve real-world challenges and create technology that empowers businesses and individuals.\n\nOur commitment is to innovation, quality and continuous improvement as we build solutions designed for the future.",
  messageStatus: "draft",
  signatureImageId: "",
  philosophy:
    "Build with purpose, listen closely to the people a product serves, and keep improving the details that make technology useful, reliable and clear.",
  vision:
    "Build KenoraTech into a trusted technology brand recognized for innovation, quality, reliability and meaningful digital transformation.",
  responsibilities: [
    "Corporate Strategy",
    "Technology & Innovation",
    "Product Development",
    "Business Development",
    "Software Engineering",
    "Digital Transformation",
    "Artificial Intelligence Initiatives",
    "Brand Development",
    "Business Operations",
    "Long-Term Strategic Growth"
  ],
  technologyExpertise: [
    "Software Engineering",
    "Artificial Intelligence",
    "Web Development",
    "Mobile Applications",
    "Business Automation",
    "Digital Products"
  ],
  socialLinks: { linkedin: "", github: "" },
  verifiedSocials: { linkedin: false, github: false },
  seoTitle: "Raj R. Patel — Founder & CEO of KenoraTech",
  seoDescription:
    "Meet Raj R. Patel, Founder and Chief Executive Officer of KenoraTech, leading technology innovation, software development, artificial intelligence and digital transformation.",
  isVisible: true,
  status: "published"
};

function normalizeList(value: unknown, fallback: string[]) {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string").map((item) => item.trim()).filter(Boolean).slice(0, 30)
    : fallback;
}

export function normalizeLeadershipProfile(doc?: Document | null): LeadershipProfile {
  if (!doc) return { ...DEFAULT_LEADERSHIP_PROFILE, responsibilities: [...DEFAULT_LEADERSHIP_PROFILE.responsibilities], technologyExpertise: [...DEFAULT_LEADERSHIP_PROFILE.technologyExpertise], socialLinks: { ...DEFAULT_LEADERSHIP_PROFILE.socialLinks }, verifiedSocials: { ...DEFAULT_LEADERSHIP_PROFILE.verifiedSocials } };
  const links = doc.socialLinks && typeof doc.socialLinks === "object" ? doc.socialLinks as Record<string, unknown> : {};
  const verified = doc.verifiedSocials && typeof doc.verifiedSocials === "object" ? doc.verifiedSocials as Record<string, unknown> : {};
  return {
    ...DEFAULT_LEADERSHIP_PROFILE,
    slug: LEADERSHIP_SLUG,
    name: typeof doc.name === "string" ? doc.name : DEFAULT_LEADERSHIP_PROFILE.name,
    designation: typeof doc.designation === "string" ? doc.designation : DEFAULT_LEADERSHIP_PROFILE.designation,
    profileImageId: typeof doc.profileImageId === "string" ? doc.profileImageId : "",
    coverImageId: typeof doc.coverImageId === "string" ? doc.coverImageId : "",
    biography: typeof doc.biography === "string" ? doc.biography : DEFAULT_LEADERSHIP_PROFILE.biography,
    message: typeof doc.message === "string" ? doc.message : DEFAULT_LEADERSHIP_PROFILE.message,
    messageStatus: doc.messageStatus === "published" ? "published" : "draft",
    signatureImageId: typeof doc.signatureImageId === "string" ? doc.signatureImageId : "",
    philosophy: typeof doc.philosophy === "string" ? doc.philosophy : DEFAULT_LEADERSHIP_PROFILE.philosophy,
    vision: typeof doc.vision === "string" ? doc.vision : DEFAULT_LEADERSHIP_PROFILE.vision,
    responsibilities: normalizeList(doc.responsibilities, DEFAULT_LEADERSHIP_PROFILE.responsibilities),
    technologyExpertise: normalizeList(doc.technologyExpertise, DEFAULT_LEADERSHIP_PROFILE.technologyExpertise),
    socialLinks: {
      linkedin: typeof links.linkedin === "string" ? links.linkedin : "",
      github: typeof links.github === "string" ? links.github : ""
    },
    verifiedSocials: { linkedin: verified.linkedin === true, github: verified.github === true },
    seoTitle: typeof doc.seoTitle === "string" ? doc.seoTitle : DEFAULT_LEADERSHIP_PROFILE.seoTitle,
    seoDescription: typeof doc.seoDescription === "string" ? doc.seoDescription : DEFAULT_LEADERSHIP_PROFILE.seoDescription,
    isVisible: doc.isVisible !== false,
    status: doc.status === "draft" ? "draft" : "published",
    updatedAt: doc.updatedAt instanceof Date ? doc.updatedAt.toISOString() : undefined
  };
}

export async function readLeadershipProfile() {
  try {
    const db = await getMongoDb();
    const doc = await db.collection("leadership_profiles").findOne({ slug: LEADERSHIP_SLUG });
    return normalizeLeadershipProfile(doc);
  } catch (error) {
    if (error instanceof DatabaseConnectionError) return normalizeLeadershipProfile();
    throw error;
  }
}

export async function readPublicLeadershipProfile() {
  const profile = await readLeadershipProfile();
  if (profile.status !== "published" || !profile.isVisible) return null;
  if (profile.messageStatus !== "published") return { ...profile, message: "", signatureImageId: "" };
  return profile;
}

export async function readLeadershipProfileForAdmin() {
  const db = await getMongoDb();
  const doc = await db.collection("leadership_profiles").findOne({ slug: LEADERSHIP_SLUG });
  return normalizeLeadershipProfile(doc);
}

export function profileImageUrl(id: string) {
  return id ? `/api/leadership-image/${encodeURIComponent(id)}` : "";
}

export function toJsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");
}

export function personStructuredData(profile: LeadershipProfile) {
  const sameAs = [
    profile.verifiedSocials.linkedin ? profile.socialLinks.linkedin : "",
    profile.verifiedSocials.github ? profile.socialLinks.github : ""
  ].filter(Boolean);
  return {
    "@type": "Person",
    "@id": PERSON_ID,
    name: profile.name,
    jobTitle: profile.designation,
    url: `${SITE_URL}${LEADERSHIP_PATH}`,
    description: profile.biography.replace(/\s+/g, " ").trim(),
    worksFor: { "@id": ORGANIZATION_ID },
    address: {
      "@type": "PostalAddress",
      addressLocality: "Valsad",
      addressRegion: "Gujarat",
      addressCountry: "IN"
    },
    knowsAbout: profile.technologyExpertise,
    image: `${SITE_URL}${leadershipPortraitUrl(profile.profileImageId)}`,
    ...(sameAs.length ? { sameAs } : {})
  };
}
