import "server-only";
import { once } from "node:events";
import { GridFSBucket, ObjectId, type Db, type Document } from "mongodb";
import { maxImageBytes, type ImageSize } from "@shared/product-tour";
import { TourError } from "@server/validators/product-tour-validation";
import type { PortfolioTourFields } from "@server/models/product-tour";

const bucketName = "product_tour_images";
const sizes = { full: 2560, card: 880, thumbnail: 256 } satisfies Record<ImageSize, number>;

export function tourBucket(db: Db) {
  return new GridFSBucket(db, { bucketName });
}

export function tourFiles(db: Db) {
  return db.collection(`${bucketName}.files`);
}

export async function removeTourImages(db: Db, projectId: ObjectId, filter: Document = {}) {
  const bucket = tourBucket(db);
  const files = tourFiles(db).find({ "metadata.projectId": projectId, ...filter }, { projection: { _id: 1 } });
  for await (const file of files) await bucket.delete(file._id);
}

export async function verifyTourImages(db: Db, projectId: ObjectId, ids: string[]) {
  if (!ids.length) return;
  const names = ids.flatMap(id => Object.keys(sizes).map(size => `${id}-${size}`));
  const count = await tourFiles(db).countDocuments({ filename: { $in: names }, "metadata.projectId": projectId });
  if (count !== names.length) throw new TourError("A screenshot is missing or belongs to another project. Upload it again.");
}

async function optimize(file: File) {
  if (!file.size || file.size > maxImageBytes) throw new TourError("Choose a non-empty image up to 4 MB.", 413);
  const bytes = Buffer.from(await file.arrayBuffer());
  const type = bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255])) ? "jpeg"
    : bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ? "png"
    : bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP" ? "webp" : "";
  if (!type || file.type !== `image/${type}`) throw new TourError("Upload a valid PNG, JPEG or WebP screenshot.");
  const { default: sharp } = await import("sharp");
  try {
    const image = sharp(bytes, { limitInputPixels: 25_000_000, failOn: "warning" });
    const metadata = await image.metadata();
    if (metadata.format !== type || (metadata.pages ?? 1) !== 1) throw new Error();
    const outputs = [];
    for (const [size, side] of Object.entries(sizes)) {
      const buffer = await image.clone().rotate().resize(side, side, { fit: "inside", withoutEnlargement: true })
        .webp({ quality: size === "full" ? 90 : 82, smartSubsample: true }).toBuffer();
      outputs.push({ size, buffer });
    }
    return outputs;
  } catch {
    throw new TourError("Choose a readable, still PNG, JPEG or WebP image up to 25 megapixels.");
  }
}

export async function storeTourImage(db: Db, projectId: ObjectId, file: File) {
  const projects = db.collection<PortfolioTourFields>("portfolioProjects");
  const project = await projects.findOne({ _id: projectId }, { projection: { _id: 1 } });
  if (!project) throw new TourError("Portfolio project not found.", 404);
  const outputs = await optimize(file);
  const bucket = tourBucket(db);
  const imageId = new ObjectId().toHexString();
  // Withdraw expired upload IDs before deleting their files so a concurrent save cannot claim them.
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const stale = await projects.findOneAndUpdate(
    { _id: projectId, "tourUploads.createdAt": { $lt: cutoff } },
    { $pull: { tourUploads: { createdAt: { $lt: cutoff } } } },
    { projection: { tourUploads: 1 }, returnDocument: "before" }
  );
  const uploads = stale?.tourUploads ?? [];
  const expired = uploads.filter(item => item.createdAt < cutoff).map(item => item.imageId);
  if (expired.length) {
    await removeTourImages(db, projectId, { "metadata.imageId": { $in: expired } })
      .catch(error => console.error("Expired tour image cleanup failed", error));
  }
  const fileIds: ObjectId[] = [];
  try {
    for (const { size, buffer } of outputs) {
      const stream = bucket.openUploadStream(`${imageId}-${size}`, { metadata: { projectId, imageId, contentType: "image/webp" } });
      fileIds.push(stream.id);
      const done = once(stream, "finish");
      stream.end(buffer);
      await done;
    }
    const result = await projects.updateOne(
      { _id: projectId }, { $push: { tourUploads: { imageId, createdAt: new Date() } } }
    );
    if (!result.matchedCount) throw new TourError("Portfolio project not found.", 404);
  } catch (error) {
    // GridFS also removes chunks when an incomplete upload has no file record.
    await Promise.allSettled(fileIds.map(id => bucket.delete(id)));
    throw error;
  }
  return imageId;
}
