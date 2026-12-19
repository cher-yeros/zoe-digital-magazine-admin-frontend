import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { cn } from "@/lib/utils";
import { ADMIN_BRAND } from "@/lib/brand";
import { useLogout } from "@/hooks/useGraphQL";
import { useAuth } from "@/redux/useAuth";
import {
  BookOpen,
  FileCheck,
  FileText,
  FolderOpen,
  Inbox,
  LayoutDashboard,
  LogOut,
  Mail,
  MessageSquare,
  Users,
} from "lucide-react";
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useShell } from "../FullLayout";

type NavItem = {
  name: string;
  href: string;
  icon: typeof LayoutDashboard;
};

type NavGroup = {
  label: string;
  items: NavItem[];
};

const administratorNavigation: NavGroup[] = [
  {
    label: "Editorial",
    items: [
      { name: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
      { name: "Articles", href: "/admin/articles", icon: FileText },
      { name: "Submissions", href: "/admin/submissions", icon: Inbox },
      { name: "Sections", href: "/admin/categories", icon: FolderOpen },
      { name: "Issues", href: "/admin/issues", icon: BookOpen },
    ],
  },
  {
    label: "Community",
    items: [
      { name: "Comments", href: "/admin/comments", icon: MessageSquare },
      { name: "Subscriptions", href: "/admin/subscriptions", icon: Mail },
    ],
  },
  {
    label: "Admin",
    items: [
      { name: "Users", href: "/admin/users", icon: Users },
      { name: "Audit Logs", href: "/admin/audit-logs", icon: FileCheck },
    ],
  },
];

const editorNavigation: NavGroup[] = [
  {
    label: "Editorial",
    items: [
      { name: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
      { name: "Articles", href: "/admin/articles", icon: FileText },
      { name: "Submissions", href: "/admin/submissions", icon: Inbox },
      { name: "Sections", href: "/admin/categories", icon: FolderOpen },
      { name: "Issues", href: "/admin/issues", icon: BookOpen },
    ],
  },
  {
    label: "Community",
    items: [{ name: "Comments", href: "/admin/comments", icon: MessageSquare }],
  },
];

const reviewerNavigation: NavGroup[] = [
  {
    label: "Review",
    items: [
      { name: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
      { name: "Submissions", href: "/admin/submissions", icon: Inbox },
      {
        name: "My Reviews",
        href: "/admin/articles?filter=reviewed",
        icon: FileCheck,
      },
    ],
  },
];

const contributorNavigation: NavGroup[] = [
  {
    label: "Writing",
    items: [
      { name: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
      { name: "My Articles", href: "/admin/articles", icon: FileText },
      { name: "Sections", href: "/admin/categories", icon: FolderOpen },
    ],
  },
];

function UserAvatar({
  name,
  avatarUrl,
}: {
  name?: string;
  avatarUrl?: string | null;
}) {
  const initials = (name ?? ADMIN_BRAND.mark)
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name || "User"}
        className="h-9 w-9 shrink-0 rounded-full object-cover"
      />
    );
  }

  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--spark-gold)] text-xs font-semibold text-[var(--brand-navy)]">
      {initials}
    </span>
  );
}

const Sidebar = () => {
  const { sidebarOpen, setSidebarOpen } = useShell();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { logout, loading: loggingOut } = useLogout();
  const [logoutOpen, setLogoutOpen] = useState(false);

  const roleName = (
    typeof user?.role === "string"
      ? user.role
      : ((user?.role as { name?: string })?.name ?? "")
  ).toLowerCase();

  const navigation =
    roleName === "administrator"
      ? administratorNavigation
      : roleName === "editor"
        ? editorNavigation
        : roleName === "reviewer"
          ? reviewerNavigation
          : contributorNavigation;

  const displayName = user?.display_name || user?.email || "Admin";
  const roleLabel =
    typeof user?.role === "string"
      ? user.role
      : ((user?.role as { name?: string })?.name ?? "User");

  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-50 flex w-[var(--sidebar-width)] flex-col text-sidebar-foreground transition-transform duration-300 ease-in-out lg:translate-x-0",
        sidebarOpen ? "translate-x-0" : "-translate-x-full",
      )}
    >
      <div className="absolute inset-0 bg-[var(--spark-sidebar-bg)]" />
      <div
        className="sidebar-map-bg absolute inset-0 opacity-[0.08]"
        aria-hidden
      />
      <div className="absolute inset-0 bg-[var(--spark-sidebar-bg)]/80" />

      <div className="relative z-10 flex h-full flex-col">
        <div className="flex h-[var(--header-height)] items-center gap-3 border-b border-sidebar-border px-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--spark-gold)] font-heading text-lg font-bold text-[var(--brand-navy)] shadow-brand">
            {ADMIN_BRAND.mark}
          </div>
          <div className="min-w-0">
            <div className="font-heading text-lg font-semibold tracking-tight text-white">
              {ADMIN_BRAND.name}
            </div>
            <div className="truncate text-[0.65rem] font-medium uppercase tracking-[0.14em] text-white/55">
              {ADMIN_BRAND.subtitle}
            </div>
          </div>
        </div>

        <nav className="sidebar-scroll flex-1 space-y-5 overflow-y-auto px-3 py-5">
          {navigation.map((group) => (
            <div key={group.label}>
              <p className="mb-2 px-3 text-[0.65rem] font-semibold uppercase tracking-[0.12em] text-white/45">
                {group.label}
              </p>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const path = item.href.split("?")[0];
                  const isActive =
                    location.pathname === path ||
                    (path !== "/admin/dashboard" &&
                      location.pathname.startsWith(path));
                  return (
                    <Link
                      key={item.name}
                      to={item.href}
                      onClick={() => setSidebarOpen(false)}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all",
                        isActive
                          ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                          : "text-white/75 hover:bg-sidebar-accent hover:text-white",
                      )}
                    >
                      <item.icon className="h-5 w-5 shrink-0" />
                      <span>{item.name}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-sidebar-border p-4">
          <Link
            to="/admin/profile"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center gap-3 rounded-2xl bg-white/5 px-3 py-2.5 transition hover:bg-white/10"
          >
            <UserAvatar name={displayName} avatarUrl={user?.avatar_url} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-white">
                {displayName}
              </div>
              <div className="truncate text-xs capitalize text-white/55">
                View profile · {roleLabel}
              </div>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setLogoutOpen(true)}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-3 py-2.5 text-sm font-medium text-white/80 transition hover:border-white/20 hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
          <a
            href={ADMIN_BRAND.publicSiteUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-2 block text-center text-[0.7rem] text-white/45 transition hover:text-white/80"
          >
            View public magazine
          </a>
        </div>
      </div>
      <ConfirmDialog
        open={logoutOpen}
        title="Sign out of Melhik Admin?"
        description="You will need to sign in again to manage articles, comments, and publishing."
        confirmLabel="Sign out"
        cancelLabel="Stay signed in"
        destructive
        loading={loggingOut}
        onOpenChange={setLogoutOpen}
        onConfirm={() => {
          void logout().then(() => {
            setLogoutOpen(false);
            setSidebarOpen(false);
            navigate("/auth/login");
          });
        }}
      />
    </aside>
  );
};

export default Sidebar;
