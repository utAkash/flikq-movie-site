import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { cn } from "@/utils/cn";
import { useLanguage, LANGUAGE_OPTIONS } from "@/context/LanguageContext";

interface NavbarProps {
  onOpenSearch: () => void;
}

const navItems = [
  { label: "Home", to: "/" },
  { label: "Movies", to: "/movies" },
  { label: "Anime", to: "/anime" },
  { label: "Web Series", to: "/web-series" },
  { label: "Watchlist", to: "/watchlist" },
];

export function Navbar({ onOpenSearch }: NavbarProps) {
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const { preferredLanguage, setPreferredLanguage } = useLanguage();
  const currentLang = LANGUAGE_OPTIONS.find(l => l.code === preferredLanguage) || LANGUAGE_OPTIONS[0];

  const isActive = (path: string) => {
    if (path === "/") return location.pathname === "/";
    return location.pathname.startsWith(path);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-amber-500/10 bg-black/60 backdrop-blur-xl">
      <nav className="flikq-container flex items-center justify-between py-3 sm:py-4">
        <Link to="/" className="flex items-center gap-2" onClick={() => setOpen(false)}>
          <div className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-amber-500 via-amber-300 to-yellow-500 shadow-[0_0_32px_rgba(251,191,36,0.9)]">
            <div className="absolute inset-[2px] rounded-full bg-gradient-to-br from-black via-zinc-950 to-black" />
            <span className="relative text-[19px] font-semibold italic tracking-tight text-transparent bg-gradient-to-br from-amber-200 via-amber-100 to-yellow-200 bg-clip-text">
              F
            </span>
            <div className="pointer-events-none absolute inset-0 -rotate-[26deg] flex items-center justify-center">
              <div className="relative h-2 w-9 rounded-full bg-gradient-to-r from-amber-300/15 via-amber-200/35 to-yellow-300/25">
                <div className="absolute inset-y-0 flex w-full items-center justify-between px-1">
                  <span className="h-0.5 w-0.5 rounded-full bg-black/60" />
                  <span className="h-0.5 w-0.5 rounded-full bg-black/60" />
                  <span className="h-0.5 w-0.5 rounded-full bg-black/60" />
                  <span className="h-0.5 w-0.5 rounded-full bg-black/60" />
                </div>
              </div>
            </div>
          </div>
          <div className="flex flex-col leading-tight">
            <span className="text-base font-semibold tracking-tight text-amber-100 sm:text-lg">
              Flikq
            </span>
            <span className="hidden text-[11px] font-medium uppercase tracking-[0.24em] text-amber-300/90 sm:block">
              Find Your Next Obsession
            </span>
          </div>
        </Link>

        {/* Desktop nav */}
        <div className="hidden items-center gap-6 text-sm font-medium text-zinc-300 md:flex">
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "relative px-1 py-1 transition-colors",
                "hover:text-amber-300",
                isActive(item.to) &&
                  "text-amber-300 after:absolute after:inset-x-0 after:-bottom-1 after:h-[2px] after:rounded-full after:bg-gradient-to-r after:from-amber-400 after:via-yellow-300 after:to-amber-500"
              )}
            >
              {item.label}
            </Link>
          ))}

          {/* 🌐 Language Selector */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setLangOpen(!langOpen)}
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/5 px-3 py-1.5 text-xs font-semibold text-amber-200 shadow-[0_0_20px_rgba(251,191,36,0.35)] transition hover:border-amber-300 hover:bg-amber-400/15"
              title={`Current: ${currentLang.name}`}
            >
              <span className="text-base">{currentLang.flag}</span>
              <span className="hidden sm:inline">{currentLang.code.toUpperCase()}</span>
              <svg className={cn("h-3 w-3 transition-transform", langOpen && "rotate-180")} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>

            {/* Dropdown */}
            {langOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setLangOpen(false)} />
                <div className="absolute right-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-2xl border border-amber-400/30 bg-black/95 backdrop-blur-xl shadow-[0_0_30px_rgba(251,191,36,0.4)]">
                  <div className="border-b border-amber-400/20 px-3 py-2">
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-300">Language Preference</p>
                    <p className="text-[10px] text-zinc-500">Applies to streaming servers</p>
                  </div>
                  {LANGUAGE_OPTIONS.map((lang) => (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => {
                        setPreferredLanguage(lang.code);
                        setLangOpen(false);
                      }}
                      className={cn(
                        "flex w-full items-center gap-3 px-3 py-2 text-sm transition",
                        preferredLanguage === lang.code
                          ? "bg-amber-400/20 text-amber-100"
                          : "text-zinc-300 hover:bg-amber-400/10 hover:text-amber-100"
                      )}
                    >
                      <span className="text-xl">{lang.flag}</span>
                      <span className="flex-1 text-left">{lang.name}</span>
                      {preferredLanguage === lang.code && (
                        <span className="text-amber-400">✓</span>
                      )}
                    </button>
                  ))}
                  <div className="border-t border-amber-400/20 bg-black/50 px-3 py-2">
                    <p className="text-[9px] text-zinc-500 italic">
                      💡 Availability depends on streaming server
                    </p>
                  </div>
                </div>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenSearch}
            className="group inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/5 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-amber-200 shadow-[0_0_20px_rgba(251,191,36,0.35)] transition hover:border-amber-300 hover:bg-amber-400/15 hover:text-amber-50"
          >
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-black/70">
              <svg
                className="h-3 w-3 text-amber-200 transition-colors group-hover:text-amber-50"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="11" cy="11" r="5" />
                <line x1="16" y1="16" x2="21" y2="21" />
              </svg>
            </span>
            <span>Search</span>
          </button>
        </div>

        {/* Mobile actions */}
        <div className="flex items-center gap-2 md:hidden">
          {/* Mobile Language Button */}
          <button
            type="button"
            onClick={() => setLangOpen(!langOpen)}
            className="flex h-9 items-center gap-1 rounded-full border border-amber-400/40 bg-black/60 px-2 text-amber-200"
            title={currentLang.name}
          >
            <span className="text-base">{currentLang.flag}</span>
          </button>

          <button
            type="button"
            aria-label="Open search"
            onClick={onOpenSearch}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-amber-400/40 bg-black/60 text-amber-200 shadow-[0_0_18px_rgba(251,191,36,0.4)]"
          >
            <svg
              className="h-4 w-4 text-amber-200"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="5" />
              <line x1="16" y1="16" x2="21" y2="21" />
            </svg>
          </button>
          <button
            type="button"
            aria-label="Toggle navigation"
            onClick={() => setOpen((v) => !v)}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-zinc-700 bg-black/70 text-zinc-100"
          >
            <span className="sr-only">Toggle navigation</span>
            <div className="space-y-1.5">
              <span
                className={cn(
                  "block h-0.5 w-4 rounded-full bg-zinc-200 transition-transform",
                  open && "translate-y-1 rotate-45 bg-amber-300"
                )}
              />
              <span
                className={cn(
                  "block h-0.5 w-3 rounded-full bg-zinc-400 transition-opacity",
                  open && "opacity-0"
                )}
              />
              <span
                className={cn(
                  "block h-0.5 w-4 rounded-full bg-zinc-200 transition-transform",
                  open && "-translate-y-1 -rotate-45 bg-amber-300"
                )}
              />
            </div>
          </button>
        </div>
      </nav>

      {/* Mobile Language Dropdown */}
      {langOpen && (
        <div className="border-t border-amber-500/10 bg-gradient-to-b from-black/95 to-zinc-950/95 md:hidden">
          <div className="flikq-container py-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-300 mb-2">
              🌐 Language Preference
            </p>
            <div className="grid grid-cols-2 gap-2">
              {LANGUAGE_OPTIONS.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => {
                    setPreferredLanguage(lang.code);
                    setLangOpen(false);
                  }}
                  className={cn(
                    "flex items-center gap-2 rounded-xl border px-3 py-2 text-sm transition",
                    preferredLanguage === lang.code
                      ? "border-amber-400 bg-amber-400/20 text-amber-100"
                      : "border-zinc-700 bg-black/70 text-zinc-300 hover:border-amber-400/60"
                  )}
                >
                  <span className="text-lg">{lang.flag}</span>
                  <span className="flex-1 text-left text-xs">{lang.name}</span>
                  {preferredLanguage === lang.code && (
                    <span className="text-amber-400">✓</span>
                  )}
                </button>
              ))}
            </div>
            <p className="mt-2 text-[10px] text-zinc-500 italic text-center">
              💡 Availability depends on streaming server
            </p>
          </div>
        </div>
      )}

      {/* Mobile menu */}
      {open && (
        <div className="border-t border-amber-500/10 bg-gradient-to-b from-black/95 via-black/95 to-zinc-950/95 md:hidden">
          <div className="flikq-container flex flex-col gap-1 py-3 text-sm font-medium text-zinc-200">
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className={cn(
                  "flex items-center justify-between rounded-xl px-3 py-2",
                  "bg-zinc-900/60 backdrop-blur border border-zinc-800/80",
                  "active:bg-zinc-800/80",
                  isActive(item.to) && "border-amber-400/50 text-amber-200 shadow-[0_0_20px_rgba(251,191,36,0.35)]"
                )}
              >
                <span>{item.label}</span>
                {isActive(item.to) && (
                  <span className="h-1.5 w-1.5 rounded-full bg-gradient-to-br from-amber-400 to-yellow-500 shadow-[0_0_10px_rgba(251,191,36,0.8)]" />
                )}
              </Link>
            ))}
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onOpenSearch();
              }}
              className="mt-1 flex items-center justify-center gap-2 rounded-xl border border-amber-400/40 bg-amber-400/10 px-3 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-amber-100 shadow-[0_0_25px_rgba(251,191,36,0.45)]"
            >
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-black/70">
                <svg
                  className="h-3 w-3 text-amber-200"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="11" cy="11" r="5" />
                  <line x1="16" y1="16" x2="21" y2="21" />
                </svg>
              </span>
              <span>Search</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
