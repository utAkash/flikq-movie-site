import { useEffect, useRef, useState } from "react";
import { HeroCarousel } from "@/components/sections/HeroCarousel";
import { HorizontalRail } from "@/components/sections/HorizontalRail";
import { AiMoodRecs } from "@/components/sections/AiMoodRecs";
import { CategoryTabs } from "@/components/sections/CategoryTabs";
import {
  discoverMovies,
  discoverTv,
  fetchNowPlayingMovies,
  fetchTrending,
  type TmdbPaginatedResponse,
  type TmdbTitle,
} from "@/services/tmdb";
import { useWatchlist } from "@/context/WatchlistContext";

interface SectionState {
  items: (TmdbTitle & { media_type?: string })[];
  loading: boolean;
  error: string | null;
}

function createInitialSectionState(): SectionState {
  return { items: [], loading: true, error: null };
}

export function HomePage() {
  const [trendingTonight, setTrendingTonight] = useState<SectionState>(createInitialSectionState);
  const [mostWatched, setMostWatched] = useState<SectionState>(createInitialSectionState);
  const [hiddenGems, setHiddenGems] = useState<SectionState>(createInitialSectionState);
  const [newReleases, setNewReleases] = useState<SectionState>(createInitialSectionState);
  const [inCinemas, setInCinemas] = useState<SectionState>(createInitialSectionState);
  const [anime, setAnime] = useState<SectionState>(createInitialSectionState);
  const [cartoons, setCartoons] = useState<SectionState>(createInitialSectionState);
  const [kDrama, setKDrama] = useState<SectionState>(createInitialSectionState);
  const [webSeries, setWebSeries] = useState<SectionState>(createInitialSectionState);

  const usedIdsRef = useRef<Set<number>>(new Set());
  const { recentlyViewed } = useWatchlist();

  const takeUnique = (
    source: TmdbPaginatedResponse<TmdbTitle>,
    limit: number,
    filter?: (item: TmdbTitle) => boolean
  ): (TmdbTitle & { media_type?: string })[] => {
    const used = usedIdsRef.current;
    const unique: (TmdbTitle & { media_type?: string })[] = [];
    for (const item of source.results) {
      if (filter && !filter(item)) continue;
      if (used.has(item.id)) continue;
      used.add(item.id);
      unique.push(item as TmdbTitle & { media_type?: string });
      if (unique.length >= limit) break;
    }
    return unique;
  };

  useEffect(() => {
    let cancelled = false;
    async function loadTrendingTonight() {
      try {
        const res = await fetchTrending("all", "day");
        if (cancelled) return;
        setTrendingTonight({ items: takeUnique(res, 20), loading: false, error: null });
      } catch (err) {
        if (cancelled) return;
        setTrendingTonight({ items: [], loading: false, error: err instanceof Error ? err.message : "Failed" });
      }
    }
    void loadTrendingTonight();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadMostWatched() {
      try {
        const res = await fetchTrending("all", "week");
        if (cancelled) return;
        setMostWatched({ items: takeUnique(res, 20), loading: false, error: null });
      } catch (err) {
        if (cancelled) return;
        setMostWatched({ items: [], loading: false, error: err instanceof Error ? err.message : "Failed" });
      }
    }
    void loadMostWatched();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadHiddenGems() {
      try {
        const res = await discoverMovies({
          sort_by: "vote_average.desc",
          "vote_count.gte": 100,
          "vote_count.lte": 1000,
          with_original_language: "en",
        });
        if (cancelled) return;
        setHiddenGems({ items: takeUnique(res, 20), loading: false, error: null });
      } catch (err) {
        if (cancelled) return;
        setHiddenGems({ items: [], loading: false, error: err instanceof Error ? err.message : "Failed" });
      }
    }
    void loadHiddenGems();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadNewReleases() {
      try {
        const today = new Date();
        const past = new Date();
        past.setDate(today.getDate() - 45);
        const fmt = (d: Date) => d.toISOString().slice(0, 10);
        const res = await discoverMovies({
          sort_by: "primary_release_date.desc",
          "primary_release_date.lte": fmt(today),
          "primary_release_date.gte": fmt(past),
          region: "US",
        });
        if (cancelled) return;
        setNewReleases({ items: takeUnique(res, 20), loading: false, error: null });
      } catch (err) {
        if (cancelled) return;
        setNewReleases({ items: [], loading: false, error: err instanceof Error ? err.message : "Failed" });
      }
    }
    void loadNewReleases();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadInCinemas() {
      try {
        const res = await fetchNowPlayingMovies({ region: "US" });
        if (cancelled) return;
        setInCinemas({ items: takeUnique(res, 20), loading: false, error: null });
      } catch (err) {
        if (cancelled) return;
        setInCinemas({ items: [], loading: false, error: err instanceof Error ? err.message : "Failed" });
      }
    }
    void loadInCinemas();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadAnime() {
      try {
        const res = await discoverTv({
          with_genres: "16",
          with_original_language: "ja",
          sort_by: "popularity.desc",
        });
        if (cancelled) return;
        setAnime({ items: takeUnique(res, 20), loading: false, error: null });
      } catch (err) {
        if (cancelled) return;
        setAnime({ items: [], loading: false, error: err instanceof Error ? err.message : "Failed" });
      }
    }
    void loadAnime();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadCartoons() {
      try {
        const res = await discoverTv({
          with_genres: "16",
          sort_by: "vote_average.desc",
          "vote_count.gte": 80,
          with_original_language: "en",
        });
        if (cancelled) return;
        setCartoons({ items: takeUnique(res, 20), loading: false, error: null });
      } catch (err) {
        if (cancelled) return;
        setCartoons({ items: [], loading: false, error: err instanceof Error ? err.message : "Failed" });
      }
    }
    void loadCartoons();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadKDrama() {
      try {
        const res = await discoverTv({
          with_original_language: "ko",
          sort_by: "popularity.desc",
        });
        if (cancelled) return;
        setKDrama({ items: takeUnique(res, 20), loading: false, error: null });
      } catch (err) {
        if (cancelled) return;
        setKDrama({ items: [], loading: false, error: err instanceof Error ? err.message : "Failed" });
      }
    }
    void loadKDrama();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadWebSeries() {
      try {
        const res = await discoverTv({
          sort_by: "popularity.desc",
          "vote_count.gte": 50,
        });
        if (cancelled) return;
        setWebSeries({ items: takeUnique(res, 20), loading: false, error: null });
      } catch (err) {
        if (cancelled) return;
        setWebSeries({ items: [], loading: false, error: err instanceof Error ? err.message : "Failed" });
      }
    }
    void loadWebSeries();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const recentAsTitles: (TmdbTitle & { media_type?: string })[] = recentlyViewed.map((r) => ({
    id: r.id,
    media_type: r.mediaType,
    title: r.title,
    overview: r.overview,
    poster_path: r.posterPath ?? undefined,
    backdrop_path: r.backdropPath ?? undefined,
    vote_average: r.rating,
    original_language: r.originalLanguage,
  }));

  return (
    <div className="space-y-8">
      <HeroCarousel />

      <section className="flikq-container space-y-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-300/90">
            Smart Discovery
          </p>
          <h2 className="text-lg font-semibold tracking-tight text-zinc-50 sm:text-xl">
            Tonight's most bingeable finds, curated by Flikq.
          </h2>
          <p className="max-w-2xl text-xs text-zinc-400 sm:text-sm">
            Discover trending hits, hidden gems, anime, K-dramas, web series, and more — with instant visibility on
            where to watch legally.
          </p>
        </div>

        <div className="space-y-5">
          <HorizontalRail title="Trending Tonight" subtitle="Real-time buzz across movies, shows, and anime." items={trendingTonight.items} loading={trendingTonight.loading} error={trendingTonight.error} />
          <HorizontalRail title="Most Watched This Week" subtitle="The internet's current obsessions and comfort rewatches." items={mostWatched.items} loading={mostWatched.loading} error={mostWatched.error} />
          <HorizontalRail title="Hidden Gems" subtitle="Underrated, highly rated titles you might have missed." items={hiddenGems.items} loading={hiddenGems.loading} error={hiddenGems.error} />
          <HorizontalRail title="New Releases" subtitle="Fresh arrivals and new drops from the last few weeks." items={newReleases.items} loading={newReleases.loading} error={newReleases.error} />
          <HorizontalRail title="Trending in Cinemas" subtitle="Currently lighting up the big screen." items={inCinemas.items} loading={inCinemas.loading} error={inCinemas.error} />
          <HorizontalRail title="Anime Spotlight" subtitle="Anime series and films anime fans are loving right now." items={anime.items} loading={anime.loading} error={anime.error} />
          <HorizontalRail title="Cartoon Classics" subtitle="Animation nostalgia and evergreen favorites." items={cartoons.items} loading={cartoons.loading} error={cartoons.error} />
          <HorizontalRail title="K-Drama Trending" subtitle="Heart-racing romances and twisty thrillers from Korea." items={kDrama.items} loading={kDrama.loading} error={kDrama.error} />
          <HorizontalRail title="Web Series Picks" subtitle="Streaming-native stories built for binge-watching." items={webSeries.items} loading={webSeries.loading} error={webSeries.error} />
        </div>
      </section>

      <AiMoodRecs />

      <CategoryTabs />

      {recentAsTitles.length > 0 && (
        <section className="flikq-container space-y-3 pb-4">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-zinc-400">
                Recently Viewed
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Pick up where you left off across movies, shows, anime, and dramas.
              </p>
            </div>
          </div>
          <HorizontalRail title="" items={recentAsTitles} loading={false} error={null} />
        </section>
      )}
    </div>
  );
}
