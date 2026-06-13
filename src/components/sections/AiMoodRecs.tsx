import { useEffect, useMemo, useState } from "react";
import { cn } from "@/utils/cn";
import { discoverMovies, discoverTv, type MediaType, type TmdbTitle } from "@/services/tmdb";
import { useWatchlist } from "@/context/WatchlistContext";
import { TitleCard, TitleCardSkeleton } from "@/components/cards/TitleCard";

const MOODS = [
  "Action",
  "Emotional",
  "Romantic",
  "Thriller",
  "Horror",
  "Comedy",
  "Sci-Fi",
  "Mind-Blowing",
  "Feel-Good",
] as const;

export type Mood = (typeof MOODS)[number];

interface MoodConfig {
  id: Mood;
  label: string;
  description: string;
  mediaPreference: "movie" | "tv" | "mixed";
  movieParams: Record<string, string | number | boolean>;
  tvParams?: Record<string, string | number | boolean>;
}

const MOOD_CONFIG: MoodConfig[] = [
  {
    id: "Action",
    label: "High-Octane Action",
    description: "Explosive blockbusters and adrenaline-fueled chases.",
    mediaPreference: "movie",
    movieParams: { with_genres: "28,12,53", sort_by: "popularity.desc", "vote_count.gte": 200 },
  },
  {
    id: "Emotional",
    label: "Emotional Stories",
    description: "Deep dramas that stay with you long after the credits.",
    mediaPreference: "mixed",
    movieParams: { with_genres: "18,10749", sort_by: "vote_average.desc", "vote_count.gte": 100 },
    tvParams: { with_genres: "18", sort_by: "popularity.desc", "vote_count.gte": 50 },
  },
  {
    id: "Romantic",
    label: "Romantic Nights",
    description: "Love stories from rom-coms to sweeping epics.",
    mediaPreference: "mixed",
    movieParams: { with_genres: "10749,35", sort_by: "popularity.desc", "vote_count.gte": 100 },
    tvParams: { with_genres: "10766,10749", sort_by: "popularity.desc" },
  },
  {
    id: "Thriller",
    label: "Edge-of-Seat Thrillers",
    description: "Twisty mysteries and tense thrillers.",
    mediaPreference: "mixed",
    movieParams: { with_genres: "53,9648", sort_by: "vote_average.desc", "vote_count.gte": 150 },
    tvParams: { with_genres: "80,9648,18", sort_by: "popularity.desc" },
  },
  {
    id: "Horror",
    label: "Nightmare Fuel",
    description: "Horror that will keep you up at night.",
    mediaPreference: "movie",
    movieParams: { with_genres: "27", sort_by: "popularity.desc", "vote_count.gte": 100 },
  },
  {
    id: "Comedy",
    label: "Laugh Out Loud",
    description: "Comedies for easy, feel-good watching.",
    mediaPreference: "mixed",
    movieParams: { with_genres: "35", sort_by: "popularity.desc", "vote_count.gte": 100 },
    tvParams: { with_genres: "35", sort_by: "popularity.desc" },
  },
  {
    id: "Sci-Fi",
    label: "Sci-Fi Worlds",
    description: "Futuristic worlds and bold ideas.",
    mediaPreference: "mixed",
    movieParams: { with_genres: "878,12,28", sort_by: "vote_average.desc", "vote_count.gte": 150 },
    tvParams: { with_genres: "10765,16", sort_by: "popularity.desc" },
  },
  {
    id: "Mind-Blowing",
    label: "Mind-Bending Picks",
    description: "Reality-twisting stories and unforgettable twists.",
    mediaPreference: "mixed",
    movieParams: { with_genres: "878,9648,53", sort_by: "vote_average.desc", "vote_count.gte": 200 },
    tvParams: { with_genres: "9648,10765", sort_by: "vote_average.desc", "vote_count.gte": 100 },
  },
  {
    id: "Feel-Good",
    label: "Feel-Good Comfort",
    description: "Cozy comfort watches and warm-hearted stories.",
    mediaPreference: "mixed",
    movieParams: { with_genres: "35,10751", sort_by: "popularity.desc", "vote_count.gte": 80 },
    tvParams: { with_genres: "35,10751,10762", sort_by: "popularity.desc" },
  },
];

type MoodResult = TmdbTitle & { media_type?: string };

export function AiMoodRecs() {
  const { watchlist, recentlyViewed } = useWatchlist();
  const [mood, setMood] = useState<Mood>("Mind-Blowing");
  const [items, setItems] = useState<MoodResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const preferences = useMemo(() => {
    const hasAnime = watchlist.some((w) => w.contentLabel === "Anime");
    const hasKDrama = watchlist.some((w) => w.contentLabel === "K-Drama");
    const hasCDrama = watchlist.some((w) => w.contentLabel === "C-Drama");

    const langs = new Set<string>();
    if (hasAnime) langs.add("ja");
    if (hasKDrama) langs.add("ko");
    if (hasCDrama) langs.add("zh");

    const recentTvCount = recentlyViewed.filter((r) => r.mediaType === "tv").length;
    const recentMovieCount = recentlyViewed.filter((r) => r.mediaType === "movie").length;
    const preferTv = recentTvCount > recentMovieCount + 2;

    return { langs: Array.from(langs), preferTv };
  }, [watchlist, recentlyViewed]);

  useEffect(() => {
    let cancelled = false;
    const config = MOOD_CONFIG.find((m) => m.id === mood)!;

    async function load() {
      setLoading(true);
      setError(null);

      try {
        const preferTv = preferences.preferTv && config.tvParams;
        const primaryMedia: MediaType = preferTv
          ? "tv"
          : config.mediaPreference === "movie"
          ? "movie"
          : config.mediaPreference === "tv"
          ? "tv"
          : "movie";

        const secondaryMedia: MediaType | null =
          primaryMedia === "movie" && config.tvParams ? "tv" : primaryMedia === "tv" ? "movie" : null;

        const langFilter = preferences.langs.length ? { with_original_language: preferences.langs.join("|") } : {};

        const promises: Promise<{ results: MoodResult[] }>[] = [];

        if (primaryMedia === "movie") {
          promises.push(discoverMovies({ ...config.movieParams, ...langFilter }));
        } else {
          promises.push(discoverTv({ ...(config.tvParams ?? config.movieParams), ...langFilter }));
        }

        if (secondaryMedia === "movie") {
          promises.push(discoverMovies({ ...config.movieParams, ...langFilter }));
        } else if (secondaryMedia === "tv" && config.tvParams) {
          promises.push(discoverTv({ ...config.tvParams, ...langFilter }));
        }

        const results = await Promise.all(promises);

        if (cancelled) return;

        const combined = results.flatMap((r) => r.results);
        const unique = new Map<number, MoodResult>();
        for (const item of combined) {
          if (!item.poster_path && !item.backdrop_path) continue;
          if (unique.has(item.id)) continue;
          unique.set(item.id, item as MoodResult);
          if (unique.size >= 20) break;
        }
        setItems(Array.from(unique.values()));
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Failed to load recommendations");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [mood, preferences]);

  const activeConfig = MOOD_CONFIG.find((m) => m.id === mood)!;

  return (
    <section className="flikq-container mt-10 space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-300/90">
            AI Recommendation Engine
          </p>
          <h2 className="text-lg font-semibold tracking-tight text-zinc-50 sm:text-xl">
            Tell Flikq your mood. We'll handle the rest.
          </h2>
          <p className="max-w-xl text-xs text-zinc-400 sm:text-sm">
            Mood-aware picks that balance rating, popularity, hidden gems, and your watchlist taste profile.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {MOODS.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMood(m)}
              className={cn(
                "rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.26em] transition md:px-4 md:py-1.5",
                "border-zinc-700 bg-black/70 text-zinc-300 hover:border-amber-300/70 hover:text-amber-100",
                mood === m &&
                  "border-amber-400/80 bg-gradient-to-r from-amber-400/20 via-yellow-500/10 to-amber-500/20 text-amber-100 shadow-[0_0_26px_rgba(251,191,36,0.85)]"
              )}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs text-zinc-400">
          <span className="font-semibold text-zinc-200">{activeConfig.label}</span> · {activeConfig.description}
        </p>
        {loading && <p className="text-[11px] text-amber-300/80">Analyzing your taste and scanning TMDB...</p>}
        {error && <p className="text-xs text-red-400">{error}</p>}
      </div>

      <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-1 pt-1 flikq-scrollbar">
        {loading && items.length === 0 &&
          Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="w-40 flex-shrink-0 sm:w-44 md:w-48 lg:w-52">
              <TitleCardSkeleton />
            </div>
          ))}

        {!loading && items.length > 0 &&
          items.map((item) => {
            const fallbackMediaType: MediaType = (activeConfig.mediaPreference === "tv" ? "tv" : "movie");
            return (
              <div
                key={`${item.id}-${item.media_type ?? fallbackMediaType}`}
                className="w-40 flex-shrink-0 sm:w-44 md:w-48 lg:w-52"
              >
                <TitleCard item={item} fallbackMediaType={fallbackMediaType} />
              </div>
            );
          })}

        {!loading && !error && items.length === 0 && (
          <p className="py-4 text-xs text-zinc-500">
            No mood-based picks found right now. Try a different mood or adjust your watchlist.
          </p>
        )}
      </div>
    </section>
  );
}
