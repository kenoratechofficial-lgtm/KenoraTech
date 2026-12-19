export const panel = "rounded-[24px] border border-white/10 bg-[#0d1323]/85 p-4 sm:p-6";
export const field = "grid min-w-0 gap-2 text-sm font-semibold text-white/85";
export const input = "w-full min-w-0 rounded-xl border border-white/15 bg-[#050816] px-3 py-2.5 text-base font-normal text-white outline-none placeholder:text-white/50 focus:border-[#8ec5ff] focus:ring-2 focus:ring-sky-400/20 sm:text-sm";
export const button = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/15 px-4 text-sm font-semibold text-white transition hover:border-violet-400/60 hover:bg-white/5 disabled:opacity-50";
export const primary = `${button} border-transparent bg-gradient-to-r from-[#7844d7] to-[#2c61c8] shadow-[0_0_20px_#3b82f630]`;

export async function tourRequest<T>(path = "", options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Authorization", `Bearer ${localStorage.getItem("kenora-admin-token") || ""}`);
  const response = await fetch(`/api/admin/product-tours${path}`, { ...options, headers, cache: "no-store" });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401) throw new Error("Your admin session has expired. Sign in again.");
    throw new Error(body?.error || "The product tour request failed.");
  }
  return body as T;
}

export function moveItem<T>(items: T[], from: number, to: number) {
  if (from < 0 || to < 0 || to >= items.length || from >= items.length || from === to) return items;
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}
