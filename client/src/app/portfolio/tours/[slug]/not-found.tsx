import Link from "next/link";

export default function TourNotFound() {
  return (
    <div className="py-32 text-center">
      <h1 className="text-3xl font-black">Product tour not found</h1>
      <p className="mt-3 text-white/70">This tour is unavailable or the link has changed.</p>
      <Link href="/portfolio" className="mt-6 inline-block text-violet-300 hover:underline">Back to Portfolio</Link>
    </div>
  );
}
