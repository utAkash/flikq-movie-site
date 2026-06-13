import type { MediaType, TmdbTitle } from "@/services/tmdb";

function includesGenre(item: TmdbTitle, genreId: number) {
  return Array.isArray(item.genre_ids) && item.genre_ids.includes(genreId);
}

function hasOriginCountry(item: TmdbTitle, code: string) {
  return Array.isArray(item.origin_country) && item.origin_country.includes(code);
}

export function isAnime(item: TmdbTitle): boolean {
  const lang = item.original_language;
  return includesGenre(item, 16) && (lang === "ja" || hasOriginCountry(item, "JP"));
}

export function isCartoon(item: TmdbTitle): boolean {
  return includesGenre(item, 16) && !isAnime(item);
}

export function isKDrama(item: TmdbTitle): boolean {
  const lang = item.original_language;
  return lang === "ko" || hasOriginCountry(item, "KR");
}

export function isCDrama(item: TmdbTitle): boolean {
  const lang = item.original_language;
  return lang === "zh" || hasOriginCountry(item, "CN");
}

export function getContentLabel(item: TmdbTitle, mediaType: MediaType): string {
  if (isAnime(item)) return "Anime";
  if (isKDrama(item)) return "K-Drama";
  if (isCDrama(item)) return "C-Drama";
  if (isCartoon(item)) return "Cartoon";
  if (mediaType === "movie") return "Movie";
  return "TV Series";
}
