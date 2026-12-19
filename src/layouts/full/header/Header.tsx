import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import ThemeToggle from "@/components/ui/theme-toggle";
import UserProfileDropdown from "@/components/UserProfileDropdown";
import { ADMIN_BRAND } from "@/lib/brand";
import { GET_SUBMISSIONS } from "@/graphql/magazine-operations";
import type { GetSubmissionsResult } from "@/types/magazine-graphql";
import type { Article } from "@/redux/slices/magazineSlice";
import { getRoleName, selectCurrentUser } from "@/redux/slices/authSlice";
import { useAppSelector } from "@/redux/hooks";
import { useQuery } from "@apollo/client/react";
import { Bell, ExternalLink, Menu, Search } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useShell } from "../FullLayout";

const Header = () => {
  const { toggleSidebar } = useShell();
  const navigate = useNavigate();
  const user = useAppSelector(selectCurrentUser);
  const roleName = getRoleName(user).toLowerCase();
  const canSeeSubmissions = ["administrator", "editor", "reviewer"].includes(
    roleName,
  );
  const [query, setQuery] = useState("");
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const { data } = useQuery<GetSubmissionsResult>(GET_SUBMISSIONS, {
    variables: { status: "submitted", pagination: { limit: 6 } },
    skip: !canSeeSubmissions,
    fetchPolicy: "cache-and-network",
  });

  const pending = useMemo(
    () => (data?.submissions?.data as Article[] | undefined) || [],
    [data],
  );

  const handleSearch = (event: FormEvent) => {
    event.preventDefault();
    const value = query.trim();
    navigate(value ? `/admin/articles?q=${encodeURIComponent(value)}` : "/admin/articles");
  };

  return (
    <header className="sticky top-0 z-30 px-3 pt-3 md:px-5 md:pt-4 lg:px-6">
      <div className="flex h-14 items-center justify-between gap-3 rounded-xl border border-border/80 bg-card/95 px-3 shadow-brand backdrop-blur-md md:h-16 md:px-5">
        <div className="flex min-w-0 flex-1 items-center gap-2 md:gap-4">
          <Button
            variant="ghost"
            size="icon"
            className="shrink-0 lg:hidden"
            onClick={toggleSidebar}
            aria-label="Toggle sidebar"
          >
            <Menu className="h-5 w-5" />
          </Button>

          <form
            onSubmit={handleSearch}
            className="relative hidden max-w-md flex-1 md:block"
          >
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search articles by title..."
              className="h-10 w-full rounded-md border border-border bg-muted/40 pl-10 pr-4 text-sm text-foreground outline-none transition focus:border-primary focus:bg-card focus:ring-[3px] focus:ring-primary/20"
              aria-label="Search articles"
            />
          </form>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 md:gap-2">
          <Button
            variant="ghost"
            size="sm"
            className="hidden sm:inline-flex"
            asChild
          >
            <a
              href={ADMIN_BRAND.publicSiteUrl}
              target="_blank"
              rel="noreferrer"
            >
              <ExternalLink className="h-4 w-4" />
              Public site
            </a>
          </Button>

          {canSeeSubmissions ? (
            <Popover open={notificationsOpen} onOpenChange={setNotificationsOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="relative"
                  aria-label="Pending submissions"
                >
                  <Bell className="h-5 w-5" />
                  {pending.length > 0 ? (
                    <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[0.65rem] font-semibold text-white">
                      {pending.length}
                    </span>
                  ) : null}
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-80 p-2">
                <p className="px-2 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  Pending submissions
                </p>
                {pending.length === 0 ? (
                  <p className="px-2 py-4 text-sm text-muted-foreground">
                    No submissions waiting for review.
                  </p>
                ) : (
                  <div className="space-y-1">
                    {pending.map((article) => (
                      <button
                        key={article.id}
                        type="button"
                        className="w-full rounded-md px-2 py-2 text-left transition hover:bg-muted"
                        onClick={() => {
                          setNotificationsOpen(false);
                          navigate(
                            `/admin/articles/${article.id}/review/${article.current_revision?.id || ""}`,
                          );
                        }}
                      >
                        <p className="line-clamp-1 text-sm font-medium">
                          {article.current_revision?.title || "Untitled"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {article.author?.display_name || "Contributor"}
                        </p>
                      </button>
                    ))}
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-1 w-full"
                      onClick={() => {
                        setNotificationsOpen(false);
                        navigate("/admin/submissions");
                      }}
                    >
                      Open submissions
                    </Button>
                  </div>
                )}
              </PopoverContent>
            </Popover>
          ) : null}

          <ThemeToggle variant="icon" />

          <div className="ml-1 border-l border-border pl-2 md:pl-3">
            <UserProfileDropdown />
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
