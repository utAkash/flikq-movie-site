import { useEffect, useRef, useState } from "react";
import { HorizontalRail } from "@/components/sections/HorizontalRail";
import { discoverTv, fetchTrending, type TmdbPaginatedResponse, type TmdbTitle } from "@/services/tmdb";

interface SectionState {
  items: (TmdbTitle & { media_type?: string })[];
  loading: boolean;
  error: string | null;
}

function createInitial(): SectionState {
  return { items: [], loading: true, error: null };
}

export function WebSeriesPage() {
  const [trending, setTrending] = useState<SectionState>(createInitial);
  const [kDrama, setKDrama] = useState<SectionState>(createInitial);
  const [cDrama, setCDrama] = useState<SectionState>(createInitial);
  const [hollywood, setHollywood] = useState<SectionState>(createInitial);
  const [bollywood, setBollywood] = useState<SectionState>(createInitial);

  const usedIdsRef = useRef<Set<number>>(new Set());

  const takeUnique = (source: TmdbPaginatedResponse<TmdbTitle>, limit: number): (TmdbTitle & { media_type?: string })[] => {
    const used = usedIdsRef.current;
    const unique: (TmdbTitle & { media_type?: string })[] = [];
    for (const item of source.results) {
      if (used.has(item.id)) continue;
      used.add(item.id);
      unique.push({ ...item, media_type: "tv" });
      if (unique.length >= limit) break;
    }
    return unique;
  };

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetchTrending("tv", "day");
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
        const res = await discoverTv({ with_original_language: "ko", sort_by: "popularity.desc" });
        if (cancelled) return;
        setKDrama({ items: takeUnique(res, 20), loading: false, error: null });
      } catch (err) { if (!cancelled) setKDrama({ items: [], loading: false, error: err instanceof Error ? err.message : "Failed" }); }
    }
    void load();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await discoverTv({ with_original_language: "zh", sort_by: "popularity.desc" });
        if (cancelled) return;
        setCDrama({ items: takeUnique(res, 20), loading: false, error: null });
      } catch (err) { if (!cancelled) setCDrama({ items: [], loading: false, error: err instanceof Error ? err.message : "Failed" }); }
    }
    void load();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await discoverTv({ with_original_language: "en", sort_by: "popularity.desc" } as Record<string, string>);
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
        const res = await discoverTv({ with_original_language: "hi", sort_by: "popularity.desc" });
        if (cancelled) return;
        setBollywood({ items: takeUnique(res, 20), loading: false, error: null });
      } catch (err) { if (!cancelled) setBollywood({ items: [], loading: false, error: err instanceof Error ? err.message : "Failed" }); }
    }
    void load();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flikq-container space-y-6">
      <section className="space-y-2 pt-2 sm:pt-3">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-300/90">Web Series Discovery</p>
        <h1 className="text-xl font-semibold tracking-tight text-zinc-50 sm:text-2xl">Trending web series, K-dramas, C-dramas, and more.</h1>
        <p className="max-w-2xl text-xs text-zinc-400 sm:text-sm">Explore global web series with instant legal availability.</p>
      </section>
      <section className="space-y-5 pb-6">
        <HorizontalRail title="Trending Web Series" subtitle="Series viewers are bingeing across platforms." items={trending.items} loading={trending.loading} error={trending.error} />
        <HorizontalRail title="K-Drama Spotlight" subtitle="Romances, thrillers, and slice-of-life Korean dramas." items={kDrama.items} loading={kDrama.loading} error={kDrama.error} />
        <HorizontalRail title="C-Drama Spotlight" subtitle="Chinese dramas with rich stories and lush visuals." items={cDrama.items} loading={cDrama.loading} error={cDrama.error} />
        <HorizontalRail title="Hollywood Series" subtitle="English-language web and TV originals from the US." items={hollywood.items} loading={hollywood.loading} error={hollywood.error} />
        <HorizontalRail title="Bollywood Web Originals (Hindi)" subtitle="Hindi-language web series and dramas." items={bollywood.items} loading={bollywood.loading} error={bollywood.error} />
      </section>
    </div>
  );
}
