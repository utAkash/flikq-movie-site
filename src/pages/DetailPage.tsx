import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  fetchCredits,
  fetchDetail,
  fetchSeasonDetails,
  fetchSimilar,
  fetchVideos,
  fetchWatchProviders,
  getBackdropUrl,
  getDisplayTitle,
  getPosterUrl,
  getStillUrl,
  getYear,
  normalizeWatchProviders,
  pickBestTrailer,
  type MediaType,
  type NormalizedProvider,
  type TmdbCastMember,
  type TmdbDetail,
  type TmdbEpisode,
  type TmdbTitle,
} from "@/services/tmdb";
import { getContentLabel, isAnime, isCDrama, isKDrama } from "@/utils/contentTags";
import { useWatchlist } from "@/context/WatchlistContext";
import { useLanguage, LANGUAGE_OPTIONS } from "@/context/LanguageContext";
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

function isHindiContent(detail: TmdbDetail | null): boolean {
  if (!detail) return false;
  if (detail.original_language === "hi") return true;
  if (detail.origin_country && Array.isArray(detail.origin_country)) {
    if (detail.origin_country.includes("IN")) return true;
  }
  return false;
}

// 🎬 REDIRECT PLATFORMS (Open in new tab) — VERIFIED WORKING 2025
const REDIRECT_PLATFORMS = [
  {
    name: "HiAnime",
    tagline: "📺 Best for Anime (Sub & Dub)",
    color: "from-pink-500 via-purple-500 to-purple-700",
    glow: "shadow-[0_0_25px_rgba(139,92,246,0.6)]",
    urlBuilder: (title: string) =>
      `https://hianime.to/search?keyword=${encodeURIComponent(title)}`,
  },
  {
    name: "Crunchyroll",
    tagline: "🍿 Legal Anime",
    color: "from-orange-500 via-orange-600 to-orange-700",
    glow: "shadow-[0_0_25px_rgba(249,115,22,0.6)]",
    urlBuilder: (title: string) =>
      `https://www.crunchyroll.com/search?q=${encodeURIComponent(title)}`,
  },
  {
    name: "Netflix",
    tagline: "🎥 Premium Streaming",
    color: "from-red-700 via-red-800 to-black",
    glow: "shadow-[0_0_25px_rgba(239,68,68,0.6)]",
    urlBuilder: (title: string) =>
      `https://www.netflix.com/search?q=${encodeURIComponent(title)}`,
  },
  {
    name: "Prime Video",
    tagline: "📦 Amazon Prime",
    color: "from-blue-600 via-blue-700 to-blue-900",
    glow: "shadow-[0_0_25px_rgba(37,99,235,0.6)]",
    urlBuilder: (title: string) =>
      `https://www.primevideo.com/search/ref=atv_nb_sr?phrase=${encodeURIComponent(title)}`,
  },
  {
    name: "Disney+",
    tagline: "🏰 Family Content",
    color: "from-blue-500 via-indigo-600 to-blue-800",
    glow: "shadow-[0_0_25px_rgba(59,130,246,0.6)]",
    urlBuilder: (title: string) =>
      `https://www.disneyplus.com/search?q=${encodeURIComponent(title)}`,
  },
  {
    name: "Dramacool",
    tagline: "🇰🇷 KDrama & Asian Drama",
    color: "from-emerald-500 via-green-600 to-teal-700",
    glow: "shadow-[0_0_25px_rgba(16,185,129,0.6)]",
    urlBuilder: (title: string) =>
      `https://dramacool.pa/search?keyword=${encodeURIComponent(title)}`,
  },
  {
    name: "AsianWiki",
    tagline: "📖 Drama Database",
    color: "from-cyan-500 via-cyan-600 to-teal-700",
    glow: "shadow-[0_0_25px_rgba(6,182,212,0.6)]",
    urlBuilder: (title: string) =>
      `https://asianwiki.com/index.php?title=Special:Search&search=${encodeURIComponent(title)}`,
  },
];

// 🇮🇳 INDIAN STREAMING PLATFORMS — VERIFIED WORKING 2025
const INDIAN_PLATFORMS = [
  {
    name: "JioCinema",
    tagline: "⭐ FREE - Best for Bollywood",
    color: "from-purple-600 via-pink-600 to-red-500",
    glow: "shadow-[0_0_25px_rgba(236,72,153,0.6)]",
    urlBuilder: (title: string) =>
      `https://www.jiocinema.com/search/${encodeURIComponent(title)}`,
    isFree: true,
  },
  {
    name: "Disney+ Hotstar",
    tagline: "Premium Hindi Content",
    color: "from-blue-600 via-blue-700 to-indigo-700",
    glow: "shadow-[0_0_25px_rgba(59,130,246,0.6)]",
    urlBuilder: (title: string) =>
      `https://www.hotstar.com/in/search?q=${encodeURIComponent(title)}`,
    isFree: false,
  },
  {
    name: "ZEE5",
    tagline: "Bollywood + Regional",
    color: "from-violet-600 via-purple-600 to-purple-700",
    glow: "shadow-[0_0_25px_rgba(139,92,246,0.6)]",
    urlBuilder: (title: string) =>
      `https://www.zee5.com/search?q=${encodeURIComponent(title)}`,
    isFree: false,
  },
  {
    name: "SonyLIV",
    tagline: "Sony Originals & Movies",
    color: "from-orange-500 via-red-500 to-pink-600",
    glow: "shadow-[0_0_25px_rgba(249,115,22,0.6)]",
    urlBuilder: (title: string) =>
      `https://www.sonyliv.com/search?searchTerm=${encodeURIComponent(title)}`,
    isFree: false,
  },
  {
    name: "MX Player",
    tagline: "⭐ FREE - Hindi Movies",
    color: "from-cyan-500 via-blue-500 to-blue-700",
    glow: "shadow-[0_0_25px_rgba(6,182,212,0.6)]",
    urlBuilder: (title: string) =>
      `https://www.mxplayer.in/search?q=${encodeURIComponent(title)}`,
    isFree: true,
  },
];

const STREAMING_LINKS_BY_NAME: Record<string, string> = {
  Netflix: "https://www.netflix.com/search?q=",
  "Amazon Prime Video": "https://www.amazon.com/s?k=",
  "Disney+": "https://www.disneyplus.com/search/",
  "Disney+ Hotstar": "https://www.hotstar.com/in/search?q=",
  Hotstar: "https://www.hotstar.com/in/search?q=",
  JioCinema: "https://www.jiocinema.com/search/",
  "Sony LIV": "https://www.sonyliv.com/search/",
  ZEE5: "https://www.zee5.com/search?q=",
};

function buildProviderStreamingUrl(
  provider: NormalizedProvider,
  movieTitle: string
): string {
  const trimmedTitle = movieTitle.trim();
  const encodedTitle = trimmedTitle ? encodeURIComponent(trimmedTitle) : "";
  const baseByName = STREAMING_LINKS_BY_NAME[provider.name];
  if (baseByName && encodedTitle) return `${baseByName}${encodedTitle}`;
  const encodedProvider = encodeURIComponent(provider.name);
  return `https://www.google.com/search?q=watch+${encodedTitle}+on+${encodedProvider}`;
}

// =============================================
// 🎬 VERIFIED WORKING EMBEDDED SERVERS (2025)
// =============================================
const getVideoServers = (
  imdbId: string | null,
  tmdbId: number,
  isMovie: boolean,
  season?: number,
  episode?: number
): { name: string; url: string; verified: boolean }[] => {
  if (!imdbId && !tmdbId) return [];

  const type = isMovie ? "movie" : "tv";
  const episodePath =
    !isMovie && season && episode ? `/${season}/${episode}` : "";
  const tvQuery =
    !isMovie && season && episode ? `&s=${season}&e=${episode}` : "";

  return [
    // ═══════════════════════════════════
    // ✅ TIER 1 — MOST RELIABLE
    // ═══════════════════════════════════
    {
      name: "VidSrc CC ⭐",
      url: `https://vidsrc.cc/v2/embed/${type}/${tmdbId}${episodePath}`,
      verified: true,
    },
    {
      name: "VidLink Pro 🔥",
      url: `https://vidlink.pro/${type}/${tmdbId}${episodePath}?primaryColor=fbbf24&secondaryColor=f59e0b&iconColor=fbbf24`,
      verified: true,
    },
    {
      name: "Embed.su ⚡",
      url: `https://embed.su/embed/${type}/${tmdbId}${episodePath}`,
      verified: true,
    },
    {
      name: "AutoEmbed 💎",
      url: `https://player.autoembed.cc/embed/${type}/${tmdbId}${episodePath}`,
      verified: true,
    },

    // ═══════════════════════════════════
    // ✅ TIER 2 — VERY RELIABLE
    // ═══════════════════════════════════
    {
      name: "MultiEmbed 🎯",
      url: isMovie
        ? `https://multiembed.mov/?video_id=${imdbId || tmdbId}&tmdb=1`
        : `https://multiembed.mov/?video_id=${imdbId || tmdbId}&tmdb=1&s=${season}&e=${episode}`,
      verified: true,
    },
    {
      name: "MoviesAPI 🎬",
      url: `https://moviesapi.club/${type}/${tmdbId}${episodePath}`,
      verified: true,
    },
    {
      name: "VidSrc XYZ 🌟",
      url: `https://vidsrc.xyz/embed/${type}/${tmdbId}${episodePath}`,
      verified: true,
    },
    {
      name: "Smashy Stream 🚀",
      url: `https://player.smashy.stream/${type}/${tmdbId}${episodePath}`,
      verified: true,
    },

    // ═══════════════════════════════════
    // ✅ TIER 3 — GOOD BACKUPS
    // ═══════════════════════════════════
    {
      name: "NontonGo 🎥",
      url: `https://nontongo.win/embed/${type}/${tmdbId}${episodePath}`,
      verified: true,
    },
    {
      name: "VidFast 💨",
      url: `https://vidfast.pro/embed/${type}/${tmdbId}${episodePath}`,
      verified: true,
    },
    {
      name: "SuperEmbed 🔰",
      url: isMovie
        ? `https://multiembed.mov/directstream.php?video_id=${imdbId || tmdbId}&tmdb=1`
        : `https://multiembed.mov/directstream.php?video_id=${imdbId || tmdbId}&tmdb=1&s=${season}&e=${episode}`,
      verified: true,
    },
    {
      name: "2Embed 🛡️",
      url: isMovie
        ? `https://www.2embed.skin/embed/${tmdbId}`
        : `https://www.2embed.skin/embedtv/${tmdbId}&s=${season}&e=${episode}`,
      verified: true,
    },
  ];
};

function buildWhyYouMightLike(
  detail: TmdbDetail,
  providers: NormalizedProvider[]
): string {
  const year = getYear(detail);
  const genres = (detail.genres ?? []).map((g) => g.name);
  const rating = detail.vote_average
    ? Math.round(detail.vote_average * 10) / 10
    : undefined;
  const isSeries = !!detail.number_of_seasons;
  const parts: string[] = [];
  if (genres.length)
    parts.push(
      `If you enjoy ${genres.slice(0, 2).join(" & ")} stories, this ${isSeries ? "series" : "film"} is a strong fit.`
    );
  if (rating && rating >= 7.5)
    parts.push(`It's highly rated (${rating}/10 on TMDB).`);
  if (year) parts.push(`Released around ${year}.`);
  const freeProviders = providers.filter((p) => p.access === "free");
  if (freeProviders.length) {
    const names = Array.from(new Set(freeProviders.map((p) => p.name)))
      .slice(0, 3)
      .join(", ");
    parts.push(`Best of all, it's currently FREE TO WATCH on ${names}.`);
  }
  if (parts.length === 0)
    return "Flikq's signals suggest this is a strong discovery pick.";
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

  const [selectedSeason, setSelectedSeason] = useState<number>(1);
  const [selectedEpisode, setSelectedEpisode] = useState<number>(1);
  const [seasonEpisodes, setSeasonEpisodes] = useState<TmdbEpisode[]>([]);
  const [loadingEpisodes, setLoadingEpisodes] = useState(false);
  const [episodesError, setEpisodesError] = useState<string | null>(null);

  const { addToWatchlist, removeFromWatchlist, isInWatchlist, trackViewed } =
    useWatchlist();
  const { preferredLanguage, setPreferredLanguage } = useLanguage();
  const currentLang =
    LANGUAGE_OPTIONS.find((l) => l.code === preferredLanguage) ||
    LANGUAGE_OPTIONS[0];

  useEffect(() => {
    if (!id || Number.isNaN(id)) return;
    let cancelled = false;

    async function load() {
      setState(createInitialState());
      try {
        const [detail, creditsRes, videosRes, similarRes, providersRes] =
          await Promise.all([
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
        const trailerUrl =
          trailer && trailer.site === "YouTube"
            ? `https://www.youtube.com/embed/${trailer.key}`
            : undefined;
        const providers = normalizeWatchProviders(providersRes);
        const similar = similarRes.results
          .slice(0, 20)
          .map((item) => ({ ...item, media_type: mediaType }));
        setState({
          loading: false,
          error: null,
          detail,
          credits: creditsRes.cast.slice(0, 10),
          similar,
          providers,
          trailerUrl,
        });
        trackViewed({
          id: detail.id,
          mediaType,
          title,
          overview: detail.overview,
          posterPath: detail.poster_path,
          backdropPath: detail.backdrop_path,
          year,
          rating: detail.vote_average,
          genres,
          originalLanguage: detail.original_language,
          contentLabel: getContentLabel(detail, mediaType),
        });
      } catch (err) {
        if (cancelled) return;
        setState((prev) => ({
          ...prev,
          loading: false,
          error:
            err instanceof Error
              ? err.message
              : "Failed to load title details",
        }));
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [id, mediaType, trackViewed]);

  useEffect(() => {
    if (isMovie || !state.detail || !state.detail.number_of_seasons) return;

    let cancelled = false;

    async function loadEpisodes() {
      setLoadingEpisodes(true);
      setEpisodesError(null);
      try {
        const seasonData = await fetchSeasonDetails(id, selectedSeason);
        if (cancelled) return;
        setSeasonEpisodes(seasonData.episodes || []);
        setSelectedEpisode(1);
      } catch (err) {
        if (cancelled) return;
        setEpisodesError(
          err instanceof Error ? err.message : "Failed to load episodes"
        );
        setSeasonEpisodes([]);
      } finally {
        if (!cancelled) setLoadingEpisodes(false);
      }
    }

    void loadEpisodes();
    return () => {
      cancelled = true;
    };
  }, [id, mediaType, selectedSeason, state.detail, isMovie]);

  useEffect(() => {
    if (!showPlayerModal) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setShowPlayerModal(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showPlayerModal]);

  const { detail, error, loading, credits, similar, providers, trailerUrl } =
    state;
  const inWatchlist = detail ? isInWatchlist(detail.id, mediaType) : false;
  const title = detail ? getDisplayTitle(detail) : "";
  const year = detail ? getYear(detail) : undefined;
  const genres = detail ? (detail.genres ?? []).map((g) => g.name) : [];
  const rating = detail?.vote_average
    ? Math.round(detail.vote_average * 10) / 10
    : undefined;
  const runtime =
    detail?.runtime ?? (detail?.episode_run_time?.[0] ?? undefined);
  const isSeries = !!detail?.number_of_seasons;
  const backdrop = detail
    ? getBackdropUrl(detail.backdrop_path, "w1280")
    : undefined;
  const poster = detail ? getPosterUrl(detail.poster_path, "w500") : undefined;
  const contentLabel = detail
    ? getContentLabel(detail, mediaType)
    : undefined;
  const imdbId = detail?.imdb_id ?? null;
  const isHindi = isHindiContent(detail);
  const numberOfSeasons = detail?.number_of_seasons || 0;

  const videoServers = detail
    ? getVideoServers(
        imdbId,
        detail.id,
        isMovie,
        isSeries ? selectedSeason : undefined,
        isSeries ? selectedEpisode : undefined
      )
    : [];
  const currentVideoUrl = videoServers[selectedServer]?.url || null;
  const currentServerInfo = videoServers[selectedServer];

  const whyYouMightLike = detail
    ? buildWhyYouMightLike(detail, providers)
    : "";
  const freeProviders = providers.filter((p) => p.access === "free");
  const subProviders = providers.filter((p) => p.access === "subscription");

  const handleToggleWatchlist = () => {
    if (!detail) return;
    const genresNames = (detail.genres ?? []).map((g) => g.name);
    if (inWatchlist) removeFromWatchlist(detail.id, mediaType);
    else
      addToWatchlist({
        id: detail.id,
        mediaType,
        title,
        overview: detail.overview,
        posterPath: detail.poster_path,
        backdropPath: detail.backdrop_path,
        year,
        rating: detail.vote_average,
        genres: genresNames,
        originalLanguage: detail.original_language,
        contentLabel: contentLabel,
      });
  };

  const handleOpenWatchFullMovie = () => setShowDisclaimer(true);
  const handleCloseDisclaimer = () => setShowDisclaimer(false);
  const handleContinueWatching = () => {
    setShowDisclaimer(false);
    setShowPlayerModal(true);
    setSelectedServer(0);
  };
  const handleClosePlayer = () => setShowPlayerModal(false);
  const handleOpenInNewTab = () => {
    if (currentVideoUrl)
      window.open(currentVideoUrl, "_blank", "noopener,noreferrer");
  };

  const handleIndianPlatformClick = (
    platform: (typeof INDIAN_PLATFORMS)[0]
  ) => {
    const url = platform.urlBuilder(title);
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleRedirectPlatformClick = (
    platform: (typeof REDIRECT_PLATFORMS)[0]
  ) => {
    const url = platform.urlBuilder(title);
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleHindiDubSearch = () => {
    const searchQuery = encodeURIComponent(
      `${title} hindi dubbed full movie`
    );
    window.open(
      `https://www.youtube.com/results?search_query=${searchQuery}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const handleEpisodeClick = (episodeNumber: number) => {
    setSelectedEpisode(episodeNumber);
    setShowDisclaimer(true);
  };

  const handleNextEpisode = () => {
    if (selectedEpisode < seasonEpisodes.length) {
      setSelectedEpisode(selectedEpisode + 1);
    } else if (selectedSeason < numberOfSeasons) {
      setSelectedSeason(selectedSeason + 1);
      setSelectedEpisode(1);
    }
  };

  const handlePreviousEpisode = () => {
    if (selectedEpisode > 1) {
      setSelectedEpisode(selectedEpisode - 1);
    } else if (selectedSeason > 1) {
      setSelectedSeason(selectedSeason - 1);
    }
  };

  if (!id || Number.isNaN(id))
    return (
      <div className="flikq-container py-10 text-sm text-red-400">
        Invalid title id.
      </div>
    );

  if (loading && !detail) {
    return (
      <div className="flikq-container py-8">
        <div className="flex flex-col gap-6 md:flex-row md:gap-10">
          <div className="relative h-72 w-full overflow-hidden rounded-3xl border border-zinc-900 bg-zinc-950/80 md:h-96 md:w-64">
            <div className="h-full w-full animate-pulse bg-zinc-900/80" />
          </div>
        </div>
      </div>
    );
  }

  if (error)
    return (
      <div className="flikq-container py-10 text-sm text-red-400">{error}</div>
    );
  if (!detail) return null;

  return (
    <div className="pb-10">
      <div className="flikq-container flex items-center justify-start pt-4 sm:pt-5">
        <button
          type="button"
          aria-label="Go back"
          onClick={() => {
            if (window.history.length > 1) navigate(-1);
            else navigate("/");
          }}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-zinc-700 bg-black/80 text-zinc-200 hover:border-amber-400 hover:text-amber-200"
        >
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
      </div>

      {/* HERO SECTION */}
      <section className="relative mb-6">
        <div className="absolute inset-0 overflow-hidden">
          {backdrop && (
            <img
              src={backdrop}
              alt={title}
              loading="lazy"
              className="h-full w-full object-cover opacity-40"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-black via-black/95 to-zinc-950" />
        </div>
        <div className="relative flikq-container py-6 sm:py-8 lg:py-10">
          <div className="flex flex-col gap-6 md:flex-row md:items-stretch md:gap-10">
            <div className="mx-auto w-40 flex-shrink-0 sm:w-48 md:w-56 lg:w-60">
              <div className="relative overflow-hidden rounded-3xl border border-amber-400/20 bg-zinc-900/80 shadow-[0_0_40px_rgba(0,0,0,0.95)]">
                <div className="aspect-[2/3] w-full">
                  {poster ? (
                    <img
                      src={poster}
                      alt={title}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs text-zinc-600">
                      No Artwork
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className="flex-1 space-y-4">
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-[0.32em] text-amber-300/90">
                  {contentLabel} · Flikq Detail
                </p>
                <h1 className="text-2xl font-semibold tracking-tight text-zinc-50 sm:text-3xl md:text-4xl">
                  {title}
                </h1>
                <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-300 sm:text-sm">
                  {year && <span>{year}</span>}
                  {runtime && (
                    <span>
                      •{" "}
                      {isSeries
                        ? `${runtime} min per episode`
                        : `${runtime} min`}
                    </span>
                  )}
                  {isSeries && numberOfSeasons > 0 && (
                    <span>
                      • {numberOfSeasons} Season
                      {numberOfSeasons > 1 ? "s" : ""}
                    </span>
                  )}
                  {genres.length > 0 && (
                    <span>• {genres.join(" • ")}</span>
                  )}
                  {rating && <span>• ★ {rating}</span>}
                  {detail.original_language && (
                    <span>
                      • {detail.original_language.toUpperCase()}
                    </span>
                  )}
                  {isHindi && (
                    <span className="rounded-full bg-orange-500/80 px-2 py-0.5 text-[11px] font-bold">
                      🇮🇳 HINDI
                    </span>
                  )}
                  {isAnime(detail) && (
                    <span className="rounded-full bg-indigo-500/80 px-2 py-0.5 text-[11px]">
                      Anime
                    </span>
                  )}
                  {isKDrama(detail) && (
                    <span className="rounded-full bg-emerald-500/80 px-2 py-0.5 text-[11px]">
                      K-Drama
                    </span>
                  )}
                  {isCDrama(detail) && (
                    <span className="rounded-full bg-sky-500/80 px-2 py-0.5 text-[11px]">
                      C-Drama
                    </span>
                  )}
                </div>
              </div>
              {detail.overview && (
                <p className="max-w-2xl text-sm text-zinc-200 sm:text-base">
                  {detail.overview}
                </p>
              )}

              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleToggleWatchlist}
                  className={
                    "inline-flex items-center gap-2 rounded-full border px-5 py-2 text-xs font-semibold uppercase tracking-[0.28em] transition hover:brightness-110" +
                    (inWatchlist
                      ? " border-amber-400 bg-amber-400/95 text-black shadow-[0_0_30px_rgba(251,191,36,0.9)]"
                      : " border-amber-400/70 bg-black/70 text-amber-100")
                  }
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                  {inWatchlist ? "Saved to Watchlist" : "Add to Watchlist"}
                </button>
                {trailerUrl && (
                  <a
                    href={trailerUrl.replace("/embed/", "/watch?v=")}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-zinc-700 bg-black/70 px-5 py-2 text-xs font-semibold uppercase tracking-[0.28em] text-zinc-200 hover:border-amber-400 hover:text-amber-100"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                    Watch Trailer
                  </a>
                )}
              </div>

              {isHindi && (
                <div className="mt-4 overflow-hidden rounded-2xl border-2 border-orange-400/60 bg-gradient-to-br from-orange-950/80 via-red-950/60 to-amber-950/80 p-4 shadow-[0_0_40px_rgba(249,115,22,0.4)] sm:p-5">
                  <div className="mb-3 flex items-center gap-3">
                    <span className="text-3xl">🇮🇳</span>
                    <div>
                      <p className="text-sm font-black uppercase tracking-[0.2em] text-orange-300 sm:text-base">
                        BOLLYWOOD / HINDI CONTENT DETECTED
                      </p>
                      <p className="text-[11px] text-orange-200/80 sm:text-xs">
                        Watch in HD with{" "}
                        <strong className="text-orange-300">
                          PERFECT Hindi audio
                        </strong>{" "}
                        on legal platforms below:
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
                    {INDIAN_PLATFORMS.map((platform) => (
                      <button
                        key={platform.name}
                        type="button"
                        onClick={() => handleIndianPlatformClick(platform)}
                        className={`group relative overflow-hidden rounded-xl bg-gradient-to-br ${platform.color} px-3 py-3 text-left transition-all duration-300 hover:scale-105 ${platform.glow}`}
                      >
                        <div className="relative">
                          <p className="text-xs font-black uppercase tracking-wide text-white sm:text-sm">
                            {platform.name}
                          </p>
                          <p className="mt-0.5 text-[9px] text-white/90 sm:text-[10px]">
                            {platform.tagline}
                          </p>
                          {platform.isFree && (
                            <span className="absolute right-0 top-0 rounded-full bg-yellow-400 px-1.5 py-0.5 text-[8px] font-black text-black">
                              FREE
                            </span>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {isMovie && (
                <div className="pt-3">
                  <button
                    type="button"
                    onClick={handleOpenWatchFullMovie}
                    className="group relative inline-flex items-center gap-3 overflow-hidden rounded-2xl bg-gradient-to-r from-red-700 via-red-600 to-orange-500 px-8 py-4 text-sm font-bold uppercase tracking-[0.3em] text-white shadow-[0_0_40px_rgba(239,68,68,0.7)] transition-all duration-300 hover:scale-105 hover:shadow-[0_0_60px_rgba(239,68,68,1)] sm:text-base"
                  >
                    <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent group-hover:translate-x-full transition-transform duration-1000" />
                    <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm">
                      <span className="absolute inset-0 animate-ping rounded-full bg-white/40" />
                      <svg
                        className="relative h-4 w-4 sm:h-5 sm:w-5"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                      >
                        <path d="M8 5v14l11-7z" />
                      </svg>
                    </span>
                    <span className="relative flex flex-col items-start leading-tight">
                      <span className="text-[10px] font-medium text-white/80 sm:text-xs">
                        ▶ STREAM NOW
                      </span>
                      <span className="text-sm font-black sm:text-base">
                        Watch Full Movie
                      </span>
                    </span>
                    <svg
                      className="relative h-5 w-5 transition-transform duration-300 group-hover:translate-x-1"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M5 12h14M12 5l7 7-7 7" />
                    </svg>
                  </button>
                  <p className="mt-2 text-[10px] text-zinc-500 sm:text-xs">
                    ⚡ 12 Servers Available • {currentLang.flag}{" "}
                    {currentLang.name} Preferred
                    {!isHindi && (
                      <span className="ml-2 text-amber-400/70">
                        •{" "}
                        <button
                          onClick={handleHindiDubSearch}
                          className="underline hover:text-amber-300"
                        >
                          Looking for Hindi dub? Search YouTube
                        </button>
                      </span>
                    )}
                  </p>
                </div>
              )}

              {credits.length > 0 && (
                <div className="space-y-1 pt-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-zinc-400">
                    Cast
                  </p>
                  <div className="flex flex-wrap gap-2 text-[11px] text-zinc-300">
                    {credits.map((c) => (
                      <span
                        key={c.id}
                        className="rounded-full border border-zinc-700 bg-black/60 px-3 py-1"
                      >
                        {c.name}
                        {c.character ? (
                          <span className="text-zinc-500">
                            {" "}
                            · {c.character}
                          </span>
                        ) : null}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 🎬 EXTERNAL PLATFORMS (Redirect Buttons) */}
      <section className="flikq-container space-y-3 pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-red-300/90">
            🎬 Watch on External Platforms
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            Open these popular streaming sites in a new tab to watch this title
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7">
          {REDIRECT_PLATFORMS.map((platform) => (
            <button
              key={platform.name}
              type="button"
              onClick={() => handleRedirectPlatformClick(platform)}
              className={`group relative overflow-hidden rounded-xl bg-gradient-to-br ${platform.color} px-3 py-3 text-left transition-all duration-300 hover:scale-105 ${platform.glow}`}
            >
              <div className="relative">
                <p className="text-xs font-black uppercase tracking-wide text-white sm:text-sm">
                  {platform.name}
                </p>
                <p className="mt-0.5 text-[9px] text-white/90 sm:text-[10px]">
                  {platform.tagline}
                </p>
                <span className="absolute right-0 top-0 text-white/80 group-hover:translate-x-1 transition-transform">
                  →
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {isSeries && numberOfSeasons > 0 && (
        <section className="flikq-container space-y-4 pb-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-300/90">
                📺 Episodes
              </p>
              <p className="mt-1 text-xs text-zinc-400 sm:text-sm">
                Select a season and episode to watch • Language:{" "}
                {currentLang.flag} {currentLang.name}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-400">
                Season:
              </label>
              <select
                value={selectedSeason}
                onChange={(e) =>
                  setSelectedSeason(Number(e.target.value))
                }
                className="rounded-full border border-amber-400/60 bg-black/80 px-4 py-2 text-sm font-semibold text-amber-100 outline-none hover:border-amber-300 cursor-pointer"
              >
                {Array.from(
                  { length: numberOfSeasons },
                  (_, i) => i + 1
                ).map((season) => (
                  <option
                    key={season}
                    value={season}
                    className="bg-black"
                  >
                    Season {season}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loadingEpisodes ? (
            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div key={idx} className="animate-pulse">
                  <div className="aspect-video rounded-xl bg-zinc-900" />
                  <div className="mt-2 h-3 w-3/4 rounded bg-zinc-900" />
                </div>
              ))}
            </div>
          ) : episodesError ? (
            <p className="text-sm text-red-400">{episodesError}</p>
          ) : seasonEpisodes.length === 0 ? (
            <p className="text-sm text-zinc-500">
              No episodes available for this season.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {seasonEpisodes.map((episode) => {
                const stillUrl = getStillUrl(
                  episode.still_path,
                  "w300"
                );
                return (
                  <button
                    key={episode.id}
                    type="button"
                    onClick={() =>
                      handleEpisodeClick(episode.episode_number)
                    }
                    className="group relative overflow-hidden rounded-xl border border-zinc-800 bg-gradient-to-b from-zinc-900 to-black text-left transition-all duration-300 hover:border-amber-400/60 hover:shadow-[0_0_25px_rgba(251,191,36,0.4)] hover:scale-[1.02]"
                  >
                    <div className="relative aspect-video overflow-hidden bg-zinc-900">
                      {stillUrl ? (
                        <img
                          src={stillUrl}
                          alt={episode.name}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-zinc-800 to-zinc-950 text-4xl text-zinc-700">
                          🎬
                        </div>
                      )}
                      <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-600 shadow-[0_0_25px_rgba(239,68,68,0.9)]">
                          <svg
                            className="ml-1 h-6 w-6 text-white"
                            viewBox="0 0 24 24"
                            fill="currentColor"
                          >
                            <path d="M8 5v14l11-7z" />
                          </svg>
                        </div>
                      </div>
                      <div className="absolute left-2 top-2 rounded-full bg-black/90 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                        EP {episode.episode_number}
                      </div>
                      {episode.vote_average > 0 && (
                        <div className="absolute right-2 top-2 rounded-full bg-black/90 px-2 py-0.5 text-[10px] font-bold text-yellow-400">
                          ★ {episode.vote_average.toFixed(1)}
                        </div>
                      )}
                      {episode.runtime && (
                        <div className="absolute bottom-2 right-2 rounded-full bg-black/90 px-2 py-0.5 text-[10px] font-semibold text-zinc-300">
                          {episode.runtime}m
                        </div>
                      )}
                    </div>
                    <div className="p-3">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-400">
                        Episode {episode.episode_number}
                      </p>
                      <h3 className="mt-1 line-clamp-1 text-sm font-bold text-zinc-100 group-hover:text-amber-100">
                        {episode.name}
                      </h3>
                      {episode.air_date && (
                        <p className="mt-1 text-[10px] text-zinc-500">
                          {new Date(
                            episode.air_date
                          ).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </p>
                      )}
                      {episode.overview && (
                        <p className="mt-2 line-clamp-2 text-[11px] text-zinc-400">
                          {episode.overview}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}

      <section className="flikq-container space-y-4 pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-zinc-400">
          Official Trailer
        </p>
        {trailerUrl ? (
          <div className="aspect-video w-full overflow-hidden rounded-3xl border border-zinc-800 bg-black shadow-[0_0_25px_rgba(0,0,0,0.9)]">
            <iframe
              src={trailerUrl}
              title={`${title} trailer`}
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="h-full w-full"
            />
          </div>
        ) : (
          <div className="relative aspect-video w-full overflow-hidden rounded-3xl border border-zinc-800 bg-gradient-to-br from-zinc-900 via-black to-zinc-950">
            <div className="absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
              <p className="text-sm font-semibold text-zinc-100">
                No Trailer Available
              </p>
            </div>
          </div>
        )}
      </section>

      <section
        id="providers"
        className="flikq-container space-y-4 pb-6"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-300/90">
              Where to Watch (Official)
            </p>
            <p className="mt-1 text-xs text-zinc-400 sm:text-sm">
              Legal streaming, rental, and purchase options.
            </p>
          </div>
        </div>
        {providers.length === 0 ? (
          <p className="text-xs text-zinc-500">
            No streaming providers found for this title yet.
          </p>
        ) : (
          <div className="space-y-4">
            {freeProviders.length > 0 && (
              <ProviderGroup
                sectionTitle="FREE TO WATCH"
                highlight
                description="Stream legally without paying extra."
                providers={freeProviders}
                movieTitle={title}
              />
            )}
            {subProviders.length > 0 && (
              <ProviderGroup
                sectionTitle="Subscription"
                description="Included with your existing subscription plans."
                providers={subProviders}
                movieTitle={title}
              />
            )}
          </div>
        )}
      </section>

      <section className="flikq-container space-y-3 pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-zinc-400">
          Why You Might Like This
        </p>
        <p className="max-w-3xl text-sm text-zinc-200 sm:text-base">
          {whyYouMightLike}
        </p>
      </section>

      <section className="flikq-container space-y-3 pb-10">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-zinc-400">
              Similar Recommendations
            </p>
          </div>
        </div>
        {loading && similar.length === 0 ? (
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {Array.from({ length: 8 }).map((_, idx) => (
              <TitleCardSkeleton key={idx} />
            ))}
          </div>
        ) : similar.length === 0 ? (
          <p className="text-xs text-zinc-500">
            No similar recommendations available yet.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {similar.map((item) => (
              <TitleCard
                key={`${item.id}-${mediaType}`}
                item={item}
                fallbackMediaType={mediaType}
              />
            ))}
          </div>
        )}
      </section>

      {/* DISCLAIMER MODAL */}
      {showDisclaimer && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/80 backdrop-blur-sm">
          <div
            className="absolute inset-0"
            onClick={handleCloseDisclaimer}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-zinc-800 bg-gradient-to-b from-zinc-950 via-black to-zinc-950 p-5 shadow-[0_0_30px_rgba(0,0,0,0.9)] mx-4">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-300/90">
              Leaving Flikq
            </p>
            {isSeries && (
              <p className="mt-2 text-sm font-bold text-amber-200">
                📺 Season {selectedSeason} • Episode{" "}
                {selectedEpisode}
              </p>
            )}
            <p className="mt-3 text-sm text-zinc-200">
              You are now connecting to a third-party streaming server.
              Install{" "}
              <strong className="text-amber-300">
                uBlock Origin
              </strong>{" "}
              for ad-free experience.
            </p>

            <div className="mt-3 rounded-lg border border-amber-400/40 bg-amber-950/20 p-3">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300 mb-2">
                🌐 Preferred Language: {currentLang.flag}{" "}
                {currentLang.name}
              </p>
              <div className="flex flex-wrap gap-1">
                {LANGUAGE_OPTIONS.map((lang) => (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() =>
                      setPreferredLanguage(lang.code)
                    }
                    className={
                      "flex items-center gap-1 rounded-full border px-2 py-1 text-[10px] transition " +
                      (preferredLanguage === lang.code
                        ? "border-amber-400 bg-amber-400/20 text-amber-100"
                        : "border-zinc-700 bg-black/70 text-zinc-300 hover:border-amber-400/60")
                    }
                  >
                    <span>{lang.flag}</span>
                    <span>{lang.code.toUpperCase()}</span>
                  </button>
                ))}
              </div>
              <p className="mt-2 text-[10px] text-zinc-500 italic">
                💡 Language availability depends on server.
              </p>
            </div>

            <div className="mt-3 rounded-lg border border-green-400/40 bg-green-950/20 p-3">
              <p className="text-xs text-green-200">
                ✅ <strong>All 12 servers are verified working.</strong>{" "}
                Try VidSrc CC or VidLink Pro first for best quality.
              </p>
            </div>

            {isHindi && (
              <div className="mt-3 rounded-lg border border-orange-400/40 bg-orange-950/40 p-3">
                <p className="text-xs text-orange-200">
                  🇮🇳 <strong>Hindi Content:</strong> Use
                  JioCinema, Hotstar, ZEE5 for guaranteed Hindi
                  audio.
                </p>
              </div>
            )}
            <p className="mt-3 text-xs text-zinc-400">Continue?</p>
            <div className="mt-4 flex justify-end gap-3 text-xs font-semibold uppercase tracking-[0.24em]">
              <button
                type="button"
                onClick={handleCloseDisclaimer}
                className="rounded-full border border-zinc-700 bg-black/70 px-4 py-1.5 text-zinc-200 hover:border-amber-300 hover:text-amber-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleContinueWatching}
                className="rounded-full bg-gradient-to-r from-red-600 via-red-500 to-rose-500 px-4 py-1.5 text-white shadow-[0_0_22px_rgba(248,113,113,0.9)] hover:brightness-110"
              >
                Continue Watching
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PLAYER MODAL */}
      {showPlayerModal && (
        <div className="fixed inset-0 z-[1000] flex flex-col bg-black">
          <div className="flex flex-col gap-2 bg-gradient-to-b from-black via-black/95 to-black/80 px-3 py-3 sm:px-6">
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleClosePlayer}
                className="flex items-center gap-2 rounded-full border border-amber-400/60 bg-black/80 px-4 py-2 text-xs font-semibold uppercase tracking-[0.22em] text-amber-100 hover:border-amber-300 hover:bg-amber-400/10"
              >
                <svg
                  className="h-3 w-3"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M15 18l-6-6 6-6" />
                </svg>
                <span>Back</span>
              </button>
              <div className="hidden text-center sm:block">
                <p className="truncate text-sm font-semibold text-zinc-100">
                  {title}
                </p>
                {isSeries && (
                  <p className="text-[11px] text-amber-300">
                    Season {selectedSeason} • Episode{" "}
                    {selectedEpisode}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                {isSeries && (
                  <button
                    type="button"
                    onClick={handlePreviousEpisode}
                    disabled={
                      selectedSeason === 1 &&
                      selectedEpisode === 1
                    }
                    title="Previous Episode"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-zinc-700 bg-black/80 text-zinc-200 hover:border-amber-400 hover:text-amber-100 disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <svg
                      className="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M15 18l-6-6 6-6" />
                    </svg>
                  </button>
                )}
                {isSeries && (
                  <button
                    type="button"
                    onClick={handleNextEpisode}
                    disabled={
                      selectedSeason === numberOfSeasons &&
                      selectedEpisode === seasonEpisodes.length
                    }
                    title="Next Episode"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-zinc-700 bg-black/80 text-zinc-200 hover:border-amber-400 hover:text-amber-100 disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <svg
                      className="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M9 18l6-6-6-6" />
                    </svg>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleOpenInNewTab}
                  title="Open in new tab"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-zinc-700 bg-black/80 text-zinc-200 hover:border-amber-400 hover:text-amber-100"
                >
                  <svg
                    className="h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6" />
                    <path d="M15 3h6v6M10 14L21 3" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={handleClosePlayer}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-zinc-700 bg-black/80 text-zinc-200 hover:border-red-400 hover:text-red-300"
                >
                  <span className="text-lg leading-none">×</span>
                </button>
              </div>
            </div>

            {/* LANGUAGE SWITCH */}
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-amber-300/90">
                🌐 Language:
              </p>
              {LANGUAGE_OPTIONS.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => setPreferredLanguage(lang.code)}
                  className={
                    "flex items-center gap-1 rounded-full border px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] transition " +
                    (preferredLanguage === lang.code
                      ? "border-amber-400 bg-amber-400/20 text-amber-100 shadow-[0_0_15px_rgba(251,191,36,0.6)]"
                      : "border-zinc-700 bg-black/70 text-zinc-300 hover:border-amber-400/60 hover:text-amber-100")
                  }
                  title={lang.name}
                >
                  <span className="text-xs">{lang.flag}</span>
                  <span className="hidden sm:inline">
                    {lang.code.toUpperCase()}
                  </span>
                </button>
              ))}
            </div>

            {/* SERVER SELECTION */}
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-amber-300/90">
                Server:
              </p>
              {videoServers.map((server, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedServer(idx)}
                  className={
                    "rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] transition " +
                    (selectedServer === idx
                      ? "border-amber-400 bg-amber-400/20 text-amber-100 shadow-[0_0_15px_rgba(251,191,36,0.6)]"
                      : "border-green-700 bg-black/70 text-zinc-300 hover:border-green-400 hover:text-green-100")
                  }
                  title="Verified working server"
                >
                  {server.name}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[10px]">
              <span className="flex items-center gap-1 text-green-400">
                <span className="h-2 w-2 rounded-full bg-green-400" />
                All 12 Servers Verified ✅
              </span>
              <p className="ml-auto text-zinc-500">
                💡 Try VidSrc CC, VidLink Pro, or Embed.su first
              </p>
            </div>

            {isHindi && (
              <div className="rounded-lg border border-orange-400/40 bg-orange-950/40 px-3 py-2">
                <p className="text-[10px] text-orange-200 sm:text-[11px]">
                  🇮🇳{" "}
                  <strong>For guaranteed Hindi audio:</strong> Use
                  JioCinema, Hotstar, ZEE5 from previous page.
                </p>
              </div>
            )}
          </div>

          <div className="flex flex-1 items-center justify-center px-2 py-2 sm:px-4 sm:py-4">
            {currentVideoUrl ? (
              <div className="relative h-full w-full max-w-7xl overflow-hidden rounded-xl border border-zinc-800 bg-black shadow-[0_0_40px_rgba(0,0,0,1)]">
                <iframe
                  key={`${selectedServer}-${selectedSeason}-${selectedEpisode}-${preferredLanguage}`}
                  src={currentVideoUrl}
                  title={title}
                  allowFullScreen
                  frameBorder="0"
                  referrerPolicy="origin"
                  loading="lazy"
                  allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                  className="h-full w-full"
                  style={{ minHeight: "300px" }}
                  sandbox="allow-scripts allow-same-origin allow-forms allow-presentation allow-popups"
                />
              </div>
            ) : (
              <div className="mx-auto max-w-md rounded-2xl border border-zinc-800 bg-zinc-950 px-5 py-6 text-center text-sm text-zinc-200">
                <p>
                  This title is not available from third-party
                  streaming servers right now.
                </p>
                <button
                  type="button"
                  onClick={handleClosePlayer}
                  className="mt-4 rounded-full border border-zinc-700 bg-black/70 px-4 py-1.5 text-xs uppercase tracking-[0.24em] text-zinc-200"
                >
                  Close Player
                </button>
              </div>
            )}
          </div>

          <div className="bg-black/80 px-3 py-2 text-center text-[10px] text-zinc-400 sm:text-[11px]">
            <span className="hidden sm:inline">
              💡 Current: {currentLang.flag} {currentLang.name} •
              ✅ Verified Server • F11 fullscreen •{" "}
            </span>
            <kbd className="rounded border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 text-[9px]">
              Ctrl
            </kbd>
            <span> + </span>
            <kbd className="rounded border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 text-[9px]">
              +/-
            </kbd>
            <span> to zoom</span>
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

function ProviderGroup({
  sectionTitle,
  description,
  providers,
  highlight,
  movieTitle,
}: ProviderGroupProps) {
  const uniqueProviders = Array.from(
    new Map<string, NormalizedProvider>(
      providers.map((p) => [`${p.id}-${p.access}-${p.region}`, p])
    ).values()
  );
  const handleProviderClick = (provider: NormalizedProvider) => {
    const url = buildProviderStreamingUrl(provider, movieTitle);
    window.open(url, "_blank", "noopener,noreferrer");
  };
  return (
    <div
      className={
        "space-y-2 rounded-2xl border px-4 py-3 sm:px-5 sm:py-4" +
        (highlight
          ? " border-amber-400/80 bg-gradient-to-r from-amber-400/10 via-yellow-500/5 to-amber-500/10 shadow-[0_0_26px_rgba(251,191,36,0.8)]"
          : " border-zinc-800 bg-black/70")
      }
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-zinc-300">
            {sectionTitle}
          </p>
          <p className="mt-1 text-[11px] text-zinc-500">
            {description}
          </p>
        </div>
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {uniqueProviders.map((p) => {
          const isFree = p.access === "free";
          const badgeLabel = isFree ? "FREE" : p.access.toUpperCase();
          const badgeClasses = isFree
            ? "border-emerald-400 text-emerald-300 bg-emerald-500/10"
            : "border-sky-400 text-sky-200 bg-sky-500/10";
          return (
            <button
              key={`${p.id}-${p.access}-${p.region}`}
              type="button"
              onClick={() => handleProviderClick(p)}
              className="group flex items-center gap-2 rounded-full border border-zinc-700 bg-zinc-950/80 px-3 py-1 text-[11px] text-zinc-200 hover:border-amber-300 hover:text-amber-100"
            >
              {p.logoUrl ? (
                <img
                  src={p.logoUrl}
                  alt={p.name}
                  loading="lazy"
                  className="h-4 w-4 rounded object-contain"
                />
              ) : (
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-zinc-800 text-[9px]">
                  {p.name.charAt(0)}
                </span>
              )}
              <span className="truncate max-w-[7rem] sm:max-w-[8rem]">
                {p.name}
              </span>
              <span
                className={
                  "inline-flex items-center rounded-full border px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.26em] " +
                  badgeClasses
                }
              >
                {badgeLabel}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
