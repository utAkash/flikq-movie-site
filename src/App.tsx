import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { HomePage } from "@/pages/HomePage";
import { MoviesPage } from "@/pages/MoviesPage";
import { AnimePage } from "@/pages/AnimePage";
import { WebSeriesPage } from "@/pages/WebSeriesPage";
import { WatchlistPage } from "@/pages/WatchlistPage";
import { DetailPage } from "@/pages/DetailPage";
import { WatchlistProvider } from "@/context/WatchlistContext";
import { LanguageProvider } from "@/context/LanguageContext";

export default function App() {
  return (
    <BrowserRouter>
      <WatchlistProvider>
        <LanguageProvider>
          <Layout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/movies" element={<MoviesPage />} />
              <Route path="/anime" element={<AnimePage />} />
              <Route path="/web-series" element={<WebSeriesPage />} />
              <Route path="/watchlist" element={<WatchlistPage />} />
              <Route path="/title/:mediaType/:id" element={<DetailPage />} />
              <Route path="*" element={<HomePage />} />
            </Routes>
          </Layout>
        </LanguageProvider>
      </WatchlistProvider>
    </BrowserRouter>
  );
}
