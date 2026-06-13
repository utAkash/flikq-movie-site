import { useEffect, useRef, useState } from "react";
import { HorizontalRail } from "@/components/sections/HorizontalRail";
import { discoverMovies, discoverTv, type TmdbPaginatedResponse, type TmdbTitle } from "@/services/tmdb";

interface SectionState {
  items: (TmdbTitle & { media_type?: string })[];
  loading: boolean;
  error: string | null;
}

function createInitial(): SectionState {
  return { items: [], loading: true, error: null };
}

export function AnimePage() {
  const [trendingSeries, setTrendingSeries] = useState<SectionState>(createInitial);
  const [animeMovies, setAnimeMovies] = useState<SectionState>(createInitial);
  const [shonen, setShonen] = useState<SectionState>(createInitial);
  const [sliceOfLife, setSliceOfLife] = useState<SectionState>(createInitial);
  const [fantasy, setFantasy] = useState<SectionState>(createInitial);

  const usedIdsRef = useRef<Set<number>>(new Set());

  const takeUnique = (source: TmdbPaginatedResponse<TmdbTitle>, limit: number, mediaType: "movie" | "tv"): (TmdbTitle & { media_type?: string })[] => {
    const used = usedIdsRef.current;
    const unique: (TmdbTitle & { media_type?: string })[] = [];
    for (const item of source.results) {
      if (used.has(item.id)) continue;
      used.add(item.id);
      unique.push({ ...item, media_type: mediaType });
      if (unique.length >= limit) break;
    }
    return unique;
  };

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await discoverTv({ with_genres: "16", with_original_language: "ja", sort_by: "popularity.desc" });
        if (cancelled) return;
        setTrendingSeries({ items: takeUnique(res, 20, "tv"), loading: false, error: null });
      } catch (err) { if (!cancelled) setTrendingSeries({ items: [], loading: false, error: err instanceof Error ? err.message : "Failed" }); }
    }
    void load();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await discoverMovies({ with_genres: "16", with_original_language: "ja", sort_by: "popularity.desc" });
        if (cancelled) return;
        setAnimeMovies({ items: takeUnique(res, 20, "movie"), loading: false, error: null });
      } catch (err) { if (!cancelled) setAnimeMovies({ items: [], loading: false, error: err instanceof Error ? err.message : "Failed" }); }
    }
    void load();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await discoverTv({ with_genres: "16,28", with_original_language: "ja", sort_by: "popularity.desc" });
        if (cancelled) return;
        setShonen({ items: takeUnique(res, 20, "tv"), loading: false, error: null });
      } catch (err) { if (!cancelled) setShonen({ items: [], loading: false, error: err instanceof Error ? err.message : "Failed" }); }
    }
    void load();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await discoverTv({ with_genres: "16,35,18", with_original_language: "ja", sort_by: "vote_average.desc", "vote_count.gte": 30 });
        if (cancelled) return;
        setSliceOfLife({ items: takeUnique(res, 20, "tv"), loading: false, error: null });
      } catch (err) { if (!cancelled) setSliceOfLife({ items: [], loading: false, error: err instanceof Error ? err.message : "Failed" }); }
    }
    void load();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await discoverTv({ with_genres: "16,14,12", with_original_language: "ja", sort_by: "popularity.desc" });
        if (cancelled) return;
        setFantasy({ items: takeUnique(res, 20, "tv"), loading: false, error: null });
      } catch (err) { if (!cancelled) setFantasy({ items: [], loading: false, error: err instanceof Error ? err.message : "Failed" }); }
    }
    void load();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flikq-container space-y-6">
      <section className="space-y-2 pt-2 sm:pt-3">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-300/90">Anime Discovery</p>
        <h1 className="text-xl font-semibold tracking-tight text-zinc-50 sm:text-2xl">Curated anime series and films for every mood.</h1>
        <p className="max-w-2xl text-xs text-zinc-400 sm:text-sm">From shonen action to slice-of-life comfort, explore anime-only picks.</p>
      </section>
      <section className="space-y-5 pb-6">
        <HorizontalRail title="Trending Anime Series" subtitle="Series anime fans are talking about right now." items={trendingSeries.items} loading={trendingSeries.loading} error={trendingSeries.error} />
        <HorizontalRail title="Anime Movies" subtitle="Feature-length anime experiences." items={animeMovies.items} loading={animeMovies.loading} error={animeMovies.error} />
        <HorizontalRail title="Shonen Action" subtitle="High-energy battles and iconic rivalries." items={shonen.items} loading={shonen.loading} error={shonen.error} />
        <HorizontalRail title="Slice of Life" subtitle="Cozy, character-driven stories." items={sliceOfLife.items} loading={sliceOfLife.loading} error={sliceOfLife.error} />
        <HorizontalRail title="Fantasy Worlds" subtitle="Isekai journeys and magical adventures." items={fantasy.items} loading={fantasy.loading} error={fantasy.error} />
      </section>
    </div>
  );
}
