export function slugify(value: string) {
  const trimmed = value.trim().toLowerCase();
  if (!trimmed) return "";

  const ascii = trimmed
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  if (ascii) return ascii;

  const unicode = trimmed
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/(^-|-$)/g, "");

  return unicode || `item-${Date.now().toString(36)}`;
}

export function parseJsonValue(value: unknown): unknown {
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

export function parseMetadata(value: unknown): Record<string, unknown> {
  const parsed = parseJsonValue(value);
  if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
    return parsed as Record<string, unknown>;
  }
  return {};
}

export function parseStringList(value: unknown): string[] {
  const parsed = parseJsonValue(value);
  if (Array.isArray(parsed)) {
    return parsed.flatMap((item) => {
      if (typeof item === "string") {
        const nested = parseJsonValue(item);
        if (Array.isArray(nested)) return nested.map(String);
        return [item];
      }
      return [String(item)];
    });
  }
  if (typeof parsed === "string" && parsed) return [parsed];
  return [];
}
