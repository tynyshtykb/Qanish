import { lazy, Suspense, useEffect, type MouseEvent } from 'react';
import { HashRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import TopBar from './components/TopBar';
import SourcesDrawer from './components/SourcesDrawer';
import GuidedTour from './components/GuidedTour';
import ShanyrakLoader from './components/ShanyrakLoader';

// Code-split routes (the map chunk carries Leaflet; the method chunk carries Recharts).
const MapPage = lazy(() => import('./routes/MapPage'));
const TimelinePage = lazy(() => import('./routes/TimelinePage'));
const SourcesPage = lazy(() => import('./routes/SourcesPage'));
const QuizPage = lazy(() => import('./routes/QuizPage'));
const MethodPage = lazy(() => import('./routes/MethodPage'));
const YouthPage = lazy(() => import('./routes/YouthPage'));
const QrPage = lazy(() => import('./routes/QrPage'));
const PhotosPage = lazy(() => import('./routes/PhotosPage'));

function NotFound() {
  const { t } = useTranslation();
  return (
    <div className="page">
      <div className="page__narrow">
        <h1>{t('common.notFound')}</h1>
        <Link className="btn btn--primary" to="/">
          {t('common.toMap')}
        </Link>
      </div>
    </div>
  );
}

function Shell() {
  const { t } = useTranslation();
  const { pathname } = useLocation();

  useEffect(() => {
    if (pathname !== '/') window.scrollTo(0, 0);
  }, [pathname]);

  // With HashRouter a plain href="#main-content" would change the route, so focus by hand.
  const skip = (e: MouseEvent) => {
    e.preventDefault();
    const main = document.getElementById('main-content');
    main?.focus();
    main?.scrollIntoView();
  };

  return (
    <>
      <a href="#main-content" className="skip-link" onClick={skip}>
        {t('app.skip')}
      </a>
      <TopBar />
      <main id="main-content" tabIndex={-1} style={{ outline: 'none' }}>
        <Suspense fallback={<ShanyrakLoader />}>
          <Routes>
            <Route path="/" element={<MapPage />} />
            <Route path="/timeline" element={<TimelinePage />} />
            <Route path="/sources" element={<SourcesPage />} />
            <Route path="/quiz" element={<QuizPage />} />
            <Route path="/method" element={<MethodPage />} />
            <Route path="/youth" element={<YouthPage />} />
            <Route path="/qr" element={<QrPage />} />
            <Route path="/photos" element={<PhotosPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      <SourcesDrawer />
      <GuidedTour />
    </>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <HashRouter>
        <Shell />
      </HashRouter>
    </MotionConfig>
  );
}
