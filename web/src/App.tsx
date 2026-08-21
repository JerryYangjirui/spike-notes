import { Routes, Route } from 'react-router-dom';
import Layout from './components/layout/Layout';
import HomePage from './pages/HomePage';
import CoursesPage from './pages/CoursesPage';
import SubjectPage from './pages/SubjectPage';
import BlogListPage from './pages/BlogListPage';
import BlogPostPage from './pages/BlogPostPage';
import TestimonialsPage from './pages/TestimonialsPage';
import HelpPage from './pages/HelpPage';
import PracticePage from './pages/PracticePage';
import VocabPage from './pages/VocabPage';
import VocabConsentGate from './components/VocabConsentGate';
import StatsPage from './pages/StatsPage';
import PrivacyPage from './pages/PrivacyPage';
import NotFoundPage from './pages/NotFoundPage';

/** Final route assembly (T11). All pages share the root Layout. */
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/courses" element={<CoursesPage />} />
        <Route path="/subject/:syllabus" element={<SubjectPage />} />
        <Route path="/blog" element={<BlogListPage />} />
        <Route path="/blog/:slug" element={<BlogPostPage />} />
        <Route path="/testimonials" element={<TestimonialsPage />} />
        <Route path="/help" element={<HelpPage />} />
        <Route path="/practice"  element={<PracticePage />} />
        <Route path="/vocab"    element={<VocabConsentGate><VocabPage /></VocabConsentGate>} />
        <Route path="/stats"    element={<StatsPage />} />
        <Route path="/privacy"  element={<PrivacyPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
