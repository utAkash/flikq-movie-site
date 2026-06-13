import { useEffect, useState } from "react";
import { cn } from "@/utils/cn";
import {
  discoverMovies,
  discoverTv,
  fetchPopular,
  fetchTopRated,
  fetchTrending,
  type MediaType,
  type TmdbTitle,
} from "@/services/tmdb";
import { TitleCard, TitleCardSkeleton } from "@/components/cards/TitleCard";

interface TabConfig {
  id: TabId;
  label: string;
  description: string;
  fetch: () => Promise<{ results: (TmdbTitle & { media_type?: string })[] }>;
  fallbackMediaType: MediaType;
}

export type TabId =
  | "popular"
  | "trending"
  | "top-rated"
  | "movies"
  | "tv"
  | "anime"
  | "cartoons"
  | "web"
  | "k-drama"
  | "c-drama";

const tabs: TabConfig[] = [
  {
    id: "popular",
    label: "Popular",
    description: "What everyone is obsessed with right now across movies & series.",
    fetch: async () => fetchPopular("movie"),
    fallbackMediaType: "movie",
  },
  {
    id: "trending",
    label: "Trending",
    description: "Climbing fast in streams and conversations this week.",
    fetch: async () => fetchTrending("all", "week"),
    fallbackMediaType: "movie",
  },
  {
    id: "top-rated",
    label: "Top Rated",
    description: "Critically acclaimed gems with outstanding ratings.",
    fetch: async () => fetchTopRated("movie"),
    fallbackMediaType: "movie",
  },
  {
    id: "movies",
    label: "Movies",
    description: "Premium cinematic picks from around the world.",
    fetch: async () =>
      discoverMovies({
        sort_by: "popularity.desc",
        "vote_count.gte": 100,
        with_original_language: "en",
      }),
    fallbackMediaType: "movie",
  },
  {
    id: "tv",
    label: "TV Shows",
    description: "Binge-worthy television and web originals.",
    fetch: async () => fetchPopular("tv"),
    fallbackMediaType: "tv",
  },
  {
    id: "anime",
    label: "Anime",
    description: "Handpicked anime experiences from Japan.",
    fetch: async () =>
      discoverTv({
        with_genres: "16",
        with_original_language: "ja",
        sort_by: "popularity.desc",
      }),
    fallbackMediaType: "tv",
  },
  {
    id: "cartoons",
    label: "Cartoons",
    description: "Animated classics and modern cartoon favorites.",
    fetch: async () =>
      discoverTv({
        with_genres: "16",
        with_original_language: "en",
        sort_by: "vote_average.desc",
        "vote_count.gte": 50,
      }),
    fallbackMediaType: "tv",
  },
  {
    id: "web",
    label: "Web Series",
    description: "Streaming-native series that keep you hooked.",
    fetch: async () =>
      discoverTv({
        sort_by: "popularity.desc",
        "vote_count.gte": 50,
      }),
    fallbackMediaType: "tv",
  },
  {
    id: "k-drama",
    label: "K-Drama",
    description: "Korean dramas packed with emotion and twists.",
    fetch: async () =>
      discoverTv({
        with_original_language: "ko",
        sort_by: "popularity.desc",
      }),
    fallbackMediaType: "tv",
  },
  {
    id: "c-drama",
    label: "C-Drama",
    description: "Chinese dramas with rich stories and visuals.",
    fetch: async () =>
      discoverTv({
        with_original_language: "zh",
        sort_by: "popularity.desc",
      }),
    fallbackMediaType: "tv",
  },
];

export function CategoryTabs() {
  const [active, setActive] = useState<TabId>("popular");
  const [items, setItems] = useState<(TmdbTitle & { media_type?: string })[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const config = tabs.find((t) => t.id === active)!;

    setLoading(true);
    setError(null);

    config
      .fetch()
      .then((res) => {
        if (cancelled) return;
        const unique = new Map<number, TmdbTitle & { media_type?: string }>();
        for (const item of res.results) {
          if (unique.has(item.id)) continue;
          unique.set(item.id, item);
          if (unique.size >= 20) break;
        }
        setItems(Array.from(unique.values()));
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Failed to load titles");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [active]);

  const activeConfig = tabs.find((t) => t.id === active)!;

  return (
    <section className="mt-8 space-y-4">
      <div className="sticky top-[56px] z-10 border-y border-zinc-900/80 bg-gradient-to-b from-black/95 via-black/90 to-black/95 py-3 backdrop-blur md:top-[64px]">
        <div className="flikq-container">
          <div
            className={cn(
              "-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 pt-1",
              "flikq-scrollbar",
              "scroll-smooth [scrollbar-width:thin]"
            )}
          >
            {tabs.map((tab) => {
              const isActive = tab.id === active;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActive(tab.id)}
                  className={cn(
                    "whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.26em] transition md:px-4 md:py-1.5",
                    "border-zinc-700/80 bg-black/60 text-zinc-300 hover:border-amber-300/60 hover:text-amber-100",
                    isActive &&
                      "border-amber-400/80 bg-gradient-to-r from-amber-400/20 via-yellow-500/10 to-amber-500/20 text-amber-100 shadow-[0_0_26px_rgba(251,191,36,0.85)]"
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flikq-container space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-zinc-400">
              Premium Discovery · {activeConfig.label}
            </p>
            <p className="mt-1 text-xs text-zinc-500">{activeConfig.description}</p>
          </div>
          {loading && <p className="text-[11px] text-amber-300/80">Curating titles...</p>}
        </div>

        {error && <p className="text-xs text-red-400">{error}</p>}

        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {loading && items.length === 0 &&
            Array.from({ length: 10 }).map((_, idx) => (
              <TitleCardSkeleton key={idx} />
            ))}

          {!loading && items.length > 0 &&
            items.map((item) => (
              <TitleCard
                key={`${item.id}-${item.media_type ?? activeConfig.fallbackMediaType}`}
                item={item}
                fallbackMediaType={activeConfig.fallbackMediaType}
              />
            ))}

          {!loading && !error && items.length === 0 && (
            <p className="py-6 text-xs text-zinc-500">No titles available for this category right now.</p>
          )}
        </div>
      </div>
    </section>
  );
}
