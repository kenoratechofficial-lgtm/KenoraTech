import "server-only";
import { maxScreenshots, platforms, type Platform, type Tour } from "@shared/product-tour";

export class TourError extends Error {
  constructor(message: string, readonly status = 400) {
    super(message);
  }
}

function record(value: unknown): Record<string, unknown> {
  if (!value || Array.isArray(value) || typeof value !== "object") throw new TourError("Invalid tour data.");
  return value as Record<string, unknown>;
}

function text(value: unknown, limit: number, label: string, required = false) {
  const result = typeof value === "string" ? value.trim() : "";
  if (required && !result) throw new TourError(`Enter ${label} before publishing.`);
  if (result.length > limit) throw new TourError(`${label} must be ${limit} characters or fewer.`);
  return result;
}

function list(value: unknown, label: string, limit = 40): unknown[] {
  if (!Array.isArray(value) || value.length > limit) throw new TourError(`Provide up to ${limit} ${label}.`);
  return value;
}

function platform(value: unknown) {
  if (!platforms.includes(value as Platform)) throw new TourError("Invalid platform.");
  return value as Platform;
}

export function validateTour(input: unknown): Omit<Tour, "slug"> {
  const data = record(input);
  if (data.status !== "published" && data.status !== "draft") throw new TourError("Select a publication status.");
  const publishing = data.status === "published";
  const selected = [...new Set(list(data.platforms, "platforms", platforms.length).map(platform))];
  const screenshots = list(data.screenshots, "screenshots", maxScreenshots).map((value, index) => {
    const shot = record(value);
    const imageId = text(shot.imageId, 24, "image ID");
    if (!/^[0-9a-f]{24}$/.test(imageId)) throw new TourError("Invalid screenshot ID.");
    const target = platform(shot.platform);
    if (!selected.includes(target)) throw new TourError("Assign screenshots only to supported platforms.");
    return {
      imageId, platform: target,
      title: text(shot.title, 120, `a title for screenshot ${index + 1}`, publishing),
      description: text(shot.description, 1000, `a description for screenshot ${index + 1}`, publishing),
      alt: text(shot.alt, 300, `alt text for screenshot ${index + 1}`, publishing)
    };
  });
  const ids = new Set(screenshots.map(shot => shot.imageId));
  if (ids.size !== screenshots.length) throw new TourError("Remove duplicate screenshots.");
  const coverId = text(data.coverId, 24, "cover ID");
  if ((coverId || ids.size) && !ids.has(coverId)) throw new TourError("Select a cover from the uploaded screenshots.");
  if (publishing && (!selected.length || selected.some(item => !screenshots.some(shot => shot.platform === item)))) {
    throw new TourError("Select a platform and upload at least one screenshot for each supported platform.");
  }
  const steps = list(data.steps, "walkthrough steps").map((value, index) => {
    const step = record(value);
    return {
      title: text(step.title, 120, `a title for step ${index + 1}`, publishing),
      description: text(step.description, 1500, `a description for step ${index + 1}`, publishing)
    };
  });
  const features = list(data.features, "key features").map(item => text(item, 350, "Feature")).filter(Boolean);
  const useCases = list(data.useCases, "use cases").map(item => text(item, 500, "Use case")).filter(Boolean);
  if (publishing && (!steps.length || !features.length || !useCases.length)) {
    throw new TourError("Add at least one walkthrough step, key feature and use case before publishing.");
  }
  return {
    revision: text(data.revision, 24, "revision"), status: data.status,
    shortDescription: text(data.shortDescription, 240, "Short description"),
    description: text(data.description, 4000, "Product description"),
    isGame: data.isGame === true, platforms: selected, screenshots, coverId, steps, features, useCases,
    seoTitle: text(data.seoTitle, 120, "SEO title"), seoDescription: text(data.seoDescription, 320, "SEO description")
  };
}
