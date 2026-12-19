import { useEffect } from 'react';
import { BrowserRouter, HashRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { ROUTER_MODE } from './config/site';
import { DataProvider } from './data/DataProvider';
import { TransitionProvider } from './components/TransitionLayer';
import { DataGate, HomeLayout, SiteLayout } from './components/Chrome';
import { DeskBackground } from './components/DeskBackground';
import { usePageMeta } from './lib/hooks';
import Home from './pages/Home';
import Work from './pages/Work';
import ProjectDetail from './pages/ProjectDetail';
import About from './pages/About';
import Archive from './pages/Archive';
import Contact from './pages/Contact';

/** 페이지가 바뀌면 맨 위로 (WORK는 자체적으로 위치를 복원) */
function ScrollManager() {
  const { pathname } = useLocation();
  useEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  }, []);
  useEffect(() => {
    if (pathname !== '/work') window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function NotFound() {
  usePageMeta('Not found | Design in Circulation');
  return (
    <div className="empty-state">
      <p className="eyebrow">404 · SIDE C DOES NOT EXIST</p>
      <h1 className="display">페이지를 찾을 수 없습니다.</h1>
      <Link className="btn" to="/">← HOME</Link>
    </div>
  );
}

export default function App() {
  const Router = ROUTER_MODE === 'browser' ? BrowserRouter : HashRouter;
  return (
    <DataProvider>
      <Router>
        <TransitionProvider>
          <ScrollManager />
          <DeskBackground />
          <div className="grain" aria-hidden="true" />
          <Routes>
            <Route element={<HomeLayout />}>
              <Route index element={<DataGate><Home /></DataGate>} />
            </Route>
            <Route element={<SiteLayout />}>
              <Route path="work" element={<Work />} />
              <Route path="work/:id" element={<ProjectDetail />} />
              <Route path="about" element={<About />} />
              <Route path="archive" element={<Archive />} />
              <Route path="contact" element={<Contact />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </TransitionProvider>
      </Router>
    </DataProvider>
  );
}
