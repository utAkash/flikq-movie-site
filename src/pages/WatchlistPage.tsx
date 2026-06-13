import { useMemo } from "react";
import { TitleCard } from "@/components/cards/TitleCard";
import { useWatchlist } from "@/context/WatchlistContext";
import type { TmdbTitle } from "@/services/tmdb";

export function WatchlistPage() {
  const { watchlist, recentlyViewed, clearHistory } = useWatchlist();

  const watchlistAsTitles: (TmdbTitle & { media_type?: string })[] = useMemo(
    () =>
      watchlist.map((w) => ({
        id: w.id,
        media_type: w.mediaType,
        title: w.title,
        overview: w.overview,
        poster_path: w.posterPath ?? undefined,
        backdrop_path: w.backdropPath ?? undefined,
        vote_average: w.rating,
        original_language: w.originalLanguage,
      })),
    [watchlist]
  );

  const recentAsTitles: (TmdbTitle & { media_type?: string })[] = useMemo(
    () =>
      recentlyViewed.map((r) => ({
        id: r.id,
        media_type: r.mediaType,
        title: r.title,
        overview: r.overview,
        poster_path: r.posterPath ?? undefined,
        backdrop_path: r.backdropPath ?? undefined,
        vote_average: r.rating,
        original_language: r.originalLanguage,
      })),
    [recentlyViewed]
  );

  return (
    <div className="flikq-container space-y-6 pb-8">
      <section className="space-y-2 pt-2 sm:pt-3">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-300/90">
          Watchlist & History
        </p>
        <h1 className="text-xl font-semibold tracking-tight text-zinc-50 sm:text-2xl">
          Your Flikq watchlist and recently viewed titles.
        </h1>
        <p className="max-w-2xl text-xs text-zinc-400 sm:text-sm">
          Items here are stored on this device using privacy-friendly local storage.
        </p>
      </section>

      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-zinc-400">Watchlist</p>
            <p className="mt-1 text-xs text-zinc-500">Save movies, series, anime, K-dramas, and more you want to watch soon.</p>
          </div>
        </div>

        {watchlistAsTitles.length === 0 ? (
          <div className="rounded-2xl border border-zinc-900 bg-zinc-950/80 p-6 text-xs text-zinc-400 sm:text-sm">
            Your watchlist is empty. Browse Home, Movies, Anime, or Web Series and tap the gold
            <span className="mx-1 rounded-full border border-amber-400/60 bg-amber-400/10 px-2 py-0.5 text-[10px] uppercase tracking-[0.3em] text-amber-200">
              Watchlist
            </span>
            button on any title card to save it here.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {watchlistAsTitles.map((item) => (
              <TitleCard
                key={`${item.id}-${item.media_type}`}
                item={item}
                fallbackMediaType={(item.media_type as "movie" | "tv") ?? "movie"}
              />
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-zinc-400">Recently Viewed</p>
            <p className="mt-1 text-xs text-zinc-500">The last titles you opened on Flikq.</p>
          </div>
          {recentAsTitles.length > 0 && (
            <button
              type="button"
              onClick={clearHistory}
              className="rounded-full border border-zinc-700 bg-black/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.26em] text-zinc-300 hover:border-amber-300 hover:text-amber-100"
            >
              Clear
            </button>
          )}
        </div>

        {recentAsTitles.length === 0 ? (
          <div className="rounded-2xl border border-zinc-900 bg-zinc-950/80 p-6 text-xs text-zinc-400 sm:text-sm">
            Start exploring to build your recently viewed timeline.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {recentAsTitles.map((item) => (
              <TitleCard
                key={`${item.id}-${item.media_type}`}
                item={item}
                fallbackMediaType={(item.media_type as "movie" | "tv") ?? "movie"}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
