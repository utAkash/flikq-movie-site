// Consumet API - Anime Streaming
// Documentation: https://docs.consumet.org/
// Public instance: https://api.consumet.org

const CONSUMET_BASE_URL = "https://api.consumet.org";

// Anime sources available
export type AnimeProvider = "zoro" | "gogoanime" | "animepahe" | "9anime";

export interface ConsumetAnimeSearchResult {
  id: string;
  title: string;
  url?: string;
  image?: string;
  releaseDate?: string;
  subOrDub?: "sub" | "dub" | "both";
}

export interface ConsumetAnimeInfo {
  id: string;
  title: string;
  url: string;
  image?: string;
  description?: string;
  type?: string;
  releaseDate?: string;
  status?: string;
  otherName?: string;
  totalEpisodes?: number;
  subOrDub?: "sub" | "dub" | "both";
  episodes: ConsumetEpisode[];
}

export interface ConsumetEpisode {
  id: string;
  number: number;
  title?: string;
  url?: string;
  image?: string;
  isFiller?: boolean;
  isSubbed?: boolean;
  isDubbed?: boolean;
}

export interface ConsumetSource {
  url: string;
  quality?: string;
  isM3U8?: boolean;
}

export interface ConsumetSubtitle {
  url: string;
  lang: string;
}

export interface ConsumetStreamData {
  headers?: {
    Referer?: string;
    [key: string]: string | undefined;
  };
  sources: ConsumetSource[];
  subtitles?: ConsumetSubtitle[];
  intro?: {
    start: number;
    end: number;
  };
  outro?: {
    start: number;
    end: number;
  };
  download?: string;
}

const cache = new Map<string, unknown>();

async function consumetFetch<T>(endpoint: string, useCache: boolean = true): Promise<T> {
  const cacheKey = endpoint;
  
  if (useCache && cache.has(cacheKey)) {
    return cache.get(cacheKey) as T;
  }

  const url = `${CONSUMET_BASE_URL}${endpoint}`;
  
  try {
    const res = await fetch(url);
    
    if (!res.ok) {
      throw new Error(`Consumet API failed: ${res.status}`);
    }

    const data = (await res.json()) as T;
    
    if (useCache) {
      cache.set(cacheKey, data);
    }
    
    return data;
  } catch (err) {
    throw new Error(`Consumet request failed: ${err instanceof Error ? err.message : "Unknown error"}`);
  }
}

// Search anime on a specific provider
export async function searchAnimeOnProvider(
  query: string,
  provider: AnimeProvider = "zoro"
): Promise<{ results: ConsumetAnimeSearchResult[] }> {
  return consumetFetch(`/anime/${provider}/${encodeURIComponent(query)}`, true);
}

// Get anime info and episodes list
export async function getAnimeInfoFromProvider(
  animeId: string,
  provider: AnimeProvider = "zoro"
): Promise<ConsumetAnimeInfo> {
  return consumetFetch(`/anime/${provider}/info/${animeId}`, true);
}

// Get streaming links for an episode
export async function getEpisodeStreamingLinks(
  episodeId: string,
  provider: AnimeProvider = "zoro",
  server?: string
): Promise<ConsumetStreamData> {
  const serverParam = server ? `?server=${server}` : "";
  return consumetFetch(`/anime/${provider}/watch/${episodeId}${serverParam}`, false);
}

// Get available servers for an episode (Zoro/HiAnime only)
export async function getEpisodeServers(
  episodeId: string,
  provider: AnimeProvider = "zoro"
): Promise<{ name: string; url?: string }[]> {
  return consumetFetch(`/anime/${provider}/servers/${episodeId}`, false);
}

// Try to find anime on Consumet by title
// Returns best matching anime or null
export async function findAnimeOnConsumet(
  title: string,
  englishTitle?: string,
  provider: AnimeProvider = "zoro"
): Promise<ConsumetAnimeSearchResult | null> {
  const titlesToTry = [englishTitle, title].filter(Boolean) as string[];
  
  for (const searchTitle of titlesToTry) {
    try {
      const result = await searchAnimeOnProvider(searchTitle, provider);
      
      if (result.results && result.results.length > 0) {
        // Try to find exact match first
        const exactMatch = result.results.find(
          r => r.title.toLowerCase() === searchTitle.toLowerCase()
        );
        if (exactMatch) return exactMatch;
        
        // Otherwise return first result
        return result.results[0];
      }
    } catch (err) {
      console.warn(`Failed to search on ${provider}:`, err);
      continue;
    }
  }
  
  return null;
}

// Get full anime data (search + info combined) for a given title
export async function getFullAnimeData(
  title: string,
  englishTitle?: string,
  provider: AnimeProvider = "zoro"
): Promise<ConsumetAnimeInfo | null> {
  try {
    const searchResult = await findAnimeOnConsumet(title, englishTitle, provider);
    
    if (!searchResult) return null;
    
    const info = await getAnimeInfoFromProvider(searchResult.id, provider);
    return info;
  } catch (err) {
    console.error("Failed to get full anime data:", err);
    return null;
  }
}

// Server options for Zoro/HiAnime
export const ZORO_SERVERS = ["vidstreaming", "vidcloud", "streamsb", "streamtape"];

// Fallback providers to try in order
export const PROVIDER_PRIORITY: AnimeProvider[] = ["zoro", "gogoanime", "animepahe"];
