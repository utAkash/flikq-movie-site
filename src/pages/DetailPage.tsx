import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  fetchCredits,
  fetchDetail,
  fetchSimilar,
  fetchVideos,
  fetchWatchProviders,
  getBackdropUrl,
  getDisplayTitle,
  getPosterUrl,
  getYear,
  normalizeWatchProviders,
  pickBestTrailer,
  type MediaType,
  type NormalizedProvider,
  type TmdbCastMember,
  type TmdbDetail,
  type TmdbTitle,
} from "@/services/tmdb";
import { getContentLabel, isAnime, isCDrama, isKDrama } from "@/utils/contentTags";
import { useWatchlist } from "@/context/WatchlistContext";
import { TitleCard, TitleCardSkeleton } from "@/components/cards/TitleCard";

interface DetailState {
  loading: boolean;
  error: string | null;
  detail: TmdbDetail | null;
  credits: TmdbCastMember[];
  similar: (TmdbTitle & { media_type?: string })[];
  providers: NormalizedProvider[];
  trailerUrl?: string;
}

function createInitialState(): DetailState {
  return {
    loading: true,
    error: null,
    detail: null,
    credits: [],
    similar: [],
    providers: [],
    trailerUrl: undefined,
  };
}

const STREAMING_LINKS_BY_ID: Record<number, string> = {
  8: "https://www.netflix.com/search?q=",
  9: "https://www.amazon.com/s?k=",
  10: "https://www.amazon.com/s?k=",
  15: "https://www.hulu.com/search?q=",
  37: "https://www.peacocktv.com/search?q=",
  139: "https://www.paramountplus.com/search/",
  337: "https://www.disneyplus.com/search/",
  350: "https://www.apple.com/apple-tv-plus/",
  384: "https://www.hbomax.com/search?q=",
  531: "https://www.paramountplus.com/search/",
  582: "https://www.starz.com/search?q=",
  613: "https://www.tubitv.com/search/",
};

const STREAMING_LINKS_BY_NAME: Record<string, string> = {
  Netflix: "https://www.netflix.com/search?q=",
  "Amazon Prime Video": "https://www.amazon.com/s?k=",
  "Disney Plus": "https://www.disneyplus.com/search/",
  "Disney+": "https://www.disneyplus.com/search/",
  "HBO Max": "https://www.hbomax.com/search?q=",
  "Apple TV+": "https://www.apple.com/apple-tv-plus/",
  Hulu: "https://www.hulu.com/search?q=",
  "Tubi TV": "https://www.tubitv.com/search/",
  Tubi: "https://www.tubitv.com/search/",
  "Disney+ Hotstar": "https://www.hotstar.com/in/search?q=",
  Hotstar: "https://www.hotstar.com/in/search?q=",
  JioCinema: "https://www.jiocinema.com/search/",
  "Sony LIV": "https://www.sonyliv.com/search/",
  "ZEE5": "https://www.zee5.com/search?q=",
};

function buildProviderStreamingUrl(provider: NormalizedProvider, movieTitle: string): string {
  const trimmedTitle = movieTitle.trim();
  const encodedTitle = trimmedTitle ? encodeURIComponent(trimmedTitle) : "";
  const baseById = STREAMING_LINKS_BY_ID[provider.id];
  const baseByName = STREAMING_LINKS_BY_NAME[provider.name];
  const baseUrl = baseById ?? baseByName;
  if (baseUrl && encodedTitle) return `${baseUrl}${encodedTitle}`;
  const encodedProvider = encodeURIComponent(provider.name);
  const queryPart = encodedTitle ? `watch+${encodedTitle}+on+${encodedProvider}` : `watch+on+${encodedProvider}`;
  return `https://www.google.com/search?q=${queryPart}`;
}

// Multiple video server options for better reliability
const getVideoServers = (imdbId: string | null, tmdbId: number, isMovie: boolean): { name: string; url: string }[] => {
  if (!imdbId && !tmdbId) return [];
  
  const type = isMovie ? "movie" : "tv";
  const id = imdbId || tmdbId;
  
  return [
    { name: "Server 1 (VidSrc)", url: `https://vidsrc.xyz/embed/${type}/${id}` },
    { name: "Server 2 (VidSrc.to)", url: `https://vidsrc.to/embed/${type}/${id}` },
    { name: "Server 3 (2Embed)", url: `https://www.2embed.cc/embed/${type === "movie" ? "movie" : "tv"}/${id}` },
    { name: "Server 4 (MultiEmbed)", url: `https://multiembed.mov/?video_id=${id}&tmdb=${imdbId ? 0 : 1}${!isMovie ? "&s=1&e=1" : ""}` },
    { name: "Server 5 (SuperEmbed)", url: `https://multiembed.mov/directstream.php?video_id=${id}&tmdb=${imdbId ? 0 : 1}` },
  ];
};

function buildWhyYouMightLike(detail: TmdbDetail, providers: NormalizedProvider[]): string {
  const year = getYear(detail);
  const genres = (detail.genres ?? []).map((g) => g.name);
  const rating = detail.vote_average ? Math.round(detail.vote_average * 10) / 10 : undefined;
  const isSeries = !!detail.number_of_seasons;
  const parts: string[] = [];
  if (genres.length) parts.push(`If you enjoy ${genres.slice(0, 2).join(" & ")} stories, this ${isSeries ? "series" : "film"} is a strong fit.`);
  else if (isSeries) parts.push("If you love long-form storytelling and character arcs, this series will keep you engaged.");
  if (rating && rating >= 7.5) parts.push(`It's highly rated (${rating}/10 on TMDB).`);
  else if (rating && rating >= 6.5) parts.push(`It has a solid TMDB score.`);
  if (year) parts.push(`Released around ${year}.`);
  const freeProviders = providers.filter((p) => p.access === "free");
  if (freeProviders.length) {
    const names = Array.from(new Set(freeProviders.map((p) => p.name))).slice(0, 3).join(", ");
    parts.push(`Best of all, it's currently FREE TO WATCH on ${names}.`);
  }
  if (parts.length === 0) return "Flikq's signals suggest this is a strong discovery pick.";
  return parts.join(" ");
}

export function DetailPage() {
  const params = useParams();
  const navigate = useNavigate();
  const mediaType: MediaType = params.mediaType === "tv" ? "tv" : "movie";
  const id = Number(params.id);
  const isMovie = mediaType === "movie";

  const [state, setState] = useState<DetailState>(createInitialState);
  const [showDisclaimer, setShowDisclaimer] = useState(false);
  const [showPlayerModal, setShowPlayerModal] = useState(false);
  const [selectedServer, setSelectedServer] = useState(0);
  const { addToWatchlist, removeFromWatchlist, isInWatchlist, trackViewed } = useWatchlist();

  useEffect(() => {
    if (!id || Number.isNaN(id)) return;
    let cancelled = false;

    async function load() {
      setState(createInitialState());
      try {
        const [detail, creditsRes, videosRes, similarRes, providersRes] = await Promise.all([
          fetchDetail(id, mediaType),
          fetchCredits(id, mediaType),
          fetchVideos(id, mediaType),
          fetchSimilar(id, mediaType),
          fetchWatchProviders(id, mediaType),
        ]);
        if (cancelled) return;
        const title = getDisplayTitle(detail);
        const year = getYear(detail);
        const genres = (detail.genres ?? []).map((g) => g.name);
        const trailer = pickBestTrailer(videosRes.results);
        const trailerUrl = trailer && trailer.site === "YouTube" ? `https://www.youtube.com/embed/${trailer.key}` : undefined;
        const providers = normalizeWatchProviders(providersRes);
        const similar = similarRes.results.slice(0, 20).map((item) => ({ ...item, media_type: mediaType }));
        setState({ loading: false, error: null, detail, credits: creditsRes.cast.slice(0, 10), similar, providers, trailerUrl });
        trackViewed({
          id: detail.id, mediaType, title, overview: detail.overview,
          posterPath: detail.poster_path, backdropPath: detail.backdrop_path,
          year, rating: detail.vote_average, genres,
          originalLanguage: detail.original_language, contentLabel: getContentLabel(detail, mediaType),
        });
      } catch (err) {
        if (cancelled) return;
        setState((prev) => ({ ...prev, loading: false, error: err instanceof Error ? err.message : "Failed to load title details" }));
      }
    }
    void load();
    return () => { cancelled = true; };
  }, [id, mediaType, trackViewed]);

  useEffect(() => {
    if (!showPlayerModal) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setShowPlayerModal(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showPlayerModal]);

  const { detail, error, loading, credits, similar, providers, trailerUrl } = state;
  const inWatchlist = detail ? isInWatchlist(detail.id, mediaType) : false;
  const title = detail ? getDisplayTitle(detail) : "";
  const year = detail ? getYear(detail) : undefined;
  const genres = detail ? (detail.genres ?? []).map((g) => g.name) : [];
  const rating = detail?.vote_average ? Math.round(detail.vote_average * 10) / 10 : undefined;
  const runtime = detail?.runtime ?? (detail?.episode_run_time?.[0] ?? undefined);
  const isSeries = !!detail?.number_of_seasons;
  const backdrop = detail ? getBackdropUrl(detail.backdrop_path, "w1280") : undefined;
  const poster = detail ? getPosterUrl(detail.poster_path, "w500") : undefined;
  const contentLabel = detail ? getContentLabel(detail, mediaType) : undefined;
  const imdbId = detail?.imdb_id ?? null;
  
  // Get multiple video server options
  const videoServers = detail ? getVideoServers(imdbId, detail.id, isMovie) : [];
  const currentVideoUrl = videoServers[selectedServer]?.url || null;
  
  const whyYouMightLike = detail ? buildWhyYouMightLike(detail, providers) : "";
  const freeProviders = providers.filter((p) => p.access === "free");
  const subProviders = providers.filter((p) => p.access === "subscription");
  const rentProviders = providers.filter((p) => p.access === "rent");
  const buyProviders = providers.filter((p) => p.access === "buy");

  const handleToggleWatchlist = () => {
    if (!detail) return;
    const genresNames = (detail.genres ?? []).map((g) => g.name);
    if (inWatchlist) removeFromWatchlist(detail.id, mediaType);
    else addToWatchlist({
      id: detail.id, mediaType, title, overview: detail.overview,
      posterPath: detail.poster_path, backdropPath: detail.backdrop_path,
      year, rating: detail.vote_average, genres: genresNames,
      originalLanguage: detail.original_language, contentLabel: contentLabel,
    });
  };

  const handleOpenWatchFullMovie = () => setShowDisclaimer(true);
  const handleCloseDisclaimer = () => setShowDisclaimer(false);
  const handleContinueWatching = () => { setShowDisclaimer(false); setShowPlayerModal(true); setSelectedServer(0); };

  if (!id || Number.isNaN(id)) return <div className="flikq-container py-10 text-sm text-red-400">Invalid title id.</div>;

  if (loading && !detail) {
    return (
      <div className="flikq-container py-8">
        <div className="flex flex-col gap-6 md:flex-row md:gap-10">
          <div className="relative h-72 w-full overflow-hidden rounded-3xl border border-zinc-900 bg-zinc-950/80 md:h-96 md:w-64">
            <div className="h-full w-full animate-pulse bg-zinc-900/80" />
          </div>
          <div className="flex-1 space-y-4">
            <div className="h-4 w-40 rounded bg-zinc-800" />
            <div className="h-8 w-3/4 rounded bg-zinc-800" />
            <div className="h-3 w-1/2 rounded bg-zinc-900" />
          </div>
        </div>
      </div>
    );
  }

  if (error) return <div className="flikq-container py-10 text-sm text-red-400">{error}</div>;
  if (!detail) return null;

  return (
    <div className="pb-10">
      <div className="flikq-container flex items-center justify-start pt-4 sm:pt-5">
        <button type="button" aria-label="Go back" onClick={() => { if (window.history.length > 1) navigate(-1); else navigate("/"); }} className="flex h-9 w-9 items-center justify-center rounded-full border border-zinc-700 bg-black/80 text-zinc-200 shadow-[0_0_16px_rgba(0,0,0,0.7)] hover:border-amber-400 hover:text-amber-200">
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
        </button>
      </div>
      <section className="relative mb-6">
        <div className="absolute inset-0 overflow-hidden">
          {backdrop && <img src={backdrop} alt={title} loading="lazy" className="h-full w-full object-cover opacity-40" />}
          <div className="absolute inset-0 bg-gradient-to-b from-black via-black/95 to-zinc-950" />
        </div>
        <div className="relative flikq-container py-6 sm:py-8 lg:py-10">
          <div className="flex flex-col gap-6 md:flex-row md:items-stretch md:gap-10">
            <div className="mx-auto w-40 flex-shrink-0 sm:w-48 md:w-56 lg:w-60">
              <div className="relative overflow-hidden rounded-3xl border border-amber-400/20 bg-zinc-900/80 shadow-[0_0_40px_rgba(0,0,0,0.95)]">
                <div className="aspect-[2/3] w-full">
                  {poster ? <img src={poster} alt={title} loading="lazy" className="h-full w-full object-cover" /> : <div className="flex h-full w-full items-center justify-center text-xs text-zinc-600">No Artwork</div>}
                </div>
              </div>
            </div>
            <div className="flex-1 space-y-4">
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-[0.32em] text-amber-300/90">{contentLabel} · Flikq Detail</p>
                <h1 className="text-2xl font-semibold tracking-tight text-zinc-50 sm:text-3xl md:text-4xl">{title}</h1>
                <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-300 sm:text-sm">
                  {year && <span>{year}</span>}
                  {runtime && <span>• {isSeries ? `${runtime} min per episode` : `${runtime} min`}</span>}
                  {genres.length > 0 && <span>• {genres.join(" • ")}</span>}
                  {rating && <span>• ★ {rating}</span>}
                  {detail.original_language && <span>• {detail.original_language.toUpperCase()}</span>}
                  {isAnime(detail) && <span className="rounded-full bg-indigo-500/80 px-2 py-0.5 text-[11px]">Anime</span>}
                  {isKDrama(detail) && <span className="rounded-full bg-emerald-500/80 px-2 py-0.5 text-[11px]">K-Drama</span>}
                  {isCDrama(detail) && <span className="rounded-full bg-sky-500/80 px-2 py-0.5 text-[11px]">C-Drama</span>}
                </div>
              </div>
              {detail.overview && <p className="max-w-2xl text-sm text-zinc-200 sm:text-base">{detail.overview}</p>}
              <div className="flex flex-wrap gap-3 pt-1">
                <button type="button" onClick={handleToggleWatchlist} className={"inline-flex items-center gap-2 rounded-full border px-5 py-2 text-xs font-semibold uppercase tracking-[0.28em] transition hover:brightness-110" + (inWatchlist ? " border-amber-400 bg-amber-400/95 text-black shadow-[0_0_30px_rgba(251,191,36,0.9)]" : " border-amber-400/70 bg-black/70 text-amber-100")}>
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                  {inWatchlist ? "Saved to Watchlist" : "Add to Watchlist"}
                </button>
                {trailerUrl && (
                  <a href={trailerUrl.replace("/embed/", "/watch?v=")} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full border border-zinc-700 bg-black/70 px-5 py-2 text-xs font-semibold uppercase tracking-[0.28em] text-zinc-200 hover:border-amber-400 hover:text-amber-100">
                    <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                    Watch Trailer
                  </a>
                )}
              </div>
              {credits.length > 0 && (
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-zinc-400">Cast</p>
                  <div className="flex flex-wrap gap-2 text-[11px] text-zinc-300">
                    {credits.map((c) => (
                      <span key={c.id} className="rounded-full border border-zinc-700 bg-black/60 px-3 py-1">
                        {c.name}{c.character ? <span className="text-zinc-500"> · {c.character}</span> : null}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="flikq-container space-y-4 pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-zinc-400">Official Trailer</p>
        {trailerUrl ? (
          <div className="aspect-video w-full overflow-hidden rounded-3xl border border-zinc-800 bg-black shadow-[0_0_25px_rgba(0,0,0,0.9)]">
            <iframe src={trailerUrl} title={`${title} trailer`} loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen className="h-full w-full" />
          </div>
        ) : (
          <div className="relative aspect-video w-full overflow-hidden rounded-3xl border border-zinc-800 bg-gradient-to-br from-zinc-900 via-black to-zinc-950 shadow-[0_0_25px_rgba(0,0,0,0.9)]">
            {backdrop ? <img src={backdrop} alt={title} loading="lazy" className="h-full w-full object-cover opacity-60" /> : <div className="h-full w-full bg-gradient-to-br from-zinc-900 via-black to-zinc-950" />}
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/80 to-transparent" />
            <div className="absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
              <p className="text-sm font-semibold text-zinc-100 sm:text-base">No Trailer Available</p>
              <p className="mt-1 text-xs text-zinc-400 sm:text-sm">We couldn't find an official trailer for this title.</p>
            </div>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-3 pt-1 sm:pt-2">
          <button type="button" onClick={handleOpenWatchFullMovie} className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-red-600 via-red-500 to-rose-500 px-6 py-2 text-xs font-semibold uppercase tracking-[0.28em] text-white shadow-[0_0_32px_rgba(248,113,113,0.9)] hover:brightness-110">
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-black/40">
              <svg className="h-3 w-3" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
            </span>
            <span>{isMovie ? "Watch Full Movie" : "Watch Full Episode"}</span>
          </button>
          <p className="max-w-xl text-[11px] text-zinc-500 sm:text-xs">You'll be redirected to a third-party streaming server after a short disclaimer.</p>
        </div>
      </section>

      <section id="providers" className="flikq-container space-y-4 pb-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-300/90">Where to Watch</p>
            <p className="mt-1 text-xs text-zinc-400 sm:text-sm">Legal streaming, rental, and purchase options.</p>
          </div>
        </div>
        {providers.length === 0 ? (
          <p className="text-xs text-zinc-500">TMDB did not return any streaming providers for this title in the selected regions yet.</p>
        ) : (
          <div className="space-y-4">
            {freeProviders.length > 0 && <ProviderGroup sectionTitle="FREE TO WATCH" highlight description="Stream legally without paying extra." providers={freeProviders} movieTitle={title} />}
            {subProviders.length > 0 && <ProviderGroup sectionTitle="Subscription" description="Included with your existing subscription plans." providers={subProviders} movieTitle={title} />}
            {rentProviders.length > 0 && <ProviderGroup sectionTitle="Rent" description="Pay once to rent this title for a limited period." providers={rentProviders} movieTitle={title} />}
            {buyProviders.length > 0 && <ProviderGroup sectionTitle="Buy" description="Purchase a digital copy to keep in your library." providers={buyProviders} movieTitle={title} />}
          </div>
        )}
      </section>

      <section className="flikq-container space-y-3 pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-zinc-400">Why You Might Like This</p>
        <p className="max-w-3xl text-sm text-zinc-200 sm:text-base">{whyYouMightLike}</p>
      </section>

      <section className="flikq-container space-y-3 pb-10">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-zinc-400">Similar Recommendations</p>
            <p className="mt-1 text-xs text-zinc-500">Because you opened this title, you might also enjoy these.</p>
          </div>
        </div>
        {loading && similar.length === 0 ? (
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {Array.from({ length: 8 }).map((_, idx) => <TitleCardSkeleton key={idx} />)}
          </div>
        ) : similar.length === 0 ? (
          <p className="text-xs text-zinc-500">No similar recommendations available yet.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {similar.map((item) => <TitleCard key={`${item.id}-${mediaType}`} item={item} fallbackMediaType={mediaType} />)}
          </div>
        )}
      </section>

      {showDisclaimer && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/80 backdrop-blur-sm transition-opacity duration-300">
          <div className="absolute inset-0" onClick={handleCloseDisclaimer} />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-zinc-800 bg-gradient-to-b from-zinc-950 via-black to-zinc-950 p-5 shadow-[0_0_30px_rgba(0,0,0,0.9)]">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-300/90">Leaving Flikq</p>
            <p className="mt-3 text-sm text-zinc-200">You are now connecting to a third-party streaming server. We do not host these files. Please use an ad-blocker (uBlock Origin) for the best experience. Continue?</p>
            <div className="mt-4 flex justify-end gap-3 text-xs font-semibold uppercase tracking-[0.24em]">
              <button type="button" onClick={handleCloseDisclaimer} className="rounded-full border border-zinc-700 bg-black/70 px-4 py-1.5 text-zinc-200 hover:border-amber-300 hover:text-amber-100">Cancel</button>
              <button type="button" onClick={handleContinueWatching} className="rounded-full bg-gradient-to-r from-red-600 via-red-500 to-rose-500 px-4 py-1.5 text-white shadow-[0_0_22px_rgba(248,113,113,0.9)] hover:brightness-110">Continue Watching</button>
            </div>
          </div>
        </div>
      )}

      {showPlayerModal && (
        <div className="fixed inset-0 z-[1000] bg-black/95 backdrop-blur-sm">
          <button type="button" onClick={() => setShowPlayerModal(false)} className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-zinc-700 bg-black/80 text-zinc-200 hover:border-amber-400 hover:text-amber-100">
            <span className="text-lg leading-none">×</span>
          </button>
          
          {/* Server selection bar */}
          <div className="absolute left-0 right-0 top-0 z-10 flex flex-wrap items-center gap-2 bg-black/90 px-4 py-3 sm:px-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-amber-300/90">Server:</p>
            {videoServers.map((server, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setSelectedServer(idx)}
                className={
                  "rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.22em] transition " +
                  (selectedServer === idx
                    ? "border-amber-400 bg-amber-400/20 text-amber-100 shadow-[0_0_20px_rgba(251,191,36,0.7)]"
                    : "border-zinc-700 bg-black/70 text-zinc-300 hover:border-amber-400/60 hover:text-amber-100")
                }
              >
                {server.name}
              </button>
            ))}
            <p className="ml-auto text-[10px] text-zinc-500">If one doesn't work, try another!</p>
          </div>
          
          <div className="flex h-full w-full items-center justify-center px-2 pt-16 sm:px-6">
            {currentVideoUrl ? (
              <div className="relative mx-auto w-full max-w-6xl aspect-video overflow-hidden rounded-2xl border border-zinc-800 bg-black shadow-[0_0_40px_rgba(0,0,0,1)]">
                <iframe
                  key={selectedServer}
                  src={currentVideoUrl}
                  title={`${title} - ${videoServers[selectedServer]?.name}`}
                  allowFullScreen
                  frameBorder="0"
                  referrerPolicy="origin"
                  loading="lazy"
                  allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                  className="absolute inset-0 h-full w-full"
                />
              </div>
            ) : (
              <div className="mx-auto max-w-md rounded-2xl border border-zinc-800 bg-zinc-950 px-5 py-6 text-center text-sm text-zinc-200">
                <p>This title is not available from third-party streaming servers right now.</p>
                <button type="button" onClick={() => setShowPlayerModal(false)} className="mt-4 rounded-full border border-zinc-700 bg-black/70 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.24em] text-zinc-200 hover:border-amber-300 hover:text-amber-100">Close Player</button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

interface ProviderGroupProps {
  sectionTitle: string;
  description: string;
  providers: NormalizedProvider[];
  highlight?: boolean;
  movieTitle: string;
}

function ProviderGroup({ sectionTitle, description, providers, highlight, movieTitle }: ProviderGroupProps) {
  const uniqueProviders = Array.from(new Map<string, NormalizedProvider>(providers.map((p) => [`${p.id}-${p.access}-${p.region}`, p])).values());
  const handleProviderClick = (provider: NormalizedProvider) => {
    const url = buildProviderStreamingUrl(provider, movieTitle);
    window.open(url, "_blank", "noopener,noreferrer");
  };
  return (
    <div className={"space-y-2 rounded-2xl border px-4 py-3 sm:px-5 sm:py-4" + (highlight ? " border-amber-400/80 bg-gradient-to-r from-amber-400/10 via-yellow-500/5 to-amber-500/10 shadow-[0_0_26px_rgba(251,191,36,0.8)]" : " border-zinc-800 bg-black/70")}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-zinc-300">{sectionTitle}</p>
          <p className="mt-1 text-[11px] text-zinc-500">{description}</p>
        </div>
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {uniqueProviders.map((p) => {
          const isFree = p.access === "free";
          const isSub = p.access === "subscription";
          const badgeLabel = isFree ? "FREE" : isSub ? "SUBSCRIPTION" : p.access.toUpperCase();
          const badgeClasses = isFree ? "border-emerald-400 text-emerald-300 bg-emerald-500/10" : isSub ? "border-sky-400 text-sky-200 bg-sky-500/10" : "border-zinc-600 text-zinc-300 bg-zinc-700/20";
          return (
            <button key={`${p.id}-${p.access}-${p.region}`} type="button" onClick={() => handleProviderClick(p)} title={`Watch on ${p.name}`} className="group flex items-center gap-2 rounded-full border border-zinc-700 bg-zinc-950/80 px-3 py-1 text-[11px] text-zinc-200 hover:border-amber-300 hover:text-amber-100">
              {p.logoUrl ? <img src={p.logoUrl} alt={p.name} loading="lazy" className="h-4 w-4 rounded object-contain" /> : <span className="flex h-4 w-4 items-center justify-center rounded-full bg-zinc-800 text-[9px]">{p.name.charAt(0)}</span>}
              <span className="truncate max-w-[7rem] sm:max-w-[8rem]">{p.name}</span>
              <span className={"inline-flex items-center rounded-full border px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.26em] " + badgeClasses}>{badgeLabel}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
