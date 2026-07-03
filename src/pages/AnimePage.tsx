import { useEffect, useRef, useState } from "react";
import { HorizontalRail } from "@/components/sections/HorizontalRail";
import {
  getTopAnime,
  getAiringAnime,
  getUpcomingAnime,
  getAnimeByType,
  getAnimeByGenre,
  convertJikanToTmdb,
  ANIME_GENRES,
  type AnimeAsTmdbTitle,
} from "@/services/jikan";
import type { TmdbTitle } from "@/services/tmdb";

interface SectionState {
  items: (TmdbTitle & { media_type?: string })[];
  loading: boolean;
  error: string | null;
}

function createInitial(): SectionState {
  return { items: [], loading: true, error: null };
}

export function AnimePage() {
  const [topAnime, setTopAnime] = useState<SectionState>(createInitial);
  const [airing, setAiring] = useState<SectionState>(createInitial);
  const [upcoming, setUpcoming] = useState<SectionState>(createInitial);
  const [animeMovies, setAnimeMovies] = useState<SectionState>(createInitial);
  const [romance, setRomance] = useState<SectionState>(createInitial);
  const [action, setAction] = useState<SectionState>(createInitial);
  const [isekai, setIsekai] = useState<SectionState>(createInitial);
  const [fantasy, setFantasy] = useState<SectionState>(createInitial);
  const [sliceOfLife, setSliceOfLife] = useState<SectionState>(createInitial);
  const [horror, setHorror] = useState<SectionState>(createInitial);
  const [shounen, setShounen] = useState<SectionState>(createInitial);

  const usedIdsRef = useRef<Set<number>>(new Set());

  const takeUnique = (
    animeList: AnimeAsTmdbTitle[],
    limit: number
  ): (TmdbTitle & { media_type?: string })[] => {
    const used = usedIdsRef.current;
    const unique: (TmdbTitle & { media_type?: string })[] = [];
    for (const anime of animeList) {
      if (used.has(anime.id)) continue;
      used.add(anime.id);
      unique.push(anime as unknown as TmdbTitle & { media_type?: string });
      if (unique.length >= limit) break;
    }
    return unique;
  };

  // Helper to load a section
  const loadSection = async (
    setter: React.Dispatch<React.SetStateAction<SectionState>>,
    fetchFn: () => Promise<{ data: any[] }>
  ) => {
    try {
      const res = await fetchFn();
      const converted = res.data.map(convertJikanToTmdb);
      setter({ items: takeUnique(converted, 24), loading: false, error: null });
    } catch (err) {
      setter({
        items: [],
        loading: false,
        error: err instanceof Error ? err.message : "Failed to load",
      });
    }
  };

  // Load sections in the SAME ORDER as displayed for better UX
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      // Load in display order
      if (!cancelled) await loadSection(setTopAnime, () => getTopAnime(1));
      if (!cancelled) await loadSection(setAiring, () => getAiringAnime(1));
      if (!cancelled) await loadSection(setUpcoming, () => getUpcomingAnime(1));
      if (!cancelled) await loadSection(setAnimeMovies, () => getAnimeByType("movie", 1));
      if (!cancelled) await loadSection(setRomance, () => getAnimeByGenre(ANIME_GENRES.ROMANCE, 1));
      if (!cancelled) await loadSection(setAction, () => getAnimeByGenre(ANIME_GENRES.ACTION, 1));
      if (!cancelled) await loadSection(setIsekai, () => getAnimeByGenre(ANIME_GENRES.ISEKAI, 1));
      if (!cancelled) await loadSection(setFantasy, () => getAnimeByGenre(ANIME_GENRES.FANTASY, 1));
      if (!cancelled) await loadSection(setSliceOfLife, () => getAnimeByGenre(ANIME_GENRES.SLICE_OF_LIFE, 1));
      if (!cancelled) await loadSection(setHorror, () => getAnimeByGenre(ANIME_GENRES.HORROR, 1));
      if (!cancelled) await loadSection(setShounen, () => getAnimeByGenre(ANIME_GENRES.SHOUNEN, 1));
    };

    void load();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flikq-container space-y-6">
      <section className="space-y-2 pt-2 sm:pt-3">
        <div className="flex items-center gap-3">
          <span className="text-3xl">🍿</span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-300/90">
              Anime Discovery • Powered by MyAnimeList
            </p>
            <h1 className="text-xl font-semibold tracking-tight text-zinc-50 sm:text-2xl">
              Discover thousands of anime series and films.
            </h1>
          </div>
        </div>
        <p className="max-w-2xl text-xs text-zinc-400 sm:text-sm">
          From legendary shounen to cozy slice-of-life, browse the complete anime universe 
          with data from MyAnimeList's massive database. Better coverage than TMDB!
        </p>
      </section>

      <section className="space-y-5 pb-6">
        {/* 1. Top Rated */}
        <HorizontalRail
          title="🏆 Top Rated Anime"
          subtitle="The highest-rated anime of all time from the MyAnimeList community."
          items={topAnime.items}
          loading={topAnime.loading}
          error={topAnime.error}
          fallbackMediaType="tv"
        />

        {/* 2. Currently Airing */}
        <HorizontalRail
          title="📺 Currently Airing"
          subtitle="New episodes airing this season - stay up to date!"
          items={airing.items}
          loading={airing.loading}
          error={airing.error}
          fallbackMediaType="tv"
        />

        {/* 3. Upcoming */}
        <HorizontalRail
          title="🔥 Upcoming Anime"
          subtitle="Get hyped for these upcoming anime releases."
          items={upcoming.items}
          loading={upcoming.loading}
          error={upcoming.error}
          fallbackMediaType="tv"
        />

        {/* 4. Anime Movies */}
        <HorizontalRail
          title="🎬 Anime Movies"
          subtitle="Feature-length anime films - from Ghibli to Makoto Shinkai masterpieces."
          items={animeMovies.items}
          loading={animeMovies.loading}
          error={animeMovies.error}
          fallbackMediaType="movie"
        />

        {/* 5. Romance */}
        <HorizontalRail
          title="💖 Romance & Drama"
          subtitle="Heart-touching love stories and emotional journeys."
          items={romance.items}
          loading={romance.loading}
          error={romance.error}
          fallbackMediaType="tv"
        />

        {/* 6. Action */}
        <HorizontalRail
          title="⚔️ Action & Battle"
          subtitle="Epic battles, martial arts, and non-stop action."
          items={action.items}
          loading={action.loading}
          error={action.error}
          fallbackMediaType="tv"
        />

        {/* 7. Isekai */}
        <HorizontalRail
          title="🌀 Isekai Adventures"
          subtitle="Reincarnation, other worlds, and being transported to fantasy realms."
          items={isekai.items}
          loading={isekai.loading}
          error={isekai.error}
          fallbackMediaType="tv"
        />

        {/* 8. Fantasy */}
        <HorizontalRail
          title="🌟 Fantasy Worlds"
          subtitle="Magical adventures in extraordinary worlds."
          items={fantasy.items}
          loading={fantasy.loading}
          error={fantasy.error}
          fallbackMediaType="tv"
        />

        {/* 9. Slice of Life */}
        <HorizontalRail
          title="☕ Slice of Life"
          subtitle="Cozy, everyday stories with relatable characters."
          items={sliceOfLife.items}
          loading={sliceOfLife.loading}
          error={sliceOfLife.error}
          fallbackMediaType="tv"
        />

        {/* 10. Horror */}
        <HorizontalRail
          title="👻 Horror & Thriller"
          subtitle="Spine-chilling horror and psychological thrillers."
          items={horror.items}
          loading={horror.loading}
          error={horror.error}
          fallbackMediaType="tv"
        />

        {/* 11. Shounen (LAST) */}
        <HorizontalRail
          title="🔥 Shounen Legends"
          subtitle="Iconic shounen anime - power-ups, friendship, and epic quests."
          items={shounen.items}
          loading={shounen.loading}
          error={shounen.error}
          fallbackMediaType="tv"
        />
      </section>

      <section className="rounded-2xl border border-amber-400/30 bg-black/60 p-4 text-center sm:p-6">
        <p className="text-xs text-zinc-400 sm:text-sm">
          🍿 Anime data powered by{" "}
          <a
            href="https://jikan.moe"
            target="_blank"
            rel="noreferrer"
            className="text-amber-400 hover:text-amber-300 underline"
          >
            Jikan API
          </a>{" "}
          (MyAnimeList) • Free & Legal
        </p>
      </section>
    </div>
  );
}
