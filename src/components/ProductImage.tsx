/* eslint-disable @next/next/no-img-element */
const PALETTE = ["#f8d7e6", "#e8def8", "#d7f0f8", "#fde9d2", "#dff5e1", "#f5e6d7"];

export function ProductImage({ url, title, className = "" }: { url?: string | null; title: string; className?: string }) {
  if (url) return <img src={url} alt={title} className={`h-full w-full object-cover ${className}`} />;
  const bg = PALETTE[title.length % PALETTE.length];
  const initials = title.split(" ").slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  return (
    <div className={`flex h-full w-full items-center justify-center ${className}`} style={{ background: bg }} aria-label={title}>
      <span className="text-3xl font-bold text-brand/60">{initials}</span>
    </div>
  );
}
