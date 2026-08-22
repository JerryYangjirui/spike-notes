import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import { CircularProgress, Box } from '@mui/material';
import Layout from './components/layout/Layout';
import HomePage from './pages/HomePage';
import VocabConsentGate from './components/VocabConsentGate';

/**
 * Final route assembly (T11). All pages share the root Layout.
 *
 * 性能：首屏只加载 Layout + HomePage；其余页面按路由懒加载（React.lazy），
 * 把原先 2.9MB 的单 bundle 拆成多个 chunk，打开首页只下载首页代码。
 */
const CoursesPage = lazy(() => import('./pages/CoursesPage'));
const SubjectPage = lazy(() => import('./pages/SubjectPage'));
const BlogListPage = lazy(() => import('./pages/BlogListPage'));
const BlogPostPage = lazy(() => import('./pages/BlogPostPage'));
const TestimonialsPage = lazy(() => import('./pages/TestimonialsPage'));
const HelpPage = lazy(() => import('./pages/HelpPage'));
const PracticePage = lazy(() => import('./pages/PracticePage'));
const VocabPage = lazy(() => import('./pages/VocabPage'));
const StatsPage = lazy(() => import('./pages/StatsPage'));
const PrivacyPage = lazy(() => import('./pages/PrivacyPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

function RouteFallback() {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '40vh' }}>
      <CircularProgress size={32} sx={{ color: '#6D58FF' }} />
    </Box>
  );
}

export default function App() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/courses" element={<CoursesPage />} />
          <Route path="/subject/:syllabus" element={<SubjectPage />} />
          <Route path="/blog" element={<BlogListPage />} />
          <Route path="/blog/:slug" element={<BlogPostPage />} />
          <Route path="/testimonials" element={<TestimonialsPage />} />
          <Route path="/help" element={<HelpPage />} />
          <Route path="/practice" element={<PracticePage />} />
          <Route path="/vocab" element={<VocabConsentGate><VocabPage /></VocabConsentGate>} />
          <Route path="/stats" element={<StatsPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
