import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useLogout } from "@/hooks/useGraphQL";
import { ADMIN_BRAND, resolveMediaUrl } from "@/lib/brand";
import { getRoleName } from "@/redux/slices/authSlice";
import { useAuth } from "@/redux/useAuth";
import { ChevronDown, ExternalLink, LogOut, User } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

function getInitials(name?: string | null, email?: string | null) {
  const value = name?.trim() || email?.trim();
  if (!value) return "U";
  const parts = value.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return value.slice(0, 2).toUpperCase();
}

const UserProfileDropdown = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const { logout, loading } = useLogout();
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  if (!isAuthenticated || !user) {
    return null;
  }

  const displayName =
    user.display_name || user.member?.full_name || user.email || "User";
  const roleLabel = getRoleName(user) || "User";
  const avatarUrl = resolveMediaUrl(user.avatar_url);
  const initials = getInitials(displayName, user.email);

  const handleLogout = async () => {
    try {
      await logout();
      setLogoutOpen(false);
      setIsOpen(false);
      navigate("/auth/login");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <>
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="ghost"
            className="h-11 gap-2 rounded-full px-1.5 hover:bg-muted md:rounded-xl md:px-2"
            aria-label="Open account menu"
          >
            <Avatar className="h-8 w-8 ring-2 ring-primary/15">
              {avatarUrl ? (
                <AvatarImage src={avatarUrl} alt={displayName} />
              ) : null}
              <AvatarFallback className="bg-[var(--brand-navy)] text-xs font-semibold text-white">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="hidden min-w-0 text-left md:block">
              <div className="max-w-[9.5rem] truncate text-sm font-medium text-foreground">
                {displayName}
              </div>
              <div className="text-xs capitalize text-muted-foreground">
                {roleLabel}
              </div>
            </div>
            <ChevronDown className="hidden h-4 w-4 text-muted-foreground md:block" />
          </Button>
        </PopoverTrigger>

        <PopoverContent
          className="w-72 overflow-hidden p-0"
          align="end"
          side="bottom"
          sideOffset={10}
        >
          <div className="bg-[linear-gradient(135deg,var(--brand-navy),#1a3a5c)] px-4 py-4 text-white">
            <div className="flex items-center gap-3">
              <Avatar className="h-11 w-11 ring-2 ring-white/20">
                {avatarUrl ? (
                  <AvatarImage src={avatarUrl} alt={displayName} />
                ) : null}
                <AvatarFallback className="bg-white/15 font-semibold text-white">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold">{displayName}</div>
                <div className="truncate text-xs text-white/70">
                  {user.email || user.phone}
                </div>
                <div className="mt-1 text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-[var(--spark-gold)]">
                  {roleLabel}
                </div>
              </div>
            </div>
          </div>

          <div className="p-2">
            <Button
              variant="ghost"
              className="h-11 w-full justify-start px-3 font-medium"
              onClick={() => {
                setIsOpen(false);
                navigate("/admin/profile");
              }}
            >
              <User className="mr-3 h-4 w-4" />
              View profile
            </Button>
            <Button
              variant="ghost"
              className="h-11 w-full justify-start px-3 font-medium"
              asChild
            >
              <a
                href={ADMIN_BRAND.publicSiteUrl}
                target="_blank"
                rel="noreferrer"
                onClick={() => setIsOpen(false)}
              >
                <ExternalLink className="mr-3 h-4 w-4" />
                Open public site
              </a>
            </Button>
          </div>

          <div className="border-t border-border p-2">
            <Button
              variant="ghost"
              className="h-11 w-full justify-start px-3 font-medium text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={() => {
                setIsOpen(false);
                setLogoutOpen(true);
              }}
            >
              <LogOut className="mr-3 h-4 w-4" />
              Sign out
            </Button>
          </div>
        </PopoverContent>
      </Popover>

      <ConfirmDialog
        open={logoutOpen}
        title="Sign out of Melhik Admin?"
        description="You will need to sign in again to manage articles, comments, and publishing."
        confirmLabel="Sign out"
        cancelLabel="Stay signed in"
        destructive
        loading={loading}
        onOpenChange={setLogoutOpen}
        onConfirm={() => {
          void handleLogout();
        }}
      />
    </>
  );
};

export default UserProfileDropdown;
