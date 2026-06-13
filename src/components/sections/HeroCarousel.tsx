import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  fetchTrending,
  getBackdropUrl,
  getDisplayTitle,
  getMediaTypeFromResult,
  getPosterUrl,
  getYear,
  mapGenres,
  type MediaType,
  type TmdbTitle,
} from "@/services/tmdb";
import { cn } from "@/utils/cn";
import { getContentLabel } from "@/utils/contentTags";

type HeroItem = TmdbTitle & { media_type?: string };

export function HeroCarousel() {
  const [items, setItems] = useState<HeroItem[]>([]);
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchTrending("all", "day")
      .then((res) => {
        if (cancelled) return;
        const unique = new Map<number, HeroItem>();
        for (const r of res.results) {
          if (!r.backdrop_path || !r.overview) continue;
          if (r.media_type !== "movie" && r.media_type !== "tv") continue;
          if (unique.has(r.id)) continue;
          unique.set(r.id, r as HeroItem);
          if (unique.size >= 10) break;
        }
        setItems(Array.from(unique.values()));
        setIndex(0);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Failed to load featured titles");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!items.length) return;
    const id = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % items.length);
    }, 9000);
    return () => window.clearInterval(id);
  }, [items.length]);

  const current = items[index];

  const heroMeta = useMemo(() => {
    if (!current) return null;
    const mediaType: MediaType = getMediaTypeFromResult(current, "movie");
    const title = getDisplayTitle(current);
    const year = getYear(current);
    const genres = mapGenres(current.genre_ids).slice(0, 3);
    const backdrop = getBackdropUrl(current.backdrop_path, "w1280");
    const poster = getPosterUrl(current.poster_path, "w500");
    const rating = current.vote_average ? Math.round(current.vote_average * 10) / 10 : undefined;
    const contentLabel = getContentLabel(current, mediaType);
    return { mediaType, title, year, genres, backdrop, poster, rating, contentLabel };
  }, [current]);

  const goToIndex = (i: number) => {
    if (!items.length) return;
    setIndex(((i % items.length) + items.length) % items.length);
  };

  const handlePrev = () => goToIndex(index - 1);
  const handleNext = () => goToIndex(index + 1);

  const handleViewDetails = () => {
    if (!current || !heroMeta) return;
    const path = `/title/${heroMeta.mediaType}/${current.id}`;
    navigate(path);
  };

  if (loading && !current) {
    return (
      <section className="flikq-container mb-8 mt-4">
        <div className="overflow-hidden rounded-3xl border border-zinc-900 bg-gradient-to-br from-zinc-900 via-black to-zinc-950">
          <div className="flex flex-col gap-6 p-6 sm:p-8 lg:flex-row lg:p-10">
            <div className="flex-1 space-y-4">
              <div className="h-5 w-40 rounded bg-zinc-800" />
              <div className="h-8 w-3/5 rounded bg-zinc-800" />
              <div className="h-3 w-2/3 rounded bg-zinc-900" />
              <div className="h-3 w-1/2 rounded bg-zinc-900" />
              <div className="mt-4 flex gap-3">
                <div className="h-10 w-28 rounded-full bg-zinc-900" />
                <div className="h-10 w-32 rounded-full bg-zinc-900" />
              </div>
            </div>
            <div className="hidden h-52 w-40 rounded-2xl bg-zinc-900 sm:block lg:h-64 lg:w-48" />
          </div>
        </div>
      </section>
    );
  }

  if (!current || !heroMeta) {
    return null;
  }

  const { title, year, genres, backdrop, rating, contentLabel } = heroMeta;

  return (
    <section className="relative mb-10 mt-3">
      <div className="absolute inset-0 overflow-hidden">
        {backdrop && (
          <img
            src={backdrop}
            alt={title}
            loading="lazy"
            className="h-full w-full object-cover opacity-40 blur-sm"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-black via-black/85 to-black/95" />
      </div>

      <div className="relative">
        <div className="flikq-container flex h-[260px] items-end py-6 sm:h-[320px] sm:py-10 md:h-[380px] lg:h-[440px] lg:py-14">
          <div className="max-w-xl space-y-3 sm:space-y-4">
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-50 sm:text-3xl md:text-4xl lg:text-5xl">
              {title}
            </h1>

            <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-300 sm:text-sm">
              <span className="rounded-full border border-amber-400/50 bg-amber-400/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.3em] text-amber-200">
                {contentLabel}
              </span>
              {year && <span>{year}</span>}
              {genres.length > 0 && <span>• {genres.join(" • ")}</span>}
              {rating && <span>• ★ {rating}</span>}
              <span className="hidden text-amber-300/80 sm:inline">AI thinks you might love this.</span>
            </div>

            <div className="flex flex-wrap gap-3 pt-2 sm:pt-3">
              <button
                type="button"
                onClick={handleViewDetails}
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 px-6 py-2 text-xs font-semibold uppercase tracking-[0.28em] text-black shadow-[0_0_35px_rgba(251,191,36,0.9)] hover:brightness-110"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-black/70" />
                Watch Details
              </button>
              <button
                type="button"
                onClick={handleViewDetails}
                className="inline-flex items-center gap-2 rounded-full border border-amber-400/60 bg-black/70 px-6 py-2 text-xs font-semibold uppercase tracking-[0.28em] text-amber-100 shadow-[0_0_28px_rgba(0,0,0,0.9)] hover:border-amber-300 hover:bg-amber-400/10"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                Find Where to Watch
              </button>
            </div>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between gap-3 flikq-container">
          <div className="flex items-center gap-2">
            {items.map((item, i) => (
              <button
                key={item.id}
                type="button"
                aria-label={`Go to slide ${i + 1}`}
                onClick={() => goToIndex(i)}
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  i === index
                    ? "w-6 bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 shadow-[0_0_14px_rgba(251,191,36,0.9)]"
                    : "w-2 bg-zinc-600/70 hover:bg-zinc-300/80"
                )}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrev}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-zinc-700 bg-black/70 text-xs text-zinc-200 hover:border-amber-400 hover:text-amber-200"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-zinc-700 bg-black/70 text-xs text-zinc-200 hover:border-amber-400 hover:text-amber-200"
            >
              ›
            </button>
          </div>
        </div>

        {error && (
          <p className="mt-3 text-xs text-red-400 flikq-container">{error}</p>
        )}
      </div>
    </section>
  );
}
