import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { MediaType } from "@/services/tmdb";

export interface WatchlistItem {
  id: number;
  mediaType: MediaType;
  title: string;
  overview?: string;
  posterPath?: string | null;
  backdropPath?: string | null;
  year?: string;
  rating?: number;
  genres?: string[];
  originalLanguage?: string;
  contentLabel?: string;
}

export interface RecentlyViewedItem extends WatchlistItem {
  viewedAt: number;
}

interface WatchlistContextValue {
  watchlist: WatchlistItem[];
  recentlyViewed: RecentlyViewedItem[];
  addToWatchlist: (item: WatchlistItem) => void;
  removeFromWatchlist: (id: number, mediaType: MediaType) => void;
  isInWatchlist: (id: number, mediaType: MediaType) => boolean;
  trackViewed: (item: WatchlistItem) => void;
  clearHistory: () => void;
}

const WatchlistContext = createContext<WatchlistContextValue | undefined>(undefined);

const WATCHLIST_KEY = "flikq_watchlist_v1";
const RECENT_KEY = "flikq_recent_v1";

function safeParse<T>(value: string | null): T | undefined {
  if (!value) return undefined;
  try {
    return JSON.parse(value) as T;
  } catch {
    return undefined;
  }
}

export function WatchlistProvider({ children }: { children: ReactNode }) {
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>(() => {
    if (typeof window === "undefined") return [];
    return safeParse<WatchlistItem[]>(localStorage.getItem(WATCHLIST_KEY)) ?? [];
  });

  const [recentlyViewed, setRecentlyViewed] = useState<RecentlyViewedItem[]>(() => {
    if (typeof window === "undefined") return [];
    return safeParse<RecentlyViewedItem[]>(localStorage.getItem(RECENT_KEY)) ?? [];
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(WATCHLIST_KEY, JSON.stringify(watchlist));
    } catch {
      // ignore write errors
    }
  }, [watchlist]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(recentlyViewed));
    } catch {
      // ignore write errors
    }
  }, [recentlyViewed]);

  const addToWatchlist = useCallback((item: WatchlistItem) => {
    setWatchlist((prev) => {
      const exists = prev.some((w) => w.id === item.id && w.mediaType === item.mediaType);
      if (exists) return prev;
      return [item, ...prev];
    });
  }, []);

  const removeFromWatchlist = useCallback((id: number, mediaType: MediaType) => {
    setWatchlist((prev) => prev.filter((w) => !(w.id === id && w.mediaType === mediaType)));
  }, []);

  const isInWatchlist = useCallback(
    (id: number, mediaType: MediaType) =>
      watchlist.some((w) => w.id === id && w.mediaType === mediaType),
    [watchlist]
  );

  const trackViewed = useCallback((item: WatchlistItem) => {
    setRecentlyViewed((prev) => {
      const existingWithoutItem = prev.filter((r) => !(r.id === item.id && r.mediaType === item.mediaType));
      const next: RecentlyViewedItem = { ...item, viewedAt: Date.now() };
      const combined = [next, ...existingWithoutItem];
      return combined.slice(0, 20);
    });
  }, []);

  const clearHistory = useCallback(() => {
    setRecentlyViewed([]);
  }, []);

  const value: WatchlistContextValue = useMemo(
    () => ({
      watchlist,
      recentlyViewed,
      addToWatchlist,
      removeFromWatchlist,
      isInWatchlist,
      trackViewed,
      clearHistory,
    }),
    [watchlist, recentlyViewed, addToWatchlist, removeFromWatchlist, isInWatchlist, trackViewed, clearHistory]
  );

  return <WatchlistContext.Provider value={value}>{children}</WatchlistContext.Provider>;
}

export function useWatchlist() {
  const ctx = useContext(WatchlistContext);
  if (!ctx) throw new Error("useWatchlist must be used within WatchlistProvider");
  return ctx;
}
