import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { cn } from "@/utils/cn";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import {
  fetchTrending,
  getDisplayTitle,
  getMediaTypeFromResult,
  getPosterUrl,
  getYear,
  mapGenres,
  searchMulti,
  type MediaType,
  type TmdbTitle,
} from "@/services/tmdb";
import { getContentLabel, isAnime, isCDrama, isKDrama } from "@/utils/contentTags";

const RECENT_SEARCH_KEY = "flikq_recent_searches_v1";

type SearchFilter = "all" | "movie" | "tv" | "anime" | "web" | "k-drama" | "c-drama";

interface SearchOverlayProps {
  open: boolean;
  onClose: () => void;
}

type SearchResult = TmdbTitle & { media_type?: string };

function loadRecentSearches(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(RECENT_SEARCH_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((v) => typeof v === "string").slice(0, 8);
  } catch {
    return [];
  }
}

function saveRecentSearch(q: string) {
  if (typeof window === "undefined") return;
  try {
    const existing = loadRecentSearches().filter((item) => item.toLowerCase() !== q.toLowerCase());
    const next = [q, ...existing].slice(0, 8);
    localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

const filters: { id: SearchFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "movie", label: "Movies" },
  { id: "tv", label: "TV Shows" },
  { id: "anime", label: "Anime" },
  { id: "web", label: "Web Series" },
  { id: "k-drama", label: "K-Drama" },
  { id: "c-drama", label: "C-Drama" },
];

function matchesFilter(item: SearchResult, filter: SearchFilter): boolean {
  if (filter === "all") return true;
  const mediaType = getMediaTypeFromResult(item, "movie");

  if (filter === "movie") return mediaType === "movie";
  if (filter === "tv") return mediaType === "tv";
  if (filter === "web") return mediaType === "tv";
  if (filter === "anime") return isAnime(item);
  if (filter === "k-drama") return isKDrama(item);
  if (filter === "c-drama") return isCDrama(item);

  return true;
}

export function SearchOverlay({ open, onClose }: SearchOverlayProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<SearchFilter>("all");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [trending, setTrending] = useState<SearchResult[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => loadRecentSearches());

  const debouncedQuery = useDebouncedValue(query, 400);

  useEffect(() => {
    if (!open || trending.length > 0) return;

    let cancelled = false;
    fetchTrending("all", "day")
      .then((res) => {
        if (cancelled) return;
        setTrending(res.results.slice(0, 10));
      })
      .catch(() => {
        // silently ignore
      });

    return () => {
      cancelled = true;
    };
  }, [open, trending.length]);

  useEffect(() => {
    if (!open) return;

    if (!debouncedQuery.trim()) {
      setResults([]);
      setLoading(false);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    searchMulti(debouncedQuery.trim(), 1)
      .then((res) => {
        if (cancelled) return;
        const filtered = res.results.filter((r) => r.media_type === "movie" || r.media_type === "tv");
        setResults(filtered);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Search failed");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, open]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = original;
    };
  }, [open]);

  const filteredResults = useMemo(
    () => results.filter((item) => matchesFilter(item, filter)),
    [results, filter]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    saveRecentSearch(query.trim());
    setRecentSearches(loadRecentSearches());
  };

  const handleQuickSearch = (value: string) => {
    setQuery(value);
  };

  const handleResultClick = (item: SearchResult) => {
    const mediaType: MediaType = getMediaTypeFromResult(item, "movie");
    const path = `/title/${mediaType}/${item.id}`;
    navigate(path);
    onClose();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 bg-gradient-to-br from-black via-zinc-950 to-black/95">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(250,204,21,0.12),_transparent_55%),radial-gradient(circle_at_bottom,_rgba(24,24,27,0.95),_black_70%)] opacity-90" />
      <div className="relative flex h-full flex-col">
        <div className="flikq-container flex items-center justify-between gap-3 py-4">
          <div className="flex flex-col gap-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-amber-300/80">
              Flikq AI Search
            </p>
            <p className="text-xs text-zinc-400">
              Discover movies, series, anime, K-dramas, C-dramas and more. Live results from TMDB.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-zinc-700 bg-black/60 text-zinc-300 hover:border-amber-400/70 hover:text-amber-200"
          >
            <span className="sr-only">Close search</span>
            <span className="text-lg">×</span>
          </button>
        </div>

        <div className="flikq-container flex flex-col gap-5 pb-4">
          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            <div className="flex items-center gap-3 rounded-2xl border border-amber-400/30 bg-black/70 px-3 py-2 shadow-[0_0_40px_rgba(0,0,0,0.9)] sm:px-4 sm:py-3">
              <div className="hidden h-8 w-8 items-center justify-center rounded-full border border-amber-400/50 bg-amber-400/10 text-amber-200 sm:flex">
                <span className="h-3 w-3 rounded-full bg-gradient-to-br from-amber-400 to-yellow-500 shadow-[0_0_14px_rgba(251,191,36,0.9)]" />
              </div>
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search for a title, genre, mood, or cast..."
                className="flex-1 bg-transparent text-sm text-zinc-50 outline-none placeholder:text-zinc-500 sm:text-base"
              />
              <button
                type="submit"
                className="hidden rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-black shadow-[0_0_25px_rgba(251,191,36,0.8)] sm:block"
              >
                Save Search
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              {filters.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-medium tracking-wide transition md:px-4 md:py-1.5",
                    "border-zinc-700/80 bg-black/50 text-zinc-300 hover:border-amber-300/60 hover:text-amber-100",
                    filter === f.id &&
                      "border-amber-400/80 bg-gradient-to-r from-amber-400/20 via-yellow-500/10 to-amber-500/20 text-amber-100 shadow-[0_0_22px_rgba(251,191,36,0.7)]"
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </form>

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <div className="flex min-h-[10rem] flex-col gap-3 overflow-hidden rounded-2xl border border-zinc-800/80 bg-black/70 p-3 sm:p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-zinc-400">
                  {query.trim() ? "Instant Results" : "Discover"}
                </p>
                {loading && (
                  <p className="text-[11px] text-amber-300/80">Searching TMDB...</p>
                )}
              </div>

              {error && (
                <p className="text-xs text-red-400">{error}</p>
              )}

              <div className="relative -mx-1 flex-1 overflow-y-auto px-1 flikq-scrollbar">
                {!query.trim() && (
                  <div className="space-y-3 text-xs text-zinc-400">
                    <p className="text-zinc-400">
                      Start typing to see live results. Try moods like <span className="text-amber-300">mind-blowing</span>,
                      <span className="text-amber-300"> feel-good</span>, or <span className="text-amber-300">K-drama romance</span>.
                    </p>
                  </div>
                )}

                {query.trim() && !loading && filteredResults.length === 0 && !error && (
                  <div className="py-8 text-center text-xs text-zinc-400">
                    <p>No results found. Try a different keyword or mood.</p>
                  </div>
                )}

                {filteredResults.length > 0 && (
                  <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredResults.slice(0, 18).map((item) => {
                      const mediaType: MediaType = getMediaTypeFromResult(item, "movie");
                      const title = getDisplayTitle(item);
                      const year = getYear(item);
                      const genres = mapGenres(item.genre_ids).slice(0, 3);
                      const rating = item.vote_average ? Math.round(item.vote_average * 10) / 10 : undefined;
                      const posterUrl = getPosterUrl(item.poster_path, "w342");
                      const contentLabel = getContentLabel(item, mediaType);

                      return (
                        <li key={`${item.id}-${mediaType}`}>
                          <button
                            type="button"
                            onClick={() => handleResultClick(item)}
                            className="group flex w-full gap-3 overflow-hidden rounded-2xl border border-zinc-800/80 bg-gradient-to-br from-zinc-950/80 via-black/80 to-zinc-900/80 p-2 text-left transition hover:border-amber-400/70 hover:shadow-[0_0_32px_rgba(251,191,36,0.6)]"
                          >
                            <div className="relative h-20 w-14 flex-shrink-0 overflow-hidden rounded-xl bg-zinc-900">
                              {posterUrl ? (
                                <img
                                  src={posterUrl}
                                  alt={title}
                                  loading="lazy"
                                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-[10px] text-zinc-600">
                                  No Image
                                </div>
                              )}
                              {rating && (
                                <div className="absolute bottom-1 left-1 rounded-full bg-black/80 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                                  ★ {rating}
                                </div>
                              )}
                            </div>
                            <div className="flex min-w-0 flex-1 flex-col gap-1">
                              <div className="flex items-center gap-2 text-[11px] text-zinc-400">
                                <span className="rounded-full border border-amber-400/40 bg-black/60 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-amber-200">
                                  {contentLabel}
                                </span>
                                {year && <span>{year}</span>}
                              </div>
                              <p className="truncate text-xs font-semibold text-zinc-100 sm:text-sm">
                                {title}
                              </p>
                              {genres.length > 0 && (
                                <p className="line-clamp-1 text-[11px] text-zinc-400">
                                  {genres.join(" • ")}
                                </p>
                              )}
                              {item.overview && (
                                <p className="line-clamp-2 text-[11px] text-zinc-500">
                                  {item.overview}
                                </p>
                              )}
                            </div>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>

            <aside className="flex flex-col gap-3 rounded-2xl border border-amber-500/20 bg-black/70 p-3 sm:p-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-amber-300/90">
                  Trending Searches
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {trending.slice(0, 6).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleQuickSearch(getDisplayTitle(item))}
                      className="rounded-full border border-amber-400/35 bg-amber-400/10 px-3 py-1 text-[11px] text-amber-100 hover:border-amber-300 hover:bg-amber-400/20"
                    >
                      {getDisplayTitle(item)}
                    </button>
                  ))}
                  {trending.length === 0 && (
                    <p className="text-[11px] text-zinc-500">Trending titles will appear here.</p>
                  )}
                </div>
              </div>

              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-zinc-400">
                  Recent Searches
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {recentSearches.length > 0 ? (
                    recentSearches.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => handleQuickSearch(q)}
                        className="rounded-full border border-zinc-700 bg-zinc-900/80 px-3 py-1 text-[11px] text-zinc-200 hover:border-amber-300 hover:text-amber-100"
                      >
                        {q}
                      </button>
                    ))
                  ) : (
                    <p className="text-[11px] text-zinc-500">Your recent searches will appear here.</p>
                  )}
                </div>
              </div>

              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-zinc-400">
                  Try These Moods
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {["Mind-Blowing", "Feel-Good", "Sci-Fi", "Romantic", "Thriller", "K-Drama", "Anime"]
                    .map((mood) => (
                      <button
                        key={mood}
                        type="button"
                        onClick={() => handleQuickSearch(mood)}
                        className="rounded-full border border-zinc-700 bg-gradient-to-r from-zinc-900 via-black to-zinc-900 px-3 py-1 text-[11px] text-zinc-200 hover:border-amber-300 hover:text-amber-100"
                      >
                        {mood}
                      </button>
                    ))}
                </div>
              </div>
            </aside>
          </div>
        </div>
      </div>
    </div>
  );
}
