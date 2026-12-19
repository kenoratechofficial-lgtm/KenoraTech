import type { Metadata } from "next";
import { LeadershipManager } from "@/components/admin/LeadershipManager";

export const metadata: Metadata = { title: "Leadership Management", robots: { index: false, follow: false } };

export default function LeadershipAdminPage() {
  return <LeadershipManager />;
}
