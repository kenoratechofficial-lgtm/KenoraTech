import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TourDetail } from "@/components/product-tour/TourDetail";
import { getPublishedTour } from "@server/services/product-tours";
import { productTourUrl, screenshotUrl } from "@shared/product-tour";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getPublishedTour((await params).slug);
  if (!product) return { title: "Product tour not found", robots: { index: false } };
  const { tour } = product;
  const title = tour.seoTitle || `${product.title} Product Tour`;
  const description = tour.seoDescription || tour.shortDescription || tour.description.slice(0, 200);
  const url = productTourUrl(tour.slug);
  const image = screenshotUrl(tour.coverId);
  const alt = tour.screenshots.find(shot => shot.imageId === tour.coverId)?.alt || product.title;
  return {
    title, description, alternates: { canonical: url },
    openGraph: { type: "website", siteName: "KenoraTech", url, title, description, images: [{ url: image, alt }] },
    twitter: { card: "summary_large_image", title, description, images: [image] }
  };
}

export default async function ProductTourDetail({ params }: Props) {
  const product = await getPublishedTour((await params).slug);
  if (!product) notFound();
  return <TourDetail title={product.title} tour={product.tour} creatorNames={product.creatorNames} />;
}
