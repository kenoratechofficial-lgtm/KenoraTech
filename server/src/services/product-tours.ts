import "server-only";
import type { PortfolioTourFields } from "@server/models/product-tour";
export type { PortfolioTourFields } from "@server/models/product-tour";
import { cache } from "react";
import { MongoServerError, ObjectId, type Filter } from "mongodb";
import { getMongoDb } from "@server/config/database";
import { removeTourImages, verifyTourImages } from "@server/media/product-tour-media";
import { TourError, validateTour } from "@server/validators/product-tour-validation";
import type { Tour, TourProject } from "@shared/product-tour";

// Portfolio projects predating the status field are public, as in normalizeProject.
export const publishedTour = { status: { $ne: "draft" }, "tour.status": "published" } as const;
const order = { sortOrder: 1, createdAt: -1 } as const;

export function projectObjectId(value: string) {
  if (!ObjectId.isValid(value)) throw new TourError("Invalid portfolio project ID.");
  return new ObjectId(value);
}

export async function listTourProjects(): Promise<TourProject[]> {
  const db = await getMongoDb();
  const projects = await db.collection<PortfolioTourFields>("portfolioProjects").find({}, {
    projection: { title: 1, category: 1, description: 1, status: 1, tour: 1 }
  }).sort(order).toArray();
  return projects.map(({ _id, title, category, description, status, tour }) => ({
    id: _id.toHexString(), title, category, description, status: status === "draft" ? "draft" : "published", tour
  }));
}

export async function publishedTourSlugs(): Promise<string[]> {
  const db = await getMongoDb();
  const slugs = await db.collection<PortfolioTourFields>("portfolioProjects").find(publishedTour, { projection: { "tour.slug": 1 } })
    .map(doc => doc.tour?.slug).toArray();
  return slugs.filter(slug => slug !== undefined);
}

// React cache shares one read between metadata and the page for this request only.
export const getPublishedTour = cache(async (slug: string) => {
  if (!/^[a-z0-9-]{1,110}$/.test(slug)) return null;
  const db = await getMongoDb();
  const project = await db.collection<PortfolioTourFields>("portfolioProjects").findOne({ ...publishedTour, "tour.slug": slug }, {
    projection: { title: 1, description: 1, creatorNames: 1, creatorName: 1, tour: 1 }
  });
  if (!project?.tour) return null;
  const tour = project.tour;
  const creatorNames = Array.isArray(project.creatorNames) ? project.creatorNames.filter((name): name is string => typeof name === "string")
    : typeof project.creatorName === "string" ? [project.creatorName] : [];
  const developers = creatorNames.length ? await db.collection("admin_team").find(
    { title: { $in: creatorNames }, isActive: { $ne: false } },
    { projection: { title: 1, designation: 1, linkedinUrl: 1, githubUrl: 1 } }
  ).toArray() : [];
  return {
    title: project.title,
    developers: creatorNames.map(name => {
      const member = developers.find(item => item.title === name);
      return { name, designation: typeof member?.designation === "string" ? member.designation : "", linkedinUrl: member?.linkedinUrl, githubUrl: member?.githubUrl };
    }),
    tour: { ...tour, description: tour.description || project.description }
  };
});

const conflict = () => new TourError("The tour has changed. Reload before editing it again.", 409);

export async function saveTour(id: string, input: unknown) {
  const _id = projectObjectId(id);
  const data = validateTour(input);
  const db = await getMongoDb();
  const projects = db.collection<PortfolioTourFields>("portfolioProjects");
  const project = await projects.findOne({ _id }, { projection: { title: 1, status: 1, tour: 1 } });
  if (!project) throw new TourError("Portfolio project not found.", 404);
  const previous: Tour | undefined = project.tour;
  if ((previous?.revision ?? "") !== data.revision) throw conflict();
  if (project.status === "draft" && data.status === "published") {
    throw new TourError("Publish the portfolio project first.");
  }
  const ids = data.screenshots.map(shot => shot.imageId);
  await verifyTourImages(db, _id, ids);

  const baseSlug = project.title.normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 80).replace(/^-|-$/g, "") || "product";
  const slug = previous?.slug || (baseSlug === "media" ? `media-${id}` : baseSlug);
  const tour: Tour = { ...data, slug, revision: new ObjectId().toHexString() };
  const newIds = ids.filter(imageId => !previous?.screenshots.some(shot => shot.imageId === imageId));
  const filter: Filter<PortfolioTourFields> = {
    _id, ...(previous ? { "tour.revision": previous.revision } : { tour: { $exists: false } }),
    ...(tour.status === "published" ? { status: { $ne: "draft" } } : {}),
    ...(newIds.length ? { "tourUploads.imageId": { $all: newIds } } : {})
  };
  const write = () => projects.updateOne(filter, {
    $set: { tour, updatedAt: new Date() },
    ...(newIds.length ? { $pull: { tourUploads: { imageId: { $in: newIds } } } } : {})
  });
  if (!previous) await projects.createIndex({ "tour.slug": 1 }, { unique: true, sparse: true });
  let result;
  try {
    result = await write();
  } catch (error) {
    if (previous || !(error instanceof MongoServerError) || error.code !== 11000) throw error;
    tour.slug = `${slug}-${id}`;
    result = await write();
  }
  if (!result.matchedCount) throw conflict();
  const removed = previous?.screenshots.map(shot => shot.imageId).filter(imageId => !ids.includes(imageId));
  if (removed?.length) {
    await removeTourImages(db, _id, { "metadata.imageId": { $in: removed } }).catch(error => console.error("Tour image cleanup failed", error));
  }
  return tour;
}

export async function deleteTour(id: string, revision: string) {
  const _id = projectObjectId(id);
  const db = await getMongoDb();
  const old = await db.collection<PortfolioTourFields>("portfolioProjects").findOneAndUpdate(
    { _id, "tour.revision": revision }, { $unset: { tour: "", tourUploads: "" }, $set: { updatedAt: new Date() } },
    { projection: { "tour.screenshots.imageId": 1, "tourUploads.imageId": 1 }, returnDocument: "before" }
  );
  if (!old?.tour) throw conflict();
  const images = [...old.tour.screenshots, ...(old.tourUploads ?? [])];
  await removeTourImages(db, _id, { "metadata.imageId": { $in: images.map(image => image.imageId) } })
    .catch(error => console.error("Tour image cleanup failed", error));
}
