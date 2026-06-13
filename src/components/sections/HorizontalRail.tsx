import { TitleCard, TitleCardSkeleton } from "@/components/cards/TitleCard";
import { cn } from "@/utils/cn";
import type { MediaType, TmdbTitle } from "@/services/tmdb";

interface HorizontalRailProps {
  title: string;
  subtitle?: string;
  items: (TmdbTitle & { media_type?: string })[];
  fallbackMediaType?: MediaType;
  loading?: boolean;
  error?: string | null;
}

export function HorizontalRail({
  title,
  subtitle,
  items,
  fallbackMediaType = "movie",
  loading,
  error,
}: HorizontalRailProps) {
  const showSkeletons = loading && items.length === 0;

  return (
    <section className="space-y-3">
      <div className="flex items-baseline justify-between gap-2 px-1">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-[0.28em] text-zinc-300 sm:text-[13px]">
            {title}
          </h2>
          {subtitle && <p className="mt-1 text-xs text-zinc-500">{subtitle}</p>}
        </div>
      </div>

      <div
        className={cn(
          "-mx-1 flex gap-3 overflow-x-auto px-1 pb-1 pt-1",
          "flikq-scrollbar",
          "[scrollbar-color:rgba(148,163,184,0.7)_transparent]"
        )}
      >
        {showSkeletons &&
          Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="w-40 flex-shrink-0 sm:w-44 md:w-48 lg:w-52">
              <TitleCardSkeleton />
            </div>
          ))}

        {!showSkeletons && items.length > 0 &&
          items.map((item) => (
            <div
              key={`${item.id}-${item.media_type ?? fallbackMediaType}`}
              className="w-40 flex-shrink-0 sm:w-44 md:w-48 lg:w-52"
            >
              <TitleCard item={item} fallbackMediaType={fallbackMediaType} />
            </div>
          ))}

        {!loading && !error && items.length === 0 && (
          <div className="px-2 py-4 text-xs text-zinc-500">No titles found for this section right now.</div>
        )}

        {error && (
          <div className="px-2 py-4 text-xs text-red-400">{error}</div>
        )}
      </div>
    </section>
  );
}
