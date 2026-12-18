import { useEffect } from "react";
import { Route, Routes } from "react-router-dom";
import Lenis from "lenis";
import { setLenis } from "./lib/lenis";
import Layout from "./components/Layout/Layout.jsx";
import HomePage from "./pages/HomePage/HomePage.jsx";
import ResearchPage from "./pages/ResearchPage/ResearchPage.jsx";
import ProjectDetail from "./pages/ProjectDetail/ProjectDetail.jsx";
import PublicationsPage from "./pages/PublicationsPage/PublicationsPage.jsx";
import PublicationRedirect from "./pages/PublicationsPage/PublicationRedirect.jsx";
import TeamPage from "./pages/TeamPage/TeamPage.jsx";
import TeamMemberDetail from "./pages/TeamMemberDetail/TeamMemberDetail.jsx";
import NewsPage from "./pages/NewsPage/NewsPage.jsx";
import EventsPage from "./pages/EventsPage/EventsPage.jsx";
import PostersPage from "./pages/PostersPage/PostersPage.jsx";
import CommunityContactPage from "./pages/CommunityContactPage/CommunityContactPage.jsx";
import NewsDetailPage from "./pages/NewsDetailPage/NewsDetailPage.jsx";
import CoursesPage from "./pages/CoursesPage/CoursesPage.jsx";
import CoursesDetailPage from "./pages/CoursesDetailPage/CoursesDetailPage.jsx";
import VisionPage from "./pages/VisionPage/VisionPage.jsx";
import StatusPage from "./pages/StatusPage/StatusPage.jsx";

const App = () => {
  useEffect(() => {
    const media = window.matchMedia(
      "(min-width: 768px) and (pointer: fine) and (prefers-reduced-motion: no-preference)"
    );
    let dispose = () => {};
    const update = () => {
      dispose();
      dispose = () => {};
      if (!media.matches) return;
      const lenis = new Lenis({
        smoothWheel: true,
        smoothTouch: false,
        lerp: 0.08,
      });
      setLenis(lenis);

      let rafId = 0;

      const onFrame = (time) => {
        lenis.raf(time);
        rafId = requestAnimationFrame(onFrame);
      };

      const visibility = () => {
        cancelAnimationFrame(rafId);
        if (!document.hidden) rafId = requestAnimationFrame(onFrame);
      };
      visibility();
      document.addEventListener("visibilitychange", visibility);
      dispose = () => {
        cancelAnimationFrame(rafId);
        document.removeEventListener("visibilitychange", visibility);
        setLenis(null);
        lenis.destroy();
      };
    };
    update();
    media.addEventListener("change", update);
    return () => {
      dispose();
      media.removeEventListener("change", update);
    };
  }, []);

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="/vision" element={<VisionPage />} />
        <Route path="/research" element={<ResearchPage />} />
        <Route path="/research/:slug" element={<ProjectDetail />} />
        <Route path="/publications" element={<PublicationsPage />} />
        <Route path="/publications/:slug" element={<PublicationRedirect />} />
        <Route path="/team" element={<TeamPage />} />
        <Route path="/team/:slug" element={<TeamMemberDetail />} />
        <Route path="/community/news" element={<NewsPage />} />
        <Route path="/community/events/:slug?" element={<EventsPage />} />
        <Route path="/community/posters" element={<PostersPage />} />
        <Route path="/community/courses" element={<CoursesPage />} />
        <Route path="/community/contact" element={<CommunityContactPage />} />
        <Route path="/community/news/:slug" element={<NewsDetailPage />} />
        <Route path="/community/courses/:slug" element={<CoursesDetailPage />} />
        <Route
          path="*"
          element={
            <StatusPage artwork="404" title="Page not found">
              The page you&apos;re looking for doesn&apos;t exist or has been moved.
            </StatusPage>
          }
        />
      </Route>
    </Routes>
  );
};

export default App;
