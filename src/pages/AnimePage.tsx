import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { cn } from "@/utils/cn";
import {
  getTopAnime,
  getAiringAnime,
  getUpcomingAnime,
  getAnimeByType,
  getAnimeByGenre,
  convertJikanToTmdb,
  getAnimeTitle,
  ANIME_GENRES,
  type AnimeAsTmdbTitle,
  type JikanAnime,
} from "@/services/jikan";
import type { TmdbTitle } from "@/services/tmdb";
import { useWatchlist } from "@/context/WatchlistContext";

interface SectionState {
  items: (TmdbTitle & { media_type?: string; _jikan?: JikanAnime })[];
  loading: boolean;
  error: string | null;
}

function createInitial(): SectionState {
  return { items: [], loading: true, error: null };
}

export function AnimePage() {
  const navigate = useNavigate();
  const { addToWatchlist, removeFromWatchlist, isInWatchlist } = useWatchlist();
  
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
    jikanList: JikanAnime[],
    limit: number
  ): (TmdbTitle & { media_type?: string; _jikan?: JikanAnime })[] => {
    const used = usedIdsRef.current;
    const unique: (TmdbTitle & { media_type?: string; _jikan?: JikanAnime })[] = [];
    for (let i = 0; i < animeList.length; i++) {
      const anime = animeList[i];
      if (used.has(anime.id)) continue;
      used.add(anime.id);
      unique.push({ ...anime, _jikan: jikanList[i] } as unknown as TmdbTitle & { media_type?: string; _jikan?: JikanAnime });
      if (unique.length >= limit) break;
    }
    return unique;
  };

  const loadSection = async (
    setter: React.Dispatch<React.SetStateAction<SectionState>>,
    fetchFn: () => Promise<{ data: JikanAnime[] }>
  ) => {
    try {
      const res = await fetchFn();
      const converted = res.data.map(convertJikanToTmdb);
      setter({ items: takeUnique(converted, res.data, 24), loading: false, error: null });
    } catch (err) {
      setter({
        items: [],
        loading: false,
        error: err instanceof Error ? err.message : "Failed to load",
      });
    }
  };

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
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

  // 🎯 SIMPLE: Navigate to dedicated anime detail page
  const handleAnimeClick = (anime: JikanAnime) => {
    navigate(`/anime/${anime.mal_id}`);
  };

  const handleToggleWatchlist = (e: React.MouseEvent, jikanAnime: JikanAnime, anime: AnimeAsTmdbTitle) => {
    e.preventDefault();
    e.stopPropagation();
    
    const alreadyIn = isInWatchlist(anime.id, anime.media_type as "movie" | "tv");
    
    if (alreadyIn) {
      removeFromWatchlist(anime.id, anime.media_type as "movie" | "tv");
    } else {
      addToWatchlist({
        id: anime.id,
        mediaType: anime.media_type as "movie" | "tv",
        title: getAnimeTitle(jikanAnime),
        overview: anime.overview,
        posterPath: anime.poster_path,
        backdropPath: anime.backdrop_path,
        year: jikanAnime.year ? String(jikanAnime.year) : undefined,
        rating: anime.vote_average,
        genres: jikanAnime.genres?.map(g => g.name) || [],
        originalLanguage: "ja",
        contentLabel: "Anime",
      });
    }
  };

  const renderAnimeSection = (
    sectionTitle: string,
    subtitle: string,
    state: SectionState
  ) => {
    const showSkeletons = state.loading && state.items.length === 0;

    return (
      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-2 px-1">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-[0.28em] text-zinc-300 sm:text-[13px]">
              {sectionTitle}
            </h2>
            <p className="mt-1 text-xs text-zinc-500">{subtitle}</p>
          </div>
        </div>

        <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-1 pt-1 flikq-scrollbar">
          {showSkeletons &&
            Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="w-40 flex-shrink-0 sm:w-44 md:w-48 lg:w-52">
                <div className="flex h-full flex-col overflow-hidden rounded-3xl border border-zinc-900 bg-gradient-to-b from-zinc-900/80 via-black/90 to-zinc-950/90">
                  <div className="aspect-[2/3] w-full animate-pulse bg-zinc-900/80" />
                </div>
              </div>
            ))}

          {!showSkeletons && state.items.length > 0 &&
            state.items.map((item) => {
              const jikanAnime = item._jikan;
              if (!jikanAnime) return null;

              const anime = item as AnimeAsTmdbTitle;
              const inWatchlist = isInWatchlist(anime.id, anime.media_type as "movie" | "tv");
              const isMovie = anime.animeType?.toLowerCase() === "movie";
              const rating = anime.vote_average ? Math.round(anime.vote_average * 10) / 10 : undefined;
              const year = jikanAnime.year || jikanAnime.aired?.from?.slice(0, 4);

              return (
                <div key={`${anime.id}-anime`} className="w-40 flex-shrink-0 sm:w-44 md:w-48 lg:w-52">
                  <button
                    type="button"
                    onClick={() => handleAnimeClick(jikanAnime)}
                    className={cn(
                      "group relative flex h-full w-full flex-col overflow-hidden rounded-3xl border border-zinc-900 bg-gradient-to-b from-zinc-900/80 via-black/90 to-zinc-950/90 text-left transition-transform duration-300",
                      "shadow-[0_0_35px_rgba(0,0,0,0.9)]",
                      "hover:-translate-y-1 hover:border-indigo-400/80 hover:shadow-[0_0_40px_rgba(99,102,241,0.7)]"
                    )}
                  >
                    <div className="relative overflow-hidden">
                      <div className="aspect-[2/3] w-full bg-zinc-900/80">
                        {anime.poster_path ? (
                          <img
                            src={anime.poster_path}
                            alt={getAnimeTitle(jikanAnime)}
                            loading="lazy"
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
                          <span className="inline-flex items-center gap-1 rounded-full border border-indigo-300/70 bg-indigo-500/90 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-indigo-50 shadow-[0_0_15px_rgba(0,0,0,0.8)]">
                            <span className="h-1.5 w-1.5 rounded-full bg-black/40" />
                            {isMovie ? "Anime Movie" : "Anime"}
                          </span>
                          {year && (
                            <span className="inline-flex items-center rounded-full bg-black/70 px-1.5 py-0.5 text-[10px] text-zinc-200">
                              {year}
                            </span>
                          )}
                        </div>
                        {rating && rating > 0 && (
                          <span className="inline-flex items-center rounded-full bg-black/75 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                            ★ {rating}
                          </span>
                        )}
                      </div>

                      {/* Play button overlay on hover */}
                      <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-indigo-600 shadow-[0_0_25px_rgba(99,102,241,0.9)]">
                          <svg className="ml-1 h-6 w-6 text-white" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M8 5v14l11-7z" />
                          </svg>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col justify-between gap-2 px-3 pb-3 pt-2 sm:px-4 sm:pb-4 sm:pt-3">
                      <div className="space-y-1">
                        <h3 className="line-clamp-1 text-sm font-semibold text-zinc-50 sm:text-base">
                          {getAnimeTitle(jikanAnime)}
                        </h3>
                        {jikanAnime.genres && jikanAnime.genres.length > 0 && (
                          <p className="line-clamp-1 text-[11px] text-zinc-400">
                            {jikanAnime.genres.slice(0, 3).map(g => g.name).join(" • ")}
                          </p>
                        )}
                        {jikanAnime.synopsis && (
                          <p className="line-clamp-2 text-[11px] text-zinc-500">
                            {jikanAnime.synopsis}
                          </p>
                        )}
                        {jikanAnime.episodes && !isMovie && (
                          <p className="text-[10px] text-indigo-400/80">
                            📺 {jikanAnime.episodes} episodes
                          </p>
                        )}
                      </div>

                      <div className="mt-1 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={(e) => handleToggleWatchlist(e, jikanAnime, anime)}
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
                        <span className="text-[10px] uppercase tracking-[0.3em] text-indigo-400">
                          Watch →
                        </span>
                      </div>
                    </div>
                  </button>
                </div>
              );
            })}

          {!state.loading && !state.error && state.items.length === 0 && (
            <div className="px-2 py-4 text-xs text-zinc-500">
              No titles found for this section right now.
            </div>
          )}

          {state.error && (
            <div className="px-2 py-4 text-xs text-red-400">{state.error}</div>
          )}
        </div>
      </section>
    );
  };

  return (
    <div className="flikq-container space-y-6">
      <section className="space-y-2 pt-2 sm:pt-3">
        <div className="flex items-center gap-3">
          <span className="text-3xl">🍿</span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-indigo-300/90">
              Anime Discovery • Powered by MyAnimeList
            </p>
            <h1 className="text-xl font-semibold tracking-tight text-zinc-50 sm:text-2xl">
              Discover thousands of anime series and films.
            </h1>
          </div>
        </div>
        <p className="max-w-2xl text-xs text-zinc-400 sm:text-sm">
          From legendary shounen to cozy slice-of-life, browse the complete anime universe.
          Click any anime to watch with sub/dub support!
        </p>
      </section>

      {/* Info banner */}
      <section className="rounded-2xl border border-indigo-400/30 bg-indigo-950/20 p-3 sm:p-4">
        <p className="text-xs text-indigo-200">
          🎬 <strong>NEW:</strong> Click any anime for full episode streaming with Sub/Dub selection, powered by HiAnime & Zoro sources!
        </p>
      </section>

      <section className="space-y-5 pb-6">
        {renderAnimeSection(
          "🏆 Top Rated Anime",
          "The highest-rated anime of all time from the MyAnimeList community.",
          topAnime
        )}
        {renderAnimeSection(
          "📺 Currently Airing",
          "New episodes airing this season - stay up to date!",
          airing
        )}
        {renderAnimeSection(
          "🔥 Upcoming Anime",
          "Get hyped for these upcoming anime releases.",
          upcoming
        )}
        {renderAnimeSection(
          "🎬 Anime Movies",
          "Feature-length anime films - from Ghibli to Makoto Shinkai masterpieces.",
          animeMovies
        )}
        {renderAnimeSection(
          "💖 Romance & Drama",
          "Heart-touching love stories and emotional journeys.",
          romance
        )}
        {renderAnimeSection(
          "⚔️ Action & Battle",
          "Epic battles, martial arts, and non-stop action.",
          action
        )}
        {renderAnimeSection(
          "🌀 Isekai Adventures",
          "Reincarnation, other worlds, and being transported to fantasy realms.",
          isekai
        )}
        {renderAnimeSection(
          "🌟 Fantasy Worlds",
          "Magical adventures in extraordinary worlds.",
          fantasy
        )}
        {renderAnimeSection(
          "☕ Slice of Life",
          "Cozy, everyday stories with relatable characters.",
          sliceOfLife
        )}
        {renderAnimeSection(
          "👻 Horror & Thriller",
          "Spine-chilling horror and psychological thrillers.",
          horror
        )}
        {renderAnimeSection(
          "🔥 Shounen Legends",
          "Iconic shounen anime - power-ups, friendship, and epic quests.",
          shounen
        )}
      </section>

      <section className="rounded-2xl border border-indigo-400/30 bg-black/60 p-4 text-center sm:p-6">
        <p className="text-xs text-zinc-400 sm:text-sm">
          🍿 Anime data powered by{" "}
          <a
            href="https://jikan.moe"
            target="_blank"
            rel="noreferrer"
            className="text-indigo-400 hover:text-indigo-300 underline"
          >
            Jikan API (MyAnimeList)
          </a>
          {" "}• Streaming via{" "}
          <a
            href="https://consumet.org"
            target="_blank"
            rel="noreferrer"
            className="text-indigo-400 hover:text-indigo-300 underline"
          >
            Consumet
          </a>
          {" "}• Free & Legal Data
        </p>
      </section>
    </div>
  );
}
