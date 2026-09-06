/** Soft UI status / role badge classes — navy / gold palette */
export const statusBadgeClass: Record<string, string> = {
  draft: "bg-muted-foreground text-white",
  submitted: "bg-primary text-primary-foreground",
  in_review: "bg-amber-500 text-white",
  pending: "bg-amber-500 text-white",
  rejected: "bg-destructive text-white",
  approved: "bg-[var(--brand-navy)] text-white",
  scheduled: "bg-secondary text-secondary-foreground",
  published: "bg-[var(--brand-navy-light)] text-white",
  create: "bg-[var(--brand-navy)] text-white",
  update: "bg-primary text-primary-foreground",
  publish: "bg-secondary text-secondary-foreground",
  delete: "bg-destructive text-white",
  approve: "bg-[var(--brand-navy-light)] text-white",
  reject: "bg-amber-500 text-white",
};

export const roleBadgeClass: Record<string, string> = {
  administrator: "bg-destructive text-white",
  editor: "bg-secondary text-secondary-foreground",
  reviewer: "bg-primary text-primary-foreground",
  contributor: "bg-[var(--brand-navy-light)] text-white",
  reader: "bg-muted-foreground text-white",
};

export function badgeClassFor(
  map: Record<string, string>,
  key: string,
  fallback = "bg-muted-foreground text-white",
) {
  return map[key.toLowerCase()] || map[key] || fallback;
}
