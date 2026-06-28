const TMDB_API_KEY = (import.meta.env.VITE_TMDB_API_KEY ?? "") as string;

const TMDB_BASE_URL = "https://api.themoviedb.org/3" as const;
export const TMDB_IMAGE_BASE_URL = "https://image.tmdb.org/t/p" as const;

export type MediaType = "movie" | "tv";

export interface TmdbGenre {
  id: number;
  name: string;
}

export interface TmdbTitle {
  id: number;
  media_type?: MediaType;
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  vote_average?: number;
  vote_count?: number;
  popularity?: number;
  release_date?: string;
  first_air_date?: string;
  genre_ids?: number[];
  original_language?: string;
  origin_country?: string[];
}

export interface TmdbPaginatedResponse<T> {
  page: number;
  results: T[];
  total_pages: number;
  total_results: number;
}

export interface TmdbDetail extends TmdbTitle {
  genres?: TmdbGenre[];
  runtime?: number | null;
  episode_run_time?: number[];
  number_of_seasons?: number;
  number_of_episodes?: number;
  status?: string;
  tagline?: string;
  homepage?: string | null;
  imdb_id?: string | null;
}

export interface TmdbCastMember {
  id: number;
  name: string;
  character?: string;
  profile_path?: string | null;
  order?: number;
}

export interface TmdbCreditsResponse {
  id: number;
  cast: TmdbCastMember[];
}

export interface TmdbVideo {
  id: string;
  key: string;
  name: string;
  site: string;
  type: string;
  official?: boolean;
}

export interface TmdbVideosResponse {
  id: number;
  results: TmdbVideo[];
}

export interface TmdbWatchProvider {
  provider_id: number;
  provider_name: string;
  logo_path: string | null;
  display_priority?: number;
}

export interface TmdbWatchProviderRegion {
  link: string;
  flatrate?: TmdbWatchProvider[];
  free?: TmdbWatchProvider[];
  ads?: TmdbWatchProvider[];
  rent?: TmdbWatchProvider[];
  buy?: TmdbWatchProvider[];
}

export interface TmdbWatchProvidersResponse {
  id: number;
  results: Record<string, TmdbWatchProviderRegion>;
}

const HENTAI_KEYWORD_ID = "198385" as const;

export const GENRE_MAP: Record<number, string> = {
  28: "Action",
  12: "Adventure",
  16: "Animation",
  35: "Comedy",
  80: "Crime",
  99: "Documentary",
  18: "Drama",
  10751: "Family",
  14: "Fantasy",
  36: "History",
  27: "Horror",
  10402: "Music",
  9648: "Mystery",
  10749: "Romance",
  878: "Science Fiction",
  10770: "TV Movie",
  53: "Thriller",
  10752: "War",
  37: "Western",
  10759: "Action & Adventure",
  10762: "Kids",
  10763: "News",
  10764: "Reality",
  10765: "Sci-Fi & Fantasy",
  10766: "Soap",
  10767: "Talk",
  10768: "War & Politics",
};

export function mapGenres(genreIds?: number[]): string[] {
  if (!genreIds || !genreIds.length) return [];
  const seen = new Set<number>();
  const names: string[] = [];
  for (const id of genreIds) {
    if (seen.has(id)) continue;
    seen.add(id);
    const name = GENRE_MAP[id];
    if (name) names.push(name);
  }
  return names;
}

const cache = new Map<string, unknown>();

function buildUrl(path: string, params?: Record<string, string | number | boolean | undefined>) {
  const url = new URL(path, TMDB_BASE_URL + "/");
  const searchParams = url.searchParams;
  searchParams.set("api_key", TMDB_API_KEY);
  searchParams.set("language", "en-US");
  searchParams.set("include_adult", "false");

  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value === undefined || value === null) continue;
      searchParams.set(key, String(value));
    }
  }

  return url.toString();
}

async function tmdbFetch<T>(
  path: string,
  params?: Record<string, string | number | boolean | undefined>,
  options?: { cacheKey?: string; useCache?: boolean }
): Promise<T> {
  const cacheKey = options?.cacheKey ?? `${path}?${JSON.stringify(params ?? {})}`;

  if (options?.useCache !== false && cache.has(cacheKey)) {
    return cache.get(cacheKey) as T;
  }

  if (!TMDB_API_KEY) {
    throw new Error("TMDB API key is missing. Please add VITE_TMDB_API_KEY to your environment variables.");
  }

  const url = buildUrl(path, params);

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`TMDB request failed: ${res.status} ${res.statusText}`);
  }

  const data = (await res.json()) as T;
  if (options?.useCache !== false) {
    cache.set(cacheKey, data as unknown);
  }

  return data;
}

export function getDisplayTitle(item: TmdbTitle): string {
  return item.title || item.name || item.original_title || item.original_name || "Untitled";
}

export function getYear(item: TmdbTitle): string | undefined {
  const date = item.release_date || item.first_air_date;
  if (!date) return undefined;
  return date.slice(0, 4);
}

export function getMediaTypeFromResult(result: TmdbTitle, fallback: MediaType): MediaType {
  if (result.media_type === "movie" || result.media_type === "tv") return result.media_type;
  if (result.title || result.original_title) return "movie";
  if (result.name || result.original_name) return "tv";
  return fallback;
}

export function getPosterUrl(path?: string | null, size: "w154" | "w185" | "w342" | "w500" | "w780" | "original" = "w342") {
  if (!path) return undefined;
  return `${TMDB_IMAGE_BASE_URL}/${size}${path}`;
}

export function getBackdropUrl(path?: string | null, size: "w300" | "w780" | "w1280" | "original" = "w780") {
  if (!path) return undefined;
  return `${TMDB_IMAGE_BASE_URL}/${size}${path}`;
}

export async function fetchTrending(
  mediaType: "all" | MediaType,
  timeWindow: "day" | "week" = "day"
): Promise<TmdbPaginatedResponse<TmdbTitle>> {
  return tmdbFetch<TmdbPaginatedResponse<TmdbTitle>>(`trending/${mediaType}/${timeWindow}`, undefined, {
    cacheKey: `trending:${mediaType}:${timeWindow}`,
  });
}

export async function discoverMovies(params?: Record<string, string | number | boolean | undefined>) {
  const merged: Record<string, string | number | boolean | undefined> = { ...(params ?? {}) };
  const existing = merged.without_keywords;
  const hentaiId = HENTAI_KEYWORD_ID;
  merged.without_keywords = existing ? `${String(existing)},${hentaiId}` : hentaiId;
  return tmdbFetch<TmdbPaginatedResponse<TmdbTitle>>("discover/movie", merged, {
    cacheKey: `discover:movie:${JSON.stringify(merged)}`,
  });
}

export async function discoverTv(params?: Record<string, string | number | boolean | undefined>) {
  const merged: Record<string, string | number | boolean | undefined> = { ...(params ?? {}) };
  const existing = merged.without_keywords;
  const hentaiId = HENTAI_KEYWORD_ID;
  merged.without_keywords = existing ? `${String(existing)},${hentaiId}` : hentaiId;
  return tmdbFetch<TmdbPaginatedResponse<TmdbTitle>>("discover/tv", merged, {
    cacheKey: `discover:tv:${JSON.stringify(merged)}`,
  });
}

export async function fetchNowPlayingMovies(params?: Record<string, string | number | boolean | undefined>) {
  return tmdbFetch<TmdbPaginatedResponse<TmdbTitle>>("movie/now_playing", params, {
    cacheKey: `now_playing:${JSON.stringify(params ?? {})}`,
  });
}

export async function fetchPopular(mediaType: MediaType, params?: Record<string, string | number | boolean | undefined>) {
  return tmdbFetch<TmdbPaginatedResponse<TmdbTitle>>(`${mediaType}/popular`, params, {
    cacheKey: `popular:${mediaType}:${JSON.stringify(params ?? {})}`,
  });
}

export async function fetchTopRated(mediaType: MediaType, params?: Record<string, string | number | boolean | undefined>) {
  return tmdbFetch<TmdbPaginatedResponse<TmdbTitle>>(`${mediaType}/top_rated`, params, {
    cacheKey: `top_rated:${mediaType}:${JSON.stringify(params ?? {})}`,
  });
}

export async function searchMulti(query: string, page = 1) {
  return tmdbFetch<TmdbPaginatedResponse<TmdbTitle & { media_type?: string }>>(
    "search/multi",
    { query, page },
    { cacheKey: `search:${query}:${page}`, useCache: false }
  );
}

export async function fetchDetail(id: number, mediaType: MediaType): Promise<TmdbDetail> {
  return tmdbFetch<TmdbDetail>(`${mediaType}/${id}`, undefined, {
    cacheKey: `detail:${mediaType}:${id}`,
  });
}

export async function fetchCredits(id: number, mediaType: MediaType): Promise<TmdbCreditsResponse> {
  return tmdbFetch<TmdbCreditsResponse>(`${mediaType}/${id}/credits`, undefined, {
    cacheKey: `credits:${mediaType}:${id}`,
  });
}

export async function fetchVideos(id: number, mediaType: MediaType): Promise<TmdbVideosResponse> {
  return tmdbFetch<TmdbVideosResponse>(`${mediaType}/${id}/videos`, undefined, {
    cacheKey: `videos:${mediaType}:${id}`,
  });
}

export async function fetchSimilar(id: number, mediaType: MediaType): Promise<TmdbPaginatedResponse<TmdbTitle>> {
  return tmdbFetch<TmdbPaginatedResponse<TmdbTitle>>(`${mediaType}/${id}/similar`, undefined, {
    cacheKey: `similar:${mediaType}:${id}`,
  });
}

export interface TmdbEpisode {
  id: number;
  name: string;
  overview: string;
  air_date: string;
  episode_number: number;
  season_number: number;
  still_path: string | null;
  runtime: number | null;
  vote_average: number;
}

export interface TmdbSeason {
  id: number;
  name: string;
  overview: string;
  poster_path: string | null;
  season_number: number;
  episode_count: number;
  air_date: string;
}

export interface TmdbSeasonDetail {
  id: number;
  name: string;
  overview: string;
  poster_path: string | null;
  season_number: number;
  episodes: TmdbEpisode[];
}

export interface TmdbTvDetail extends TmdbDetail {
  seasons?: TmdbSeason[];
}

export async function fetchSeasonDetails(
  tvId: number,
  seasonNumber: number
): Promise<TmdbSeasonDetail> {
  return tmdbFetch<TmdbSeasonDetail>(`tv/${tvId}/season/${seasonNumber}`, undefined, {
    cacheKey: `season:${tvId}:${seasonNumber}`,
  });
}

export function getStillUrl(path?: string | null, size: "w185" | "w300" | "original" = "w300") {
  if (!path) return undefined;
  return `${TMDB_IMAGE_BASE_URL}/${size}${path}`;
}
export async function fetchWatchProviders(id: number, mediaType: MediaType): Promise<TmdbWatchProvidersResponse> {
  return tmdbFetch<TmdbWatchProvidersResponse>(`${mediaType}/${id}/watch/providers`, undefined, {
    cacheKey: `providers:${mediaType}:${id}`,
  });
}

export function pickBestTrailer(videos: TmdbVideo[]): TmdbVideo | undefined {
  if (!videos.length) return undefined;
  const youtube = videos.filter((v) => v.site === "YouTube");
  const trailers = youtube.filter((v) => v.type === "Trailer");
  const sorted = (trailers.length ? trailers : youtube).sort((a, b) => {
    const aScore = (a.official ? 2 : 0) + (a.type === "Trailer" ? 1 : 0);
    const bScore = (b.official ? 2 : 0) + (b.type === "Trailer" ? 1 : 0);
    return bScore - aScore;
  });
  return sorted[0];
}

export type WatchAccessType = "free" | "subscription" | "rent" | "buy";

export interface NormalizedProvider {
  id: number;
  name: string;
  logoUrl?: string;
  access: WatchAccessType;
  region: string;
  link?: string;
}

export function normalizeWatchProviders(
  data: TmdbWatchProvidersResponse,
  preferredRegionCodes: string[] = ["US", "IN", "GB"]
): NormalizedProvider[] {
  const normalized: NormalizedProvider[] = [];

  for (const region of preferredRegionCodes) {
    const regionData = data.results[region];
    if (!regionData) continue;

    const { link, flatrate, free, ads, rent, buy } = regionData;

    const pushProviders = (items: TmdbWatchProvider[] | undefined, access: WatchAccessType) => {
      if (!items) return;
      for (const item of items) {
        normalized.push({
          id: item.provider_id,
          name: item.provider_name,
          logoUrl: item.logo_path ? getPosterUrl(item.logo_path, "w154") : undefined,
          access,
          region,
          link,
        });
      }
    };

    pushProviders(free, "free");
    pushProviders(ads, "free");
    pushProviders(flatrate, "subscription");
    pushProviders(rent, "rent");
    pushProviders(buy, "buy");
  }

  const seen = new Set<string>();
  return normalized.filter((p) => {
    const key = `${p.id}:${p.access}:${p.region}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
