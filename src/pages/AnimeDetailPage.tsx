import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { cn } from "@/utils/cn";
import {
  getAnimeDetails,
  getAnimeCharacters,
  getAnimeEpisodes,
  getAnimeRecommendations,
  getAnimeTitle,
  getAnimePoster,
  getAnimeYear,
  type JikanAnime,
  type JikanCharacter,
  type JikanEpisode,
  type JikanRecommendation,
} from "@/services/jikan";
import {
  getFullAnimeData,
  getEpisodeStreamingLinks,
  PROVIDER_PRIORITY,
  type ConsumetAnimeInfo,
  type ConsumetEpisode,
  type ConsumetStreamData,
  type AnimeProvider,
} from "@/services/consumet";
import { useWatchlist } from "@/context/WatchlistContext";

// Declare ArtPlayer for TypeScript (loaded from CDN)
declare global {
  interface Window {
    Artplayer: any;
    Hls: any;
  }
}

interface AnimeDetailState {
  loading: boolean;
  error: string | null;
  anime: JikanAnime | null;
  characters: JikanCharacter[];
  episodes: JikanEpisode[];
  recommendations: JikanRecommendation[];
}

function createInitialState(): AnimeDetailState {
  return {
    loading: true,
    error: null,
    anime: null,
    characters: [],
    episodes: [],
    recommendations: [],
  };
}

export function AnimeDetailPage() {
  const { malId } = useParams<{ malId: string }>();
  const navigate = useNavigate();
  const playerContainerRef = useRef<HTMLDivElement>(null);
  const artPlayerRef = useRef<any>(null);
  const { addToWatchlist, removeFromWatchlist, isInWatchlist } = useWatchlist();

  const [state, setState] = useState<AnimeDetailState>(createInitialState);
  const [selectedEpisode, setSelectedEpisode] = useState<number>(1);
  const [selectedProvider, setSelectedProvider] = useState<AnimeProvider>("zoro");
  const [subOrDub, setSubOrDub] = useState<"sub" | "dub">("sub");
  const [consumetInfo, setConsumetInfo] = useState<ConsumetAnimeInfo | null>(null);
  const [loadingStream, setLoadingStream] = useState(false);
  const [streamError, setStreamError] = useState<string | null>(null);
  const [showPlayer, setShowPlayer] = useState(false);
  const [currentStreamData, setCurrentStreamData] = useState<ConsumetStreamData | null>(null);
  const [showDisclaimer, setShowDisclaimer] = useState(false);
  const [fallbackServer, setFallbackServer] = useState<string | null>(null);

  const id = malId ? parseInt(malId, 10) : 0;

  // Fetch anime details from Jikan
  useEffect(() => {
    if (!id) return;
    let cancelled = false;

    async function load() {
      setState(createInitialState());
      try {
        const detailsRes = await getAnimeDetails(id);
        if (cancelled) return;

        const anime = detailsRes.data;
        setState((prev) => ({ ...prev, anime, loading: false }));

        // Load additional data in background
        try {
          const [charactersRes, episodesRes, recommendationsRes] = await Promise.all([
            getAnimeCharacters(id).catch(() => ({ data: [] })),
            getAnimeEpisodes(id).catch(() => ({ data: [] })),
            getAnimeRecommendations(id).catch(() => ({ data: [] })),
          ]);

          if (cancelled) return;

          setState((prev) => ({
            ...prev,
            characters: charactersRes.data.slice(0, 12),
            episodes: episodesRes.data,
            recommendations: recommendationsRes.data.slice(0, 12),
          }));
        } catch (err) {
          console.warn("Failed to load additional anime data:", err);
        }
      } catch (err) {
        if (cancelled) return;
        setState((prev) => ({
          ...prev,
          loading: false,
          error: err instanceof Error ? err.message : "Failed to load anime",
        }));
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  // Try to fetch anime from Consumet when we have anime data
  useEffect(() => {
    if (!state.anime) return;
    let cancelled = false;

    async function loadConsumet() {
      const anime = state.anime!;
      const searchTitle = anime.title_english || anime.title;
      
      // Try providers in order
      for (const provider of PROVIDER_PRIORITY) {
        try {
          const info = await getFullAnimeData(anime.title, anime.title_english || undefined, provider);
          if (cancelled) return;
          
          if (info && info.episodes && info.episodes.length > 0) {
            setConsumetInfo(info);
            setSelectedProvider(provider);
            return;
          }
        } catch (err) {
          console.warn(`Failed to load from ${provider}:`, err);
          continue;
        }
      }
    }

    void loadConsumet();
    return () => {
      cancelled = true;
    };
  }, [state.anime]);

  // Initialize ArtPlayer when stream data is ready
  useEffect(() => {
    if (!showPlayer || !currentStreamData || !playerContainerRef.current) return;
    if (!window.Artplayer) {
      console.error("ArtPlayer not loaded");
      return;
    }

    // Destroy previous instance
    if (artPlayerRef.current) {
      artPlayerRef.current.destroy();
      artPlayerRef.current = null;
    }

    const source = currentStreamData.sources[0];
    if (!source) return;

    try {
      const Artplayer = window.Artplayer;
      
      artPlayerRef.current = new Artplayer({
        container: playerContainerRef.current,
        url: source.url,
        type: source.isM3U8 ? "m3u8" : "mp4",
        customType: source.isM3U8 ? {
          m3u8: function (video: HTMLVideoElement, url: string) {
            if (window.Hls && window.Hls.isSupported()) {
              const hls = new window.Hls();
              hls.loadSource(url);
              hls.attachMedia(video);
            } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
              video.src = url;
            }
          }
        } : undefined,
        setting: true,
        theme: "#fbbf24",
        autoplay: false,
        pip: true,
        autoSize: true,
        autoMini: true,
        screenshot: true,
        setting: true,
        loop: false,
        flip: true,
        playbackRate: true,
        aspectRatio: true,
        fullscreen: true,
        fullscreenWeb: true,
        subtitleOffset: true,
        miniProgressBar: true,
        mutex: true,
        backdrop: true,
        playsInline: true,
        autoPlayback: true,
        airplay: true,
        theme: "#fbbf24",
        volume: 0.7,
        // Subtitles from Consumet
        subtitle: currentStreamData.subtitles && currentStreamData.subtitles.length > 0 ? {
          url: currentStreamData.subtitles.find(s => s.lang.toLowerCase().includes("english"))?.url || currentStreamData.subtitles[0].url,
          type: "vtt",
          style: {
            color: "#fff",
            fontSize: "20px",
          },
          encoding: "utf-8",
        } : undefined,
      });

      // Handle intro/outro skipping
      if (currentStreamData.intro || currentStreamData.outro) {
        artPlayerRef.current.on("video:timeupdate", () => {
          const currentTime = artPlayerRef.current.currentTime;
          
          // Add "Skip Intro" button when in intro
          if (currentStreamData.intro && 
              currentTime >= currentStreamData.intro.start && 
              currentTime < currentStreamData.intro.end) {
            // Could add skip intro button here
          }
        });
      }
    } catch (err) {
      console.error("Failed to initialize ArtPlayer:", err);
      setStreamError("Failed to initialize player. Try refreshing.");
    }

    return () => {
      if (artPlayerRef.current) {
        artPlayerRef.current.destroy();
        artPlayerRef.current = null;
      }
    };
  }, [showPlayer, currentStreamData]);

  // Load stream for episode
  const loadEpisodeStream = async (episodeNumber: number) => {
    if (!consumetInfo) {
      setStreamError("No Consumet data available. Try refreshing the page.");
      return;
    }

    setLoadingStream(true);
    setStreamError(null);
    setCurrentStreamData(null);

    try {
      // Find episode by number
      const episode = consumetInfo.episodes.find(e => e.number === episodeNumber);
      
      if (!episode) {
        throw new Error(`Episode ${episodeNumber} not found`);
      }

      // Determine episode ID based on sub/dub preference
      let episodeId = episode.id;
      if (subOrDub === "dub" && selectedProvider === "zoro") {
        episodeId = `${episode.id}$dub`;
      }

      const streamData = await getEpisodeStreamingLinks(episodeId, selectedProvider);
      
      if (!streamData.sources || streamData.sources.length === 0) {
        throw new Error("No streaming sources available");
      }

      setCurrentStreamData(streamData);
      setShowPlayer(true);
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : "Failed to load stream";
      setStreamError(errorMsg);
      
      // Try fallback to vidsrc if we have MAL ID
      setFallbackServer("vidsrc");
    } finally {
      setLoadingStream(false);
    }
  };

  const handleWatchClick = (episodeNumber: number = 1) => {
    setSelectedEpisode(episodeNumber);
    setShowDisclaimer(true);
  };

  const handleContinueWatching = () => {
    setShowDisclaimer(false);
    void loadEpisodeStream(selectedEpisode);
  };

  const handleClosePlayer = () => {
    if (artPlayerRef.current) {
      artPlayerRef.current.destroy();
      artPlayerRef.current = null;
    }
    setShowPlayer(false);
    setCurrentStreamData(null);
    setFallbackServer(null);
  };

  const handleToggleWatchlist = () => {
    if (!state.anime) return;
    const anime = state.anime;
    const isMovie = anime.type?.toLowerCase() === "movie";
    
    if (isInWatchlist(anime.mal_id, isMovie ? "movie" : "tv")) {
      removeFromWatchlist(anime.mal_id, isMovie ? "movie" : "tv");
    } else {
      addToWatchlist({
        id: anime.mal_id,
        mediaType: isMovie ? "movie" : "tv",
        title: getAnimeTitle(anime),
        overview: anime.synopsis,
        posterPath: getAnimePoster(anime, "large"),
        backdropPath: getAnimePoster(anime, "large"),
        year: getAnimeYear(anime),
        rating: anime.score || undefined,
        genres: anime.genres?.map(g => g.name) || [],
        originalLanguage: "ja",
        contentLabel: "Anime",
      });
    }
  };

  const handleNextEpisode = () => {
    if (!consumetInfo) return;
    const nextEp = consumetInfo.episodes.find(e => e.number === selectedEpisode + 1);
    if (nextEp) {
      handleClosePlayer();
      setSelectedEpisode(selectedEpisode + 1);
      setTimeout(() => loadEpisodeStream(selectedEpisode + 1), 300);
    }
  };

  const handlePreviousEpisode = () => {
    if (selectedEpisode <= 1) return;
    handleClosePlayer();
    setSelectedEpisode(selectedEpisode - 1);
    setTimeout(() => loadEpisodeStream(selectedEpisode - 1), 300);
  };

  const openInLegalPlatform = (platform: string) => {
    const title = state.anime ? getAnimeTitle(state.anime) : "";
    const searchUrl = {
      crunchyroll: `https://www.crunchyroll.com/search?q=${encodeURIComponent(title)}`,
      netflix: `https://www.netflix.com/search?q=${encodeURIComponent(title)}`,
      hidive: `https://www.hidive.com/search?q=${encodeURIComponent(title)}`,
      aniwave: `https://aniwave.to/filter?keyword=${encodeURIComponent(title)}`,
      hianime: `https://hianime.to/search?keyword=${encodeURIComponent(title)}`,
    }[platform];
    
    if (searchUrl) {
      window.open(searchUrl, "_blank", "noopener,noreferrer");
    }
  };

    const { loading, error, anime, characters, episodes, recommendations } = state;

  if (loading && !anime) {
    return (
      <div className="flikq-container py-8">
        <div className="animate-pulse">
          <div className="h-96 w-full rounded-3xl bg-zinc-900/80" />
          <div className="mt-6 h-8 w-3/4 rounded bg-zinc-900" />
          <div className="mt-2 h-4 w-1/2 rounded bg-zinc-900" />
        </div>
      </div>
    );
  }

  if (error || !anime) {
    return (
      <div className="flikq-container py-10">
        <div className="rounded-2xl border border-red-500/40 bg-red-950/20 p-6 text-center">
          <p className="text-lg font-bold text-red-400">Failed to Load Anime</p>
          <p className="mt-2 text-sm text-zinc-400">{error || "Anime not found"}</p>
          <button
            type="button"
            onClick={() => navigate("/anime")}
            className="mt-4 rounded-full border border-amber-400/60 bg-amber-400/10 px-6 py-2 text-sm font-semibold text-amber-100 hover:bg-amber-400/20"
          >
            ← Back to Anime
          </button>
        </div>
      </div>
    );
  }

  const title = getAnimeTitle(anime);
  const poster = getAnimePoster(anime, "large");
  const year = getAnimeYear(anime);
  const isMovie = anime.type?.toLowerCase() === "movie";
  const rating = anime.score ? Math.round(anime.score * 10) / 10 : undefined;
  const inWatchlist = isInWatchlist(anime.mal_id, isMovie ? "movie" : "tv");
  const displayEpisodes = consumetInfo?.episodes || [];
  const currentEpisode = displayEpisodes.find(e => e.number === selectedEpisode);

  return (
    <div className="pb-10">
      {/* Back Button */}
      <div className="flikq-container flex items-center justify-start pt-4 sm:pt-5">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="flex h-9 items-center gap-2 rounded-full border border-zinc-700 bg-black/80 px-4 text-xs font-semibold uppercase tracking-[0.22em] text-zinc-200 hover:border-amber-400 hover:text-amber-200"
        >
          <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 18l-6-6 6-6" />
          </svg>
          <span>Back</span>
        </button>
      </div>

      {/* HERO SECTION */}
      <section className="relative mb-6">
        <div className="absolute inset-0 overflow-hidden">
          {poster && (
            <img
              src={poster}
              alt={title}
              loading="lazy"
              className="h-full w-full object-cover opacity-30 blur-md"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-black via-black/95 to-zinc-950" />
        </div>

        <div className="relative flikq-container py-6 sm:py-8 lg:py-10">
          <div className="flex flex-col gap-6 md:flex-row md:gap-10">
            {/* Poster */}
            <div className="mx-auto w-40 flex-shrink-0 sm:w-48 md:w-56 lg:w-60">
              <div className="relative overflow-hidden rounded-3xl border-2 border-indigo-400/40 bg-zinc-900/80 shadow-[0_0_50px_rgba(99,102,241,0.5)]">
                {poster ? (
                  <img src={poster} alt={title} className="aspect-[2/3] w-full object-cover" />
                ) : (
                  <div className="flex aspect-[2/3] w-full items-center justify-center text-xs text-zinc-600">
                    No Artwork
                  </div>
                )}
                <div className="absolute left-2 top-2 rounded-full bg-indigo-600 px-2 py-1 text-[10px] font-black uppercase text-white">
                  🍿 ANIME
                </div>
              </div>
            </div>

            {/* Info */}
            <div className="flex-1 space-y-4">
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-[0.32em] text-indigo-300">
                  {anime.type || "TV Series"} • {anime.status || "Unknown"} • MyAnimeList
                </p>
                <h1 className="text-2xl font-bold tracking-tight text-zinc-50 sm:text-3xl md:text-4xl">
                  {title}
                </h1>
                {anime.title_japanese && anime.title_japanese !== title && (
                  <p className="text-sm text-zinc-400 italic">{anime.title_japanese}</p>
                )}

                {/* Metadata Row */}
                <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-300 sm:text-sm">
                  {year && <span>{year}</span>}
                  {anime.episodes && <span>• 📺 {anime.episodes} eps</span>}
                  {anime.duration && <span>• ⏱️ {anime.duration}</span>}
                  {rating && (
                    <span className="rounded-full bg-yellow-500/20 px-2 py-0.5 text-yellow-300">
                      ⭐ {rating}/10
                    </span>
                  )}
                  {anime.rank && (
                    <span className="rounded-full bg-purple-500/20 px-2 py-0.5 text-purple-300">
                      🏆 #{anime.rank}
                    </span>
                  )}
                </div>

                {/* Studios */}
                {anime.studios && anime.studios.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-zinc-500">Studio:</span>
                    {anime.studios.map((studio) => (
                      <span
                        key={studio.mal_id}
                        className="rounded-full border border-indigo-400/40 bg-indigo-500/10 px-2 py-0.5 text-indigo-200"
                      >
                        {studio.name}
                      </span>
                    ))}
                  </div>
                )}

                {/* Source & Rating */}
                <div className="flex flex-wrap gap-3 text-xs text-zinc-400">
                  {anime.source && <span>📖 Source: {anime.source}</span>}
                  {anime.rating && <span>🔞 Rating: {anime.rating}</span>}
                  {anime.season && anime.year && (
                    <span>🌸 {anime.season} {anime.year}</span>
                  )}
                </div>

                {/* Genres */}
                {anime.genres && anime.genres.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {anime.genres.map((genre) => (
                      <span
                        key={genre.mal_id}
                        className="rounded-full bg-zinc-800/80 px-2 py-1 text-[10px] font-semibold text-zinc-300"
                      >
                        {genre.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Synopsis */}
              {anime.synopsis && (
                <p className="max-w-3xl text-sm text-zinc-200 leading-relaxed sm:text-base">
                  {anime.synopsis}
                </p>
              )}

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleToggleWatchlist}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full border px-5 py-2 text-xs font-semibold uppercase tracking-[0.28em] transition",
                    inWatchlist
                      ? "border-amber-400 bg-amber-400/95 text-black shadow-[0_0_30px_rgba(251,191,36,0.9)]"
                      : "border-amber-400/70 bg-black/70 text-amber-100 hover:bg-amber-400/10"
                  )}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                  {inWatchlist ? "Saved to Watchlist" : "Add to Watchlist"}
                </button>

                {anime.trailer?.youtube_id && (
                  <a
                    href={`https://youtube.com/watch?v=${anime.trailer.youtube_id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-zinc-700 bg-black/70 px-5 py-2 text-xs font-semibold uppercase tracking-[0.28em] text-zinc-200 hover:border-amber-400 hover:text-amber-100"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                    Watch Trailer
                  </a>
                )}
              </div>

              {/* MEGA WATCH BUTTON */}
              <div className="pt-3">
                <button
                  type="button"
                  onClick={() => handleWatchClick(selectedEpisode)}
                  disabled={loadingStream}
                  className="group relative inline-flex items-center gap-3 overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-700 via-purple-600 to-pink-600 px-8 py-4 text-sm font-bold uppercase tracking-[0.3em] text-white shadow-[0_0_40px_rgba(139,92,246,0.7)] transition-all duration-300 hover:scale-105 hover:shadow-[0_0_60px_rgba(139,92,246,1)] disabled:opacity-50 sm:text-base"
                >
                  <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent group-hover:translate-x-full transition-transform duration-1000" />
                  <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm">
                    <span className="absolute inset-0 animate-ping rounded-full bg-white/40" />
                    <svg className="relative h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  </span>
                  <span className="relative flex flex-col items-start leading-tight">
                    <span className="text-[10px] font-medium text-white/80 sm:text-xs">
                      🎬 STREAM NOW
                    </span>
                    <span className="text-sm font-black sm:text-base">
                      {isMovie ? "Watch Anime Movie" : "Watch Episode 1"}
                    </span>
                  </span>
                  <svg className="relative h-5 w-5 transition-transform duration-300 group-hover:translate-x-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12h14M12 5l7 7-7 7" />
                  </svg>
                </button>
                <p className="mt-2 text-[10px] text-zinc-500 sm:text-xs">
                  ⚡ HD Quality • Sub/Dub Support • Multiple Sources
                  {consumetInfo ? (
                    <span className="ml-2 text-green-400">✓ Streaming Available</span>
                  ) : (
                    <span className="ml-2 text-yellow-400">⏳ Loading streams...</span>
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SUB/DUB SELECTOR + Episodes */}
      {consumetInfo && displayEpisodes.length > 0 && (
        <section className="flikq-container space-y-4 pb-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-indigo-300/90">
                📺 Episodes ({displayEpisodes.length})
              </p>
              <p className="mt-1 text-xs text-zinc-400 sm:text-sm">
                Source: {selectedProvider.toUpperCase()} • Click any episode to watch
              </p>
            </div>

            <div className="flex items-center gap-2">
              {/* Sub/Dub Toggle */}
              {consumetInfo.subOrDub === "both" && (
                <div className="flex items-center gap-1 rounded-full border border-indigo-400/40 bg-black/60 p-1">
                  <button
                    type="button"
                    onClick={() => setSubOrDub("sub")}
                    className={cn(
                      "rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-wider transition",
                      subOrDub === "sub"
                        ? "bg-indigo-500 text-white shadow-[0_0_10px_rgba(99,102,241,0.6)]"
                        : "text-zinc-400 hover:text-white"
                    )}
                  >
                    🎌 Sub
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubOrDub("dub")}
                    className={cn(
                      "rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-wider transition",
                      subOrDub === "dub"
                        ? "bg-indigo-500 text-white shadow-[0_0_10px_rgba(99,102,241,0.6)]"
                        : "text-zinc-400 hover:text-white"
                    )}
                  >
                    🎤 Dub
                  </button>
                </div>
              )}

              {/* Provider Selector */}
              <select
                value={selectedProvider}
                onChange={(e) => setSelectedProvider(e.target.value as AnimeProvider)}
                className="rounded-full border border-indigo-400/40 bg-black/80 px-3 py-1 text-xs text-indigo-100 outline-none hover:border-indigo-300"
              >
                {PROVIDER_PRIORITY.map((p) => (
                  <option key={p} value={p} className="bg-black">
                    {p.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Episodes Grid */}
          <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {displayEpisodes.slice(0, 100).map((ep) => (
              <button
                key={ep.id}
                type="button"
                onClick={() => handleWatchClick(ep.number)}
                disabled={loadingStream}
                className={cn(
                  "group relative overflow-hidden rounded-xl border p-3 text-left transition-all duration-300 disabled:opacity-50",
                  selectedEpisode === ep.number
                    ? "border-indigo-400 bg-indigo-500/20 shadow-[0_0_20px_rgba(99,102,241,0.5)]"
                    : "border-zinc-800 bg-zinc-950/50 hover:border-indigo-400/60 hover:bg-indigo-500/10"
                )}
              >
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-500/30 text-xs font-bold text-indigo-200">
                    {ep.number}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-sm font-semibold text-zinc-100 group-hover:text-indigo-100">
                      {ep.title || `Episode ${ep.number}`}
                    </p>
                    {ep.isFiller && (
                      <span className="text-[10px] text-yellow-400">⚠️ Filler</span>
                    )}
                  </div>
                  <svg className="h-4 w-4 text-indigo-400 opacity-0 transition group-hover:opacity-100" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </div>
              </button>
            ))}
          </div>

          {displayEpisodes.length > 100 && (
            <p className="text-center text-xs text-zinc-500">
              Showing first 100 episodes of {displayEpisodes.length}
            </p>
          )}
        </section>
      )}

      {/* CHARACTERS */}
      {characters.length > 0 && (
        <section className="flikq-container space-y-3 pb-6">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-indigo-300/90">🎭 Characters</p>
          <div className="grid gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {characters.map((char) => (
              <div key={char.character.mal_id} className="text-center">
                {char.character.images?.jpg?.image_url && (
                  <img
                    src={char.character.images.jpg.image_url}
                    alt={char.character.name}
                    className="mx-auto h-24 w-24 rounded-full border-2 border-indigo-400/40 object-cover"
                  />
                )}
                <p className="mt-2 text-xs font-semibold text-zinc-200 line-clamp-1">{char.character.name}</p>
                <p className="text-[10px] text-zinc-500">{char.role}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Legal Platforms */}
      <section className="flikq-container space-y-3 pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-300/90">
          🎥 Also Available On
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
          {[
            { name: "Crunchyroll", color: "from-orange-500 to-orange-700", key: "crunchyroll" },
            { name: "Netflix", color: "from-red-600 to-red-800", key: "netflix" },
            { name: "HIDIVE", color: "from-purple-600 to-purple-800", key: "hidive" },
            { name: "AniWave", color: "from-blue-600 to-indigo-700", key: "aniwave" },
            { name: "HiAnime", color: "from-pink-500 to-purple-600", key: "hianime" },
          ].map((platform) => (
            <button
              key={platform.key}
              type="button"
              onClick={() => openInLegalPlatform(platform.key)}
              className={cn(
                "rounded-xl bg-gradient-to-br px-3 py-3 text-white transition-all duration-300 hover:scale-105",
                platform.color
              )}
            >
              <p className="text-xs font-black uppercase">{platform.name}</p>
              <p className="mt-1 text-[9px] opacity-80">Search Here →</p>
            </button>
          ))}
        </div>
      </section>

      {/* Recommendations */}
      {recommendations.length > 0 && (
        <section className="flikq-container space-y-3 pb-10">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-indigo-300/90">
            🌟 Similar Anime
          </p>
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
            {recommendations.map((rec) => (
              <button
                key={rec.entry.mal_id}
                type="button"
                onClick={() => navigate(`/anime/${rec.entry.mal_id}`)}
                className="group overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950/50 text-left transition-all hover:border-indigo-400/60 hover:shadow-[0_0_20px_rgba(99,102,241,0.4)]"
              >
                {rec.entry.images?.jpg?.image_url && (
                  <img
                    src={rec.entry.images.jpg.image_url}
                    alt={rec.entry.title}
                    className="aspect-[2/3] w-full object-cover transition-transform group-hover:scale-105"
                  />
                )}
                <div className="p-2">
                  <p className="line-clamp-2 text-xs font-semibold text-zinc-100">{rec.entry.title}</p>
                  <p className="mt-1 text-[10px] text-zinc-500">👍 {rec.votes} votes</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* DISCLAIMER MODAL */}
      {showDisclaimer && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/80 backdrop-blur-sm">
          <div className="absolute inset-0" onClick={() => setShowDisclaimer(false)} />
          <div className="relative z-10 mx-4 w-full max-w-md rounded-2xl border border-indigo-800 bg-gradient-to-b from-zinc-950 via-black to-zinc-950 p-5 shadow-[0_0_30px_rgba(99,102,241,0.5)]">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-indigo-300">
              🎬 About to Stream
            </p>
            <p className="mt-2 text-sm font-bold text-indigo-200">
              📺 Episode {selectedEpisode} • {subOrDub === "sub" ? "🎌 Sub" : "🎤 Dub"}
            </p>
            <p className="mt-3 text-sm text-zinc-200">
              Streaming from <strong className="text-indigo-300">{selectedProvider.toUpperCase()}</strong> via Consumet API.
              Install <strong className="text-amber-300">uBlock Origin</strong> for the best experience.
            </p>
            <div className="mt-3 rounded-lg border border-indigo-400/40 bg-indigo-950/40 p-3">
              <p className="text-xs text-indigo-200">
                💡 <strong>Note:</strong> If stream fails, we'll try alternative servers or you can watch on legal platforms below.
              </p>
            </div>
            <div className="mt-4 flex justify-end gap-3 text-xs font-semibold uppercase tracking-[0.24em]">
              <button
                type="button"
                onClick={() => setShowDisclaimer(false)}
                className="rounded-full border border-zinc-700 bg-black/70 px-4 py-1.5 text-zinc-200 hover:border-amber-300 hover:text-amber-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleContinueWatching}
                className="rounded-full bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 px-4 py-1.5 text-white shadow-[0_0_22px_rgba(139,92,246,0.9)] hover:brightness-110"
              >
                Watch Now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PLAYER MODAL */}
      {showPlayer && (
        <div className="fixed inset-0 z-[1000] flex flex-col bg-black">
          {/* Player Header */}
          <div className="flex items-center justify-between gap-3 bg-gradient-to-b from-black via-black/95 to-black/80 px-3 py-3 sm:px-6">
            <button
              type="button"
              onClick={handleClosePlayer}
              className="flex items-center gap-2 rounded-full border border-indigo-400/60 bg-black/80 px-4 py-2 text-xs font-semibold uppercase tracking-[0.22em] text-indigo-100 hover:border-indigo-300 hover:bg-indigo-400/10"
            >
              <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                <path d="M15 18l-6-6 6-6" />
              </svg>
              <span>Back</span>
            </button>

            <div className="hidden text-center sm:block">
              <p className="truncate text-sm font-semibold text-zinc-100">{title}</p>
              <p className="text-[11px] text-indigo-300">
                Episode {selectedEpisode} • {subOrDub === "sub" ? "🎌 Sub" : "🎤 Dub"} • {selectedProvider.toUpperCase()}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePreviousEpisode}
                disabled={selectedEpisode <= 1}
                title="Previous Episode"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-zinc-700 bg-black/80 text-zinc-200 hover:border-indigo-400 hover:text-indigo-100 disabled:opacity-30"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                  <path d="M15 18l-6-6 6-6" />
                </svg>
              </button>
              <button
                type="button"
                onClick={handleNextEpisode}
                disabled={selectedEpisode >= displayEpisodes.length}
                title="Next Episode"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-zinc-700 bg-black/80 text-zinc-200 hover:border-indigo-400 hover:text-indigo-100 disabled:opacity-30"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                  <path d="M9 18l6-6-6-6" />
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

          {/* Video Player */}
          <div className="flex flex-1 items-center justify-center bg-black p-2 sm:p-4">
            {loadingStream ? (
              <div className="text-center">
                <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent" />
                <p className="mt-4 text-sm text-indigo-200">Loading stream...</p>
              </div>
            ) : streamError ? (
              <div className="max-w-md rounded-2xl border border-red-500/40 bg-red-950/20 p-6 text-center">
                <p className="text-lg font-bold text-red-400">Stream Failed</p>
                <p className="mt-2 text-sm text-zinc-300">{streamError}</p>
                <div className="mt-4 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => loadEpisodeStream(selectedEpisode)}
                    className="rounded-full border border-indigo-400 bg-indigo-500/20 px-4 py-2 text-sm text-indigo-100 hover:bg-indigo-500/30"
                  >
                    🔄 Retry
                  </button>
                  <button
                    type="button"
                    onClick={() => openInLegalPlatform("crunchyroll")}
                    className="rounded-full border border-orange-400 bg-orange-500/20 px-4 py-2 text-sm text-orange-100 hover:bg-orange-500/30"
                  >
                    🎥 Watch on Crunchyroll
                  </button>
                  <button
                    type="button"
                    onClick={handleClosePlayer}
                    className="rounded-full border border-zinc-700 bg-black/70 px-4 py-2 text-sm text-zinc-300"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <div
                ref={playerContainerRef}
                className="h-full w-full max-w-7xl overflow-hidden rounded-xl border border-zinc-800 bg-black"
                style={{ minHeight: "300px", aspectRatio: "16/9" }}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
