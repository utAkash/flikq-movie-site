import { Link } from "react-router-dom";
import { cn } from "@/utils/cn";
import {
  getBackdropUrl,
  getDisplayTitle,
  getMediaTypeFromResult,
  getPosterUrl,
  getYear,
  mapGenres,
  type MediaType,
  type TmdbTitle,
} from "@/services/tmdb";
import { getContentLabel, isAnime, isCDrama, isKDrama } from "@/utils/contentTags";
import { useWatchlist } from "@/context/WatchlistContext";

interface TitleCardProps {
  item: TmdbTitle & { media_type?: string };
  fallbackMediaType?: MediaType;
  priority?: boolean;
}

export function TitleCard({ item, fallbackMediaType = "movie", priority }: TitleCardProps) {
  const { addToWatchlist, removeFromWatchlist, isInWatchlist } = useWatchlist();

  const mediaType = getMediaTypeFromResult(item, fallbackMediaType);
  const title = getDisplayTitle(item);
  const year = getYear(item);
  const rating = item.vote_average ? Math.round(item.vote_average * 10) / 10 : undefined;
  const genres = mapGenres(item.genre_ids).slice(0, 3);
  // Handle both TMDB paths and full Jikan URLs
const isFullUrl = item.poster_path?.startsWith("http") || item.backdrop_path?.startsWith("http");
const posterUrl = isFullUrl 
  ? (item.poster_path || item.backdrop_path)
  : (getPosterUrl(item.poster_path, "w342") ?? getBackdropUrl(item.backdrop_path, "w300"));
  const contentLabel = getContentLabel(item, mediaType);
  const inWatchlist = isInWatchlist(item.id, mediaType);

  const handleToggleWatchlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (inWatchlist) {
      removeFromWatchlist(item.id, mediaType);
    } else {
      addToWatchlist({
        id: item.id,
        mediaType,
        title,
        overview: item.overview,
        posterPath: item.poster_path,
        backdropPath: item.backdrop_path,
        year,
        rating: item.vote_average,
        genres,
        originalLanguage: item.original_language,
        contentLabel,
      });
    }
  };

  const badgeTone = isAnime(item)
    ? "bg-indigo-500/90 text-indigo-50 border-indigo-300/70"
    : isKDrama(item)
    ? "bg-emerald-500/90 text-emerald-50 border-emerald-200/80"
    : isCDrama(item)
    ? "bg-sky-500/90 text-sky-50 border-sky-200/80"
    : "bg-amber-500/90 text-black border-amber-200/80";

  const to = `/title/${mediaType}/${item.id}`;

  return (
    <Link
      to={to}
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-3xl border border-zinc-900 bg-gradient-to-b from-zinc-900/80 via-black/90 to-zinc-950/90",
        "shadow-[0_0_35px_rgba(0,0,0,0.9)] transition-transform duration-300",
        "hover:-translate-y-1 hover:border-amber-400/80 hover:shadow-[0_0_40px_rgba(251,191,36,0.7)]"
      )}
    >
      <div className="relative overflow-hidden">
        <div className="aspect-[2/3] w-full bg-zinc-900/80">
          {posterUrl ? (
            <img
              src={posterUrl}
              alt={title}
              loading={priority ? "eager" : "lazy"}
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xs text-zinc-600">
              No Artwork
            </div>
          )}
        </div>

        <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-between p-2">
          <div className="flex flex-wrap gap-1">
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.22em] shadow-[0_0_15px_rgba(0,0,0,0.8)]",
                badgeTone
              )}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-black/40" />
              {contentLabel}
            </span>
            {year && (
              <span className="inline-flex items-center rounded-full bg-black/70 px-1.5 py-0.5 text-[10px] text-zinc-200">
                {year}
              </span>
            )}
          </div>
          {rating && (
            <span className="inline-flex items-center rounded-full bg-black/75 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
              ★ {rating}
            </span>
          )}
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black via-black/70 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
      </div>

      <div className="flex flex-1 flex-col justify-between gap-2 px-3 pb-3 pt-2 sm:px-4 sm:pb-4 sm:pt-3">
        <div className="space-y-1">
          <h3 className="line-clamp-1 text-sm font-semibold text-zinc-50 sm:text-base">
            {title}
          </h3>
          {genres.length > 0 && (
            <p className="line-clamp-1 text-[11px] text-zinc-400">{genres.join(" • ")}</p>
          )}
          {item.overview && (
            <p className="line-clamp-2 text-[11px] text-zinc-500">
              {item.overview}
            </p>
          )}
        </div>

        <div className="mt-1 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleToggleWatchlist}
            className={cn(
              "inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] transition",
              inWatchlist
                ? "border-amber-400 bg-amber-400/90 text-black shadow-[0_0_22px_rgba(251,191,36,0.9)]"
                : "border-zinc-700 bg-zinc-950/80 text-zinc-200 hover:border-amber-400 hover:text-amber-100"
            )}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
            {inWatchlist ? "Saved" : "Watchlist"}
          </button>
          <span className="text-[10px] uppercase tracking-[0.3em] text-zinc-500">
            Details
          </span>
        </div>
      </div>
    </Link>
  );
}

export function TitleCardSkeleton() {
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-3xl border border-zinc-900 bg-gradient-to-b from-zinc-900/80 via-black/90 to-zinc-950/90">
      <div className="relative overflow-hidden">
        <div className="aspect-[2/3] w-full animate-pulse bg-zinc-900/80" />
      </div>
      <div className="flex flex-1 flex-col justify-between gap-2 px-3 pb-3 pt-2 sm:px-4 sm:pb-4 sm:pt-3">
        <div className="space-y-2">
          <div className="h-3 w-3/4 rounded bg-zinc-800" />
          <div className="h-2 w-1/2 rounded bg-zinc-900" />
          <div className="h-2 w-full rounded bg-zinc-900" />
        </div>
        <div className="mt-1 flex items-center justify-between gap-2">
          <div className="h-7 w-20 rounded-full bg-zinc-900" />
          <div className="h-2 w-12 rounded bg-zinc-900" />
        </div>
      </div>
    </div>
  );
}
