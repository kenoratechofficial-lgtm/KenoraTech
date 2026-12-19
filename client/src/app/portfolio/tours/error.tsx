"use client";

export default function TourErrorPage() {
  return (
    <div role="alert" className="py-32 text-center">
      <h1 className="text-3xl font-black">Unable to load the product tour</h1>
      <button onClick={() => window.location.reload()} className="mt-6 rounded-xl border border-white/20 px-5 py-3 hover:bg-white/10">Try again</button>
    </div>
  );
}
