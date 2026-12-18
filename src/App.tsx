import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router';
import { StoreProvider, useStore } from '@/state/store';
import { AndroidBackHandler, BottomNav, ScrollToTop, Toasts, useApplyPrefs } from '@/components/layout';
import Onboarding from '@/pages/Onboarding';
import Home from '@/pages/Home';
import CheckInPage from '@/pages/CheckIn';
import Plan from '@/pages/Plan';
import Insights from '@/pages/Insights';
import History from '@/pages/History';
import Reflection from '@/pages/Reflection';
import Recovery from '@/pages/Recovery';
import ExercisePage from '@/pages/Exercise';
import Toolkit from '@/pages/Toolkit';
import Journal from '@/pages/Journal';
import JournalEdit from '@/pages/JournalEdit';
import Goals from '@/pages/Goals';
import Settings from '@/pages/Settings';
import Support from '@/pages/Support';
import Privacy from '@/pages/Privacy';
import { TAB_ROOTS } from '@/components/layout';
import { RecoveredNotice } from '@/pages/RecoveredNotice';

function Shell() {
  useApplyPrefs();
  const { data } = useStore();
  const { pathname } = useLocation();
  if (!data.prefs.onboarded && pathname !== '/welcome' && pathname !== '/privacy') return <Navigate to="/welcome" replace />;
  return (
    <>
      <ScrollToTop />
      <AndroidBackHandler />
      <Routes>
        <Route path="/welcome" element={<Onboarding />} />
        <Route path="/" element={<Home />} />
        <Route path="/check-in" element={<CheckInPage />} />
        <Route path="/plan" element={<Plan />} />
        <Route path="/insights" element={<Insights />} />
        <Route path="/history" element={<History />} />
        <Route path="/reflection" element={<Reflection />} />
        <Route path="/recovery" element={<Recovery />} />
        <Route path="/exercise/:id" element={<ExercisePage />} />
        <Route path="/toolkit" element={<Toolkit />} />
        <Route path="/journal" element={<Journal />} />
        <Route path="/journal/new" element={<JournalEdit />} />
        <Route path="/journal/:id" element={<JournalEdit />} />
        <Route path="/goals" element={<Goals />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/support" element={<Support />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {TAB_ROOTS.includes(pathname) && <BottomNav />}
      <Toasts />
      <RecoveredNotice />
    </>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <HashRouter>
        <Shell />
      </HashRouter>
    </StoreProvider>
  );
}
