export const ADMIN_BRAND = {
  name: "መልሕቅ",
  mark: "መ",
  subtitle: "Admin",
  englishName: "Melhik",
  publicSiteUrl:
    import.meta.env.VITE_PUBLIC_SITE_URL ||
    (import.meta.env.PROD
      ? "https://gotera-youth-landing.vercel.app"
      : "http://localhost:3001"),
};

export function resolveMediaUrl(url?: string | null) {
  if (!url) return "";
  if (
    /^https?:\/\//i.test(url) ||
    url.startsWith("data:") ||
    url.startsWith("blob:")
  ) {
    return url;
  }
  if (url.startsWith("/")) {
    return `${ADMIN_BRAND.publicSiteUrl.replace(/\/$/, "")}${url}`;
  }
  return url;
}

export function toDatetimeLocalValue(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
