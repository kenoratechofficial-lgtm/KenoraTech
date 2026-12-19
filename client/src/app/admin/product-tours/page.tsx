import type { Metadata } from "next";
import { ProductToursManager } from "@/components/admin/product-tours/ProductToursManager";

export const metadata: Metadata = { title: "Product Tours" };

export default function AdminProductTours() {
  return <ProductToursManager />;
}
