import "server-only";
import { GridFSBucket, ObjectId } from "mongodb";
import { NextResponse, type NextRequest } from "next/server";
import { isAuthorizedAdmin } from "@server/middleware/admin-auth";
import { LEADERSHIP_SLUG, normalizeLeadershipProfile, readLeadershipProfileForAdmin, type LeadershipProfile } from "@server/services/leadership";
import { DatabaseConnectionError, getMongoDb } from "@server/config/database";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const cleanText = (value: unknown, maxLength: number) => typeof value === "string" ? value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, maxLength) : "";
const cleanList = (value: unknown) => Array.isArray(value) ? value.map((item) => cleanText(item, 160)).filter(Boolean).slice(0, 30) : [];
const validImageId = (value: string) => !value || ObjectId.isValid(value);

function socialUrl(value: unknown, label: string) {
  const url = cleanText(value, 500);
  if (!url) return "";
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" || !parsed.hostname.includes(".")) throw new Error();
    return parsed.toString();
  } catch {
    throw new Error(`${label} must be a valid HTTPS URL.`);
  }
}

export async function GET(request: NextRequest) {
  if (!isAuthorizedAdmin(request)) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  try {
    return NextResponse.json({ profile: await readLeadershipProfileForAdmin() }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof DatabaseConnectionError ? error.message : "Unable to load leadership profile." }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  if (!isAuthorizedAdmin(request)) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  try {
    const form = await request.formData();
    const file = form.get("image");
    const kind = form.get("kind");
    if (!(file instanceof File) || !["portrait", "cover", "signature"].includes(String(kind))) return NextResponse.json({ error: "Select an image and image type." }, { status: 400 });
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return NextResponse.json({ error: "Use a JPG, PNG, or WebP image." }, { status: 400 });
    if (file.size < 16 || file.size > 8 * 1024 * 1024) return NextResponse.json({ error: "Images must be between 16 bytes and 8 MB." }, { status: 400 });
    const buffer = Buffer.from(await file.arrayBuffer());
    const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    const isPng = buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    const isWebp = buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP";
    if ((file.type === "image/jpeg" && !isJpeg) || (file.type === "image/png" && !isPng) || (file.type === "image/webp" && !isWebp)) return NextResponse.json({ error: "The selected file is not a valid image of that type." }, { status: 400 });
    const db = await getMongoDb();
    const bucket = new GridFSBucket(db, { bucketName: "leadership_images" });
    const upload = bucket.openUploadStream(file.name.slice(0, 180) || `leadership-${kind}`, { metadata: { contentType: file.type, kind } });
    await new Promise<void>((resolve, reject) => { upload.once("finish", resolve); upload.once("error", reject); upload.end(buffer); });
    return NextResponse.json({ imageId: upload.id.toString() }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof DatabaseConnectionError ? error.message : error instanceof Error ? error.message : "Unable to upload image." }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  if (!isAuthorizedAdmin(request)) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  try {
    const body = await request.json() as Record<string, unknown>;
    const prior = await readLeadershipProfileForAdmin();
    const name = cleanText(body.name, 160);
    const designation = cleanText(body.designation, 160);
    const biography = cleanText(body.biography, 6000);
    const message = cleanText(body.message, 4000);
    const philosophy = cleanText(body.philosophy, 2000);
    const vision = cleanText(body.vision, 2000);
    const seoTitle = cleanText(body.seoTitle, 180);
    const seoDescription = cleanText(body.seoDescription, 320);
    const status = body.status === "draft" ? "draft" : body.status === "published" ? "published" : "";
    const messageStatus = body.messageStatus === "draft" ? "draft" : body.messageStatus === "published" ? "published" : "";
    const profileImageId = cleanText(body.profileImageId, 64);
    const coverImageId = cleanText(body.coverImageId, 64);
    const signatureImageId = cleanText(body.signatureImageId, 64);
    if (!name || !designation || !biography || !philosophy || !vision || !seoTitle || !seoDescription || !status || !messageStatus) throw new Error("Complete all required fields and choose a valid publication status.");
    if (messageStatus === "published" && !message) throw new Error("Add a CEO message before publishing it.");
    if (![profileImageId, coverImageId, signatureImageId].every(validImageId)) throw new Error("An uploaded image reference is invalid.");
    const links = typeof body.socialLinks === "object" && body.socialLinks !== null ? body.socialLinks as Record<string, unknown> : {};
    const verified = typeof body.verifiedSocials === "object" && body.verifiedSocials !== null ? body.verifiedSocials as Record<string, unknown> : {};
    const linkedin = socialUrl(links.linkedin, "LinkedIn URL");
    const github = socialUrl(links.github, "GitHub URL");
    const profile: LeadershipProfile = {
      slug: LEADERSHIP_SLUG,
      name,
      designation,
      profileImageId,
      coverImageId,
      biography,
      message,
      messageStatus,
      signatureImageId,
      philosophy,
      vision,
      responsibilities: cleanList(body.responsibilities),
      technologyExpertise: cleanList(body.technologyExpertise),
      socialLinks: { linkedin, github },
      verifiedSocials: { linkedin: Boolean(linkedin && verified.linkedin === true), github: Boolean(github && verified.github === true) },
      seoTitle,
      seoDescription,
      isVisible: body.isVisible === true,
      status,
      updatedAt: new Date().toISOString()
    };
    const db = await getMongoDb();
    await db.collection("leadership_profiles").updateOne({ slug: LEADERSHIP_SLUG }, { $set: { ...profile, updatedAt: new Date() } }, { upsert: true });
    const previousIds = [prior.profileImageId, prior.coverImageId, prior.signatureImageId].filter(Boolean);
    const currentIds = new Set([profileImageId, coverImageId, signatureImageId].filter(Boolean));
    const bucket = new GridFSBucket(db, { bucketName: "leadership_images" });
    await Promise.all(previousIds.filter((id) => !currentIds.has(id) && ObjectId.isValid(id)).map((id) => bucket.delete(new ObjectId(id)).catch(() => undefined)));

    return NextResponse.json({ profile: normalizeLeadershipProfile({ ...profile, updatedAt: new Date() }) });
  } catch (error) {
    return NextResponse.json({ error: error instanceof DatabaseConnectionError ? error.message : error instanceof Error ? error.message : "Unable to save leadership profile." }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest) {
  if (!isAuthorizedAdmin(request)) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const imageId = new URL(request.url).searchParams.get("imageId") || "";
  if (!ObjectId.isValid(imageId)) return NextResponse.json({ error: "Invalid image reference." }, { status: 400 });
  try {
    const db = await getMongoDb();
    const referenced = await db.collection("leadership_profiles").findOne({ $or: [{ profileImageId: imageId }, { coverImageId: imageId }, { signatureImageId: imageId }] });
    if (referenced) return NextResponse.json({ error: "This image is in use. Save the profile without it first." }, { status: 409 });
    await new GridFSBucket(db, { bucketName: "leadership_images" }).delete(new ObjectId(imageId));
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof DatabaseConnectionError ? error.message : "Unable to remove image." }, { status: 500 });
  }
}
