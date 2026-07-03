// Jikan API v4 - MyAnimeList data
// Free, no authentication required
// Documentation: https://docs.api.jikan.moe/

const JIKAN_BASE_URL = "https://api.jikan.moe/v4";

export type JikanAnimeType = "tv" | "movie" | "ova" | "special" | "ona" | "music";
export type JikanAnimeStatus = "airing" | "complete" | "upcoming";

export interface JikanImage {
  jpg?: {
    image_url?: string;
    small_image_url?: string;
    large_image_url?: string;
  };
  webp?: {
    image_url?: string;
    small_image_url?: string;
    large_image_url?: string;
  };
}

export interface JikanGenre {
  mal_id: number;
  type: string;
  name: string;
  url: string;
}

export interface JikanStudio {
  mal_id: number;
  type: string;
  name: string;
  url: string;
}

export interface JikanAired {
  from: string | null;
  to: string | null;
  prop?: {
    from?: { day?: number; month?: number; year?: number };
    to?: { day?: number; month?: number; year?: number };
  };
  string?: string;
}

export interface JikanAnime {
  mal_id: number;
  url: string;
  images: JikanImage;
  trailer?: {
    youtube_id?: string;
    url?: string;
    embed_url?: string;
  };
  title: string;
  title_english?: string | null;
  title_japanese?: string | null;
  type: string | null;
  source?: string;
  episodes?: number | null;
  status?: string;
  airing?: boolean;
  aired?: JikanAired;
  duration?: string;
  rating?: string;
  score?: number | null;
  scored_by?: number;
  rank?: number;
  popularity?: number;
  members?: number;
  favorites?: number;
  synopsis?: string;
  background?: string;
  season?: string;
  year?: number | null;
  genres?: JikanGenre[];
  themes?: JikanGenre[];
  studios?: JikanStudio[];
  producers?: JikanStudio[];
  licensors?: JikanStudio[];
  demographics?: JikanGenre[];
  broadcast?: {
    day?: string;
    time?: string;
    timezone?: string;
    string?: string;
  };
}

export interface JikanCharacter {
  character: {
    mal_id: number;
    url: string;
    images: JikanImage;
    name: string;
  };
  role: string;
  voice_actors?: {
    person: {
      mal_id: number;
      url: string;
      images: JikanImage;
      name: string;
    };
    language: string;
  }[];
}

export interface JikanEpisode {
  mal_id: number;
  url: string;
  title: string;
  title_japanese?: string;
  title_romanji?: string;
  aired?: string;
  score?: number;
  filler?: boolean;
  recap?: boolean;
  forum_url?: string;
}

export interface JikanRelation {
  relation: string;
  entry: {
    mal_id: number;
    type: string;
    name: string;
    url: string;
  }[];
}

export interface JikanRecommendation {
  entry: {
    mal_id: number;
    url: string;
    images: JikanImage;
    title: string;
  };
  votes: number;
}

export interface JikanPagination {
  last_visible_page: number;
  has_next_page: boolean;
  current_page: number;
  items: {
    count: number;
    total: number;
    per_page: number;
  };
}

export interface JikanResponse<T> {
  data: T;
  pagination?: JikanPagination;
}

const cache = new Map<string, unknown>();

let lastRequestTime = 0;
const MIN_REQUEST_INTERVAL = 400;

async function jikanFetch<T>(endpoint: string, useCache: boolean = true): Promise<T> {
  const cacheKey = endpoint;
  
  if (useCache && cache.has(cacheKey)) {
    return cache.get(cacheKey) as T;
  }

  const now = Date.now();
  const timeSinceLastRequest = now - lastRequestTime;
  if (timeSinceLastRequest < MIN_REQUEST_INTERVAL) {
    await new Promise(resolve => setTimeout(resolve, MIN_REQUEST_INTERVAL - timeSinceLastRequest));
  }
  lastRequestTime = Date.now();

  const url = `${JIKAN_BASE_URL}${endpoint}`;
  const res = await fetch(url);
  
  if (!res.ok) {
    throw new Error(`Jikan API failed: ${res.status} ${res.statusText}`);
  }

  const data = (await res.json()) as T;
  
  if (useCache) {
    cache.set(cacheKey, data);
  }
  
  return data;
}

// Get top anime (all types)
export async function getTopAnime(page: number = 1): Promise<JikanResponse<JikanAnime[]>> {
  return jikanFetch<JikanResponse<JikanAnime[]>>(`/top/anime?page=${page}&limit=24`);
}

// Get currently airing anime
export async function getAiringAnime(page: number = 1): Promise<JikanResponse<JikanAnime[]>> {
  return jikanFetch<JikanResponse<JikanAnime[]>>(`/seasons/now?page=${page}&limit=24`);
}

// Get upcoming anime
export async function getUpcomingAnime(page: number = 1): Promise<JikanResponse<JikanAnime[]>> {
  return jikanFetch<JikanResponse<JikanAnime[]>>(`/seasons/upcoming?page=${page}&limit=24`);
}

// Get popular anime by type
export async function getAnimeByType(type: JikanAnimeType, page: number = 1): Promise<JikanResponse<JikanAnime[]>> {
  return jikanFetch<JikanResponse<JikanAnime[]>>(`/top/anime?type=${type}&page=${page}&limit=24`);
}

// Get anime by genre
export async function getAnimeByGenre(genreId: number, page: number = 1): Promise<JikanResponse<JikanAnime[]>> {
  return jikanFetch<JikanResponse<JikanAnime[]>>(`/anime?genres=${genreId}&order_by=popularity&sort=asc&page=${page}&limit=24`);
}

// Search anime
export async function searchAnime(query: string, page: number = 1): Promise<JikanResponse<JikanAnime[]>> {
  return jikanFetch<JikanResponse<JikanAnime[]>>(
    `/anime?q=${encodeURIComponent(query)}&page=${page}&limit=24&order_by=popularity&sort=asc`,
    false
  );
}

// Get anime by season
export async function getSeasonalAnime(year: number, season: "winter" | "spring" | "summer" | "fall", page: number = 1): Promise<JikanResponse<JikanAnime[]>> {
  return jikanFetch<JikanResponse<JikanAnime[]>>(`/seasons/${year}/${season}?page=${page}&limit=24`);
}

// Get anime details
export async function getAnimeDetails(malId: number): Promise<JikanResponse<JikanAnime>> {
  return jikanFetch<JikanResponse<JikanAnime>>(`/anime/${malId}/full`);
}

// Get anime characters
export async function getAnimeCharacters(malId: number): Promise<JikanResponse<JikanCharacter[]>> {
  return jikanFetch<JikanResponse<JikanCharacter[]>>(`/anime/${malId}/characters`);
}

// Get anime episodes list
export async function getAnimeEpisodes(malId: number, page: number = 1): Promise<JikanResponse<JikanEpisode[]>> {
  return jikanFetch<JikanResponse<JikanEpisode[]>>(`/anime/${malId}/episodes?page=${page}`);
}

// Get related anime
export async function getAnimeRelations(malId: number): Promise<JikanResponse<JikanRelation[]>> {
  return jikanFetch<JikanResponse<JikanRelation[]>>(`/anime/${malId}/relations`);
}

// Get anime recommendations
export async function getAnimeRecommendations(malId: number): Promise<JikanResponse<JikanRecommendation[]>> {
  return jikanFetch<JikanResponse<JikanRecommendation[]>>(`/anime/${malId}/recommendations`);
}

// Common anime genres
export const ANIME_GENRES = {
  ACTION: 1,
  ADVENTURE: 2,
  COMEDY: 4,
  DRAMA: 8,
  FANTASY: 10,
  HORROR: 14,
  MYSTERY: 7,
  ROMANCE: 22,
  SCI_FI: 24,
  SLICE_OF_LIFE: 36,
  SPORTS: 30,
  SUPERNATURAL: 37,
  THRILLER: 41,
  ISEKAI: 62,
  MECHA: 18,
  MUSIC: 19,
  PSYCHOLOGICAL: 40,
  SCHOOL: 63,
  SUPER_POWER: 31,
  DEMONS: 6,
  MARTIAL_ARTS: 17,
  MILITARY: 38,
  SAMURAI: 21,
  VAMPIRE: 32,
  MAGIC: 16,
  HAREM: 35,
  SHOUNEN: 27,
  SHOUJO: 25,
  SEINEN: 42,
  JOSEI: 43,
} as const;

// Get anime title (prefer English if available)
export function getAnimeTitle(anime: JikanAnime): string {
  return anime.title_english || anime.title || anime.title_japanese || "Unknown";
}

// Get anime poster URL
export function getAnimePoster(anime: JikanAnime, size: "small" | "medium" | "large" = "medium"): string | undefined {
  if (!anime.images?.jpg) return undefined;
  
  switch (size) {
    case "small":
      return anime.images.jpg.small_image_url;
    case "large":
      return anime.images.jpg.large_image_url;
    default:
      return anime.images.jpg.image_url;
  }
}

// Get anime year
export function getAnimeYear(anime: JikanAnime): string | undefined {
  if (anime.year) return String(anime.year);
  if (anime.aired?.from) return anime.aired.from.slice(0, 4);
  return undefined;
}

export interface AnimeAsTmdbTitle {
  id: number;
  media_type: "tv" | "movie";
  title: string;
  name?: string;
  overview?: string;
  poster_path?: string;
  backdrop_path?: string;
  vote_average?: number;
  vote_count?: number;
  popularity?: number;
  release_date?: string;
  first_air_date?: string;
  genre_ids?: number[];
  original_language?: string;
  origin_country?: string[];
  isAnime: true;
  malId: number;
  animeType?: string;
  episodes?: number;
  animeStatus?: string;
  studios?: string[];
}

export function convertJikanToTmdb(anime: JikanAnime): AnimeAsTmdbTitle {
  const isMovie = anime.type?.toLowerCase() === "movie";
  const posterUrl = getAnimePoster(anime, "large");
  
  return {
    id: anime.mal_id,
    media_type: isMovie ? "movie" : "tv",
    title: getAnimeTitle(anime),
    name: getAnimeTitle(anime),
    overview: anime.synopsis || "",
    poster_path: posterUrl,
    backdrop_path: posterUrl,
    vote_average: anime.score || 0,
    vote_count: anime.scored_by || 0,
    popularity: anime.popularity || 0,
    release_date: isMovie ? anime.aired?.from?.slice(0, 10) : undefined,
    first_air_date: !isMovie ? anime.aired?.from?.slice(0, 10) : undefined,
    genre_ids: anime.genres?.map(g => g.mal_id) || [],
    original_language: "ja",
    origin_country: ["JP"],
    isAnime: true,
    malId: anime.mal_id,
    animeType: anime.type || undefined,
    episodes: anime.episodes || undefined,
    animeStatus: anime.status,
    studios: anime.studios?.map(s => s.name) || [],
  };
}
