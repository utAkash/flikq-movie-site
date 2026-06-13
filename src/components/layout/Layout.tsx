import { useState, type ReactNode } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { SearchOverlay } from "@/components/layout/SearchOverlay";

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [openSearch, setOpenSearch] = useState(false);

  return (
    <div className="min-h-screen bg-gradient-to-b from-black via-zinc-950 to-black text-zinc-50">
      <div className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(circle_at_top,_rgba(250,204,21,0.16),_transparent_55%),radial-gradient(circle_at_bottom,_rgba(24,24,27,0.95),_black_75%)]" />
      <div className="relative z-10 flex min-h-screen flex-col">
        <Navbar onOpenSearch={() => setOpenSearch(true)} />
        <main className="flex-1 pb-10 pt-4 sm:pt-6 lg:pt-8">{children}</main>
        <footer className="border-t border-zinc-800/80 bg-black/80 py-4 text-[11px] text-zinc-500">
          <div className="flikq-container flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p>
              <span className="font-semibold text-zinc-300">Flikq</span> · Find Your Next Obsession.
            </p>
            <p className="text-[10px] text-zinc-500">
              Powered by TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.
            </p>
          </div>
        </footer>
      </div>
      <SearchOverlay open={openSearch} onClose={() => setOpenSearch(false)} />
    </div>
  );
}
