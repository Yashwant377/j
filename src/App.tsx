import { Suspense, lazy } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { BackToTop, LoadingScreen, ScrollProgress } from "@/components/layout/Extras";
import Home from "@/pages/Home";
import NotFound from "@/pages/NotFound";
import { EventDetail, EventsIndex } from "@/pages/EventsPages";

const AdminApp = lazy(() => import("@/admin/AdminApp"));

function PublicLayout() {
  const { pathname } = useLocation();
  return (
    <>
      <LoadingScreen />
      <ScrollProgress />
      <Navbar />
      <motion.main key={pathname.startsWith("/events") ? pathname : "/"} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
        <Routes>
          <Route index element={<Home />} />
          <Route path="events" element={<EventsIndex />} />
          <Route path="events/:slug" element={<EventDetail />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </motion.main>
      <Footer />
      <BackToTop />
    </>
  );
}

export default function App() {
  return (
    <Routes>
      <Route
        path="/admin/*"
        element={
          <Suspense fallback={<div className="grid min-h-screen place-items-center text-muted">Loading admin…</div>}>
            <AdminApp />
          </Suspense>
        }
      />
      <Route path="/*" element={<PublicLayout />} />
    </Routes>
  );
}
