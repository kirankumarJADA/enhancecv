import { lazy, Suspense, useLayoutEffect } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import Landing from './pages/Landing';
const Policy = lazy(() => import('./pages/Policy'));
const PublicBuilder = lazy(() => import('./pages/PublicBuilder'));
const Jobs = lazy(() => import('./pages/Jobs'));
const Applications = lazy(() => import('./pages/Applications'));
const Interview = lazy(() => import('./pages/Interview'));
const LinkedIn = lazy(() => import('./pages/LinkedIn'));
const PrepareApplication = lazy(() => import('./pages/PrepareApplication'));

export default function App() {
  const { pathname, hash } = useLocation();
  const navigation = useNavigationType();
  useLayoutEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else if (navigation !== 'POP') window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname, hash, navigation]);

  return (
    <Suspense fallback={<p role="status" className="p-12 text-center text-ink-600">Loading workspace…</p>}>
    <Routes>
      {/* Primary Public, Login-Free CV & ATS Workflows */}
      <Route path="/" element={<Landing />} />
      <Route path="/privacy" element={<Policy page="privacy" />} />
      <Route path="/terms" element={<Policy page="terms" />} />
      <Route path="/builder" element={<PublicBuilder />} />
      <Route path="/ats" element={<Navigate to="/builder?mode=ats" replace />} />
      <Route path="/check-ats" element={<Navigate to="/builder?mode=ats" replace />} />
      <Route path="/tailor" element={<Navigate to="/builder?mode=improve" replace />} />

      {/* Unified Application Workflow (Phase 9O) */}
      <Route path="/prepare-application" element={<PrepareApplication />} />
      <Route path="/prepare" element={<Navigate to="/prepare-application" replace />} />

      {/* Public Job Discovery & Application Tracking (Phase 9E) - 100% Free, No Login Required */}
      <Route path="/jobs" element={<Jobs />} />
      <Route path="/jobs-discovery" element={<Navigate to="/jobs" replace />} />
      <Route path="/applications" element={<Applications />} />
      <Route path="/tracker" element={<Navigate to="/applications" replace />} />

      {/* Public AI Interview Preparation & Mock Interview Coach (Phase 9F) */}
      <Route path="/interview" element={<Interview />} />
      <Route path="/interview/:id" element={<Interview />} />
      <Route path="/interview-prep" element={<Navigate to="/interview" replace />} />

      {/* Public LinkedIn Profile Optimization (Phase 9G) */}
      <Route path="/linkedin" element={<LinkedIn />} />
      <Route path="/linkedin-optimizer" element={<Navigate to="/linkedin" replace />} />

      {/* Redirect obsolete auth and stateful routes cleanly to the public builder */}
      <Route path="/login" element={<Navigate to="/builder" replace />} />
      <Route path="/signup" element={<Navigate to="/builder" replace />} />
      <Route path="/onboarding" element={<Navigate to="/builder" replace />} />
      <Route path="/forgot-password" element={<Navigate to="/builder" replace />} />
      <Route path="/reset-password" element={<Navigate to="/builder" replace />} />
      <Route path="/verify-email" element={<Navigate to="/builder" replace />} />
      <Route path="/app/*" element={<Navigate to="/builder" replace />} />
      <Route path="/app" element={<Navigate to="/builder" replace />} />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </Suspense>
  );
}
