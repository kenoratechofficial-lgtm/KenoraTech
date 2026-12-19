export const platforms = ["website", "android", "windows"] as const;
export type Platform = typeof platforms[number];
export const platformNames = { website: "Website", android: "Android", windows: "Windows" };
export const maxScreenshots = 40;
export const maxImageBytes = 4 * 1024 * 1024;

export type Screenshot = {
  imageId: string;
  platform: Platform;
  title: string;
  description: string;
  alt: string;
};

export type Tour = {
  slug: string;
  revision: string;
  status: "published" | "draft";
  description: string;
  shortDescription: string;
  platforms: Platform[];
  isGame: boolean;
  screenshots: Screenshot[];
  coverId: string;
  steps: { title: string; description: string }[];
  features: string[];
  useCases: string[];
  seoTitle: string;
  seoDescription: string;
};

export type TourProject = {
  id: string;
  title: string;
  description: string;
  category: string;
  status: "published" | "draft";
  tour?: Tour;
};

export function newTour(project: TourProject): Tour {
  return {
    slug: "", revision: "", status: "draft", description: "", shortDescription: "",
    platforms: ["website"], isGame: /\bgames?\b/i.test(project.category),
    screenshots: [], coverId: "", steps: [], features: [], useCases: [],
    seoTitle: "", seoDescription: ""
  };
}

export function productTourUrl(slug: string) {
  return `/portfolio/tours/${slug}`;
}

export type ImageSize = "full" | "card" | "thumbnail";
export function screenshotUrl(id: string, size: ImageSize = "full") {
  return `/product-tour/media/${id}${size === "full" ? "" : "?size=" + size}`;
}
