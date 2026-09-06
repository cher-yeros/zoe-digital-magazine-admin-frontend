import { cn } from "@/lib/utils";
import { useAuth } from "@/redux/useAuth";
import {
  BarChart3,
  BookOpen,
  FileCheck,
  FileText,
  FolderOpen,
  Image,
  Inbox,
  LayoutDashboard,
  Mail,
  MessageSquare,
  Users,
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useShell } from "../FullLayout";

const administratorNavigation = [
  { name: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
  { name: "Articles", href: "/admin/articles", icon: FileText },
  { name: "Submissions", href: "/admin/submissions", icon: Inbox },
  { name: "Categories", href: "/admin/categories", icon: FolderOpen },
  { name: "Comments", href: "/admin/comments", icon: MessageSquare },
  { name: "Users", href: "/admin/users", icon: Users },
  { name: "Subscriptions", href: "/admin/subscriptions", icon: Mail },
  { name: "Audit Logs", href: "/admin/audit-logs", icon: FileCheck },
  // { name: "Profile", href: "/admin/profile", icon: UserCircle },
];

const editorNavigation = [
  { name: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
  { name: "Articles", href: "/admin/articles", icon: FileText },
  { name: "Submissions", href: "/admin/submissions", icon: Inbox },
  { name: "Categories", href: "/admin/categories", icon: FolderOpen },
  { name: "Issues", href: "/admin/issues", icon: BookOpen },
  { name: "Comments", href: "/admin/comments", icon: MessageSquare },
  { name: "Media", href: "/admin/media", icon: Image },
  { name: "Analytics", href: "/admin/analytics", icon: BarChart3 },
  // { name: "Profile", href: "/admin/profile", icon: UserCircle },
];

const reviewerNavigation = [
  { name: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
  { name: "Submissions", href: "/admin/submissions", icon: Inbox },
  {
    name: "My Reviews",
    href: "/admin/articles?filter=reviewed",
    icon: FileCheck,
  },
  // { name: "Profile", href: "/admin/profile", icon: UserCircle },
];

const contributorNavigation = [
  { name: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
  { name: "My Articles", href: "/admin/articles", icon: FileText },
  // { name: "New Article", href: "/admin/articles/new", icon: FileText },
  { name: "Categories", href: "/admin/categories", icon: FolderOpen },
  // { name: "Profile", href: "/admin/profile", icon: UserCircle },
  // { name: "Media", href: "/admin/media", icon: Image },
];

function UserAvatar({
  name,
  avatarUrl,
}: {
  name?: string;
  avatarUrl?: string | null;
}) {
  const initials = (name ?? "ZM")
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
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-white">
      {initials}
    </span>
  );
}

const Sidebar = () => {
  const { sidebarOpen, setSidebarOpen } = useShell();
  const location = useLocation();
  const { user } = useAuth();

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
      {/* Dark brand panel + map */}
      <div className="absolute inset-0 bg-[var(--spark-sidebar-bg)]" />
      <div
        className="sidebar-map-bg absolute inset-0 opacity-[0.12]"
        aria-hidden
      />
      <div className="absolute inset-0 bg-[var(--spark-sidebar-bg)]/75" />

      <div className="relative z-10 flex h-full flex-col">
        {/* Logo */}
        <div className="flex h-[var(--header-height)] items-center gap-3 border-b border-sidebar-border px-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-gradient text-sm font-bold text-white shadow-brand">
            ZM
          </div>
          <div className="min-w-0">
            <div className="font-heading text-base font-semibold tracking-tight text-white">
              Zoe Magazine
            </div>
            <div className="truncate text-[0.65rem] font-medium uppercase tracking-[0.12em] text-white/55">
              Admin Portal
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
          <p className="mb-2 px-3 text-[0.65rem] font-semibold uppercase tracking-[0.12em] text-white/45">
            Navigation
          </p>
          {navigation.map((item) => {
            const isActive =
              location.pathname === item.href ||
              (item.href !== "/admin/dashboard" &&
                location.pathname.startsWith(item.href.split("?")[0]));
            return (
              <Link
                key={item.name}
                to={item.href}
                onClick={() => setSidebarOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-all",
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
        </nav>

        {/* User footer */}
        <div className="border-t border-sidebar-border p-4">
          <div className="flex items-center gap-3 rounded-2xl bg-white/5 px-3 py-2.5">
            <UserAvatar name={displayName} avatarUrl={user?.avatar_url} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-white">
                {displayName}
              </div>
              <div className="truncate text-xs capitalize text-white/55">
                {roleLabel}
              </div>
            </div>
          </div>
          <p className="mt-3 text-center text-[0.65rem] text-white/40">
            Zoe Digital Magazine
          </p>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
