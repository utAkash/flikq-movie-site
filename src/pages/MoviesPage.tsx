import { useEffect, useRef, useState } from "react";
import { HorizontalRail } from "@/components/sections/HorizontalRail";
import { discoverMovies, fetchTrending, type TmdbPaginatedResponse, type TmdbTitle } from "@/services/tmdb";

interface SectionState {
  items: (TmdbTitle & { media_type?: string })[];
  loading: boolean;
  error: string | null;
}

function createInitial(): SectionState {
  return { items: [], loading: true, error: null };
}

export function MoviesPage() {
  const [trending, setTrending] = useState<SectionState>(createInitial);
  const [bollywood, setBollywood] = useState<SectionState>(createInitial);
  const [hollywood, setHollywood] = useState<SectionState>(createInitial);
  const [romantic, setRomantic] = useState<SectionState>(createInitial);
  const [marvel, setMarvel] = useState<SectionState>(createInitial);
  const [action, setAction] = useState<SectionState>(createInitial);
  const [scifi, setScifi] = useState<SectionState>(createInitial);
  const [space, setSpace] = useState<SectionState>(createInitial);

  const usedIdsRef = useRef<Set<number>>(new Set());

  const takeUnique = (source: TmdbPaginatedResponse<TmdbTitle>, limit: number): (TmdbTitle & { media_type?: string })[] => {
    const used = usedIdsRef.current;
    const unique: (TmdbTitle & { media_type?: string })[] = [];
    for (const item of source.results) {
      if (used.has(item.id)) continue;
      used.add(item.id);
      unique.push({ ...item, media_type: "movie" });
      if (unique.length >= limit) break;
    }
    return unique;
  };

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetchTrending("movie", "day");
        if (cancelled) return;
        setTrending({ items: takeUnique(res, 20), loading: false, error: null });
      } catch (err) { if (!cancelled) setTrending({ items: [], loading: false, error: err instanceof Error ? err.message : "Failed" }); }
    }
    void load();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await discoverMovies({ sort_by: "popularity.desc", with_original_language: "hi", region: "IN" });
        if (cancelled) return;
        setBollywood({ items: takeUnique(res, 20), loading: false, error: null });
      } catch (err) { if (!cancelled) setBollywood({ items: [], loading: false, error: err instanceof Error ? err.message : "Failed" }); }
    }
    void load();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await discoverMovies({ sort_by: "popularity.desc", with_original_language: "en", region: "US" });
        if (cancelled) return;
        setHollywood({ items: takeUnique(res, 20), loading: false, error: null });
      } catch (err) { if (!cancelled) setHollywood({ items: [], loading: false, error: err instanceof Error ? err.message : "Failed" }); }
    }
    void load();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await discoverMovies({ sort_by: "popularity.desc", with_genres: "10749,35", "vote_count.gte": 80 });
        if (cancelled) return;
        setRomantic({ items: takeUnique(res, 20), loading: false, error: null });
      } catch (err) { if (!cancelled) setRomantic({ items: [], loading: false, error: err instanceof Error ? err.message : "Failed" }); }
    }
    void load();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await discoverMovies({ sort_by: "popularity.desc", with_companies: "420" });
        if (cancelled) return;
        setMarvel({ items: takeUnique(res, 20), loading: false, error: null });
      } catch (err) { if (!cancelled) setMarvel({ items: [], loading: false, error: err instanceof Error ? err.message : "Failed" }); }
    }
    void load();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await discoverMovies({ sort_by: "popularity.desc", with_genres: "28", "vote_count.gte": 100 });
        if (cancelled) return;
        setAction({ items: takeUnique(res, 20), loading: false, error: null });
      } catch (err) { if (!cancelled) setAction({ items: [], loading: false, error: err instanceof Error ? err.message : "Failed" }); }
    }
    void load();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await discoverMovies({ sort_by: "popularity.desc", with_genres: "878", "vote_count.gte": 80 });
        if (cancelled) return;
        setScifi({ items: takeUnique(res, 20), loading: false, error: null });
      } catch (err) { if (!cancelled) setScifi({ items: [], loading: false, error: err instanceof Error ? err.message : "Failed" }); }
    }
    void load();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await discoverMovies({ sort_by: "popularity.desc", with_genres: "12,878", "vote_count.gte": 50 });
        if (cancelled) return;
        setSpace({ items: takeUnique(res, 20), loading: false, error: null });
      } catch (err) { if (!cancelled) setSpace({ items: [], loading: false, error: err instanceof Error ? err.message : "Failed" }); }
    }
    void load();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flikq-container space-y-6">
      <section className="space-y-2 pt-2 sm:pt-3">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-300/90">Movies Discovery</p>
        <h1 className="text-xl font-semibold tracking-tight text-zinc-50 sm:text-2xl">Curated cinema · Hollywood, Bollywood, and beyond.</h1>
        <p className="max-w-2xl text-xs text-zinc-400 sm:text-sm">From trending tonight to Hindi-language Bollywood favorites, Flikq surfaces the perfect movie for every mood.</p>
      </section>
      <section className="space-y-5 pb-6">
        <HorizontalRail title="Trending Movies" subtitle="Movies audiences can't stop streaming right now." items={trending.items} loading={trending.loading} error={trending.error} />
        <HorizontalRail title="Bollywood Spotlight (Hindi)" subtitle="Hindi-language blockbusters and hidden gems." items={bollywood.items} loading={bollywood.loading} error={bollywood.error} />
        <HorizontalRail title="Hollywood Highlights" subtitle="The biggest English-language releases from Hollywood." items={hollywood.items} loading={hollywood.loading} error={hollywood.error} />
        <HorizontalRail title="Romantic Evenings" subtitle="Rom-coms and heartfelt love stories." items={romantic.items} loading={romantic.loading} error={romantic.error} />
        <HorizontalRail title="Marvel Universe" subtitle="Superhero sagas from Marvel Studios." items={marvel.items} loading={marvel.loading} error={marvel.error} />
        <HorizontalRail title="Action Rush" subtitle="Explosions, car chases, and pure adrenaline." items={action.items} loading={action.loading} error={action.error} />
        <HorizontalRail title="Sci-Fi Worlds" subtitle="Bold science fiction exploring future tech." items={scifi.items} loading={scifi.loading} error={scifi.error} />
        <HorizontalRail title="Space Adventures" subtitle="Cosmic journeys and interstellar epics." items={space.items} loading={space.loading} error={space.error} />
      </section>
    </div>
  );
}
