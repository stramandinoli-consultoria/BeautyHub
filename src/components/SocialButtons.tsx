import { enabledProviders } from "@/lib/social";

export async function SocialButtons({ next = "" }: { next?: string }) {
  const list = await enabledProviders();
  if (!list.length) return null;
  const q = next ? `?next=${encodeURIComponent(next)}` : "";
  return (
    <div className="mb-4 space-y-2">
      {list.includes("facebook") && <a href={`/api/auth/facebook${q}`} className="btn w-full !bg-[#1877f2]">Entrar com Facebook</a>}
      {list.includes("google") && <a href={`/api/auth/google${q}`} className="btn-gray w-full border">Entrar com Google</a>}
      <p className="text-center text-xs text-gray-400">ou</p>
    </div>
  );
}
