export default function ProductTourLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-[75vh] bg-[#050816] bg-[radial-gradient(ellipse_at_0%_9rem,rgba(128,26,216,.22),transparent_29rem),radial-gradient(ellipse_at_100%_10rem,rgba(0,102,255,.17),transparent_33rem),linear-gradient(180deg,#050816,#030610)] text-white">
      <div className="container pb-16">{children}</div>
    </div>
  );
}
