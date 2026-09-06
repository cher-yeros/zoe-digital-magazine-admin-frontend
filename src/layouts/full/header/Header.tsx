import { Button } from "@/components/ui/button";
import ThemeToggle from "@/components/ui/theme-toggle";
import UserProfileDropdown from "@/components/UserProfileDropdown";
import { Bell, Menu, Search } from "lucide-react";
import { useShell } from "../FullLayout";

const Header = () => {
  const { toggleSidebar } = useShell();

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

          <div className="relative hidden max-w-md flex-1 md:block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search articles, issues, users..."
              className="h-10 w-full rounded-md border border-border bg-muted/40 pl-10 pr-4 text-sm text-foreground outline-none transition focus:border-primary focus:bg-card focus:ring-[3px] focus:ring-primary/20"
            />
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 md:gap-2">
          <Button
            variant="ghost"
            size="icon"
            className="relative"
            aria-label="Notifications"
          >
            <Bell className="h-5 w-5" />
            <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-destructive" />
          </Button>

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
