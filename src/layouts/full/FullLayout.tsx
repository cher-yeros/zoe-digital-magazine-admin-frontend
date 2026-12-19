import { createContext, useContext, useState } from "react";
import { Outlet } from "react-router";
import Sidebar from "./sidebar/Sidebar";
import Header from "./header/Header";
import { cn } from "@/lib/utils";

type ShellContextValue = {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
};

const ShellContext = createContext<ShellContextValue | null>(null);

export function useShell() {
  const ctx = useContext(ShellContext);
  if (!ctx) {
    throw new Error("useShell must be used within FullLayout");
  }
  return ctx;
}

const FullLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <ShellContext.Provider
      value={{
        sidebarOpen,
        setSidebarOpen,
        toggleSidebar: () => setSidebarOpen((v) => !v),
      }}
    >
      <div className="relative h-svh overflow-hidden bg-background">
        <Sidebar />

        <div
          className={cn(
            "fixed inset-0 z-40 bg-black/45 transition-opacity lg:hidden",
            sidebarOpen
              ? "pointer-events-auto opacity-100"
              : "pointer-events-none opacity-0",
          )}
          onClick={() => setSidebarOpen(false)}
          aria-hidden={!sidebarOpen}
        />

        <div className="flex h-full flex-col lg:pl-[var(--sidebar-width)]">
          <Header />
          <main className="min-h-0 flex-1 overflow-y-auto px-4 pb-10 pt-3 md:px-6 lg:px-8">
            <Outlet />
          </main>
        </div>
      </div>
    </ShellContext.Provider>
  );
};

export default FullLayout;
