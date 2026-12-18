import { useEffect, useRef, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router';
import { App as CapApp } from '@capacitor/app';
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { BookHeart, ChartSpline, ChevronLeft, House, Leaf, Settings, Target } from 'lucide-react';
import { useStore } from '@/state/store';
import { cx } from './ui';

export function Page({ title, back, action, children, settings }: { title: string; back?: boolean | string; action?: ReactNode; children: ReactNode; settings?: boolean }) {
  const navigate = useNavigate();
  const goBack = () => {
    if (typeof back === 'string') navigate(back);
    else if (window.history.state?.idx > 0) navigate(-1);
    else navigate('/');
  };
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="pt-safe sticky top-0 z-30 bg-bg/95 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-xl items-center gap-1 px-2">
          {back ? (
            <button type="button" onClick={goBack} aria-label="Back" className="grid size-11 place-items-center rounded-full text-text active:bg-surface-2">
              <ChevronLeft className="size-6" />
            </button>
          ) : (
            <span className="w-3" />
          )}
          <h1 className="min-w-0 flex-1 truncate text-[1.15rem] font-bold">{title}</h1>
          {action}
          {settings && (
            <Link to="/settings" aria-label="Settings" className="grid size-11 place-items-center rounded-full text-muted active:bg-surface-2">
              <Settings className="size-5" />
            </Link>
          )}
        </div>
      </header>
      <main className={cx('mx-auto w-full max-w-xl flex-1 px-4 pt-2', back ? 'pb-safe mb-8' : 'pb-nav')}>{children}</main>
    </div>
  );
}

const TABS = [
  { to: '/', label: 'Today', icon: House, match: (p: string) => p === '/' || /^\/(check-in|plan)/.test(p) },
  { to: '/insights', label: 'Insights', icon: ChartSpline, match: (p: string) => /^\/(insights|history|reflection)/.test(p) },
  { to: '/recovery', label: 'Recovery', icon: Leaf, match: (p: string) => /^\/(recovery|exercise|toolkit)/.test(p) },
  { to: '/journal', label: 'Journal', icon: BookHeart, match: (p: string) => /^\/journal/.test(p) },
  { to: '/goals', label: 'Goals', icon: Target, match: (p: string) => /^\/goals/.test(p) },
];
export const TAB_ROOTS = TABS.map((t) => t.to);

export function BottomNav() {
  const { pathname } = useLocation();
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 backdrop-blur" aria-label="Main">
      <div className="mx-auto flex h-16 max-w-xl">
        {TABS.map(({ to, label, icon: Icon, match }) => {
          const active = match(pathname);
          return (
            <NavLink
              key={to}
              to={to}
              replace={active}
              className={cx('transition-soft flex flex-1 flex-col items-center justify-center gap-0.5 text-[0.72rem] font-semibold', active ? 'text-primary' : 'text-muted')}
              aria-current={active ? 'page' : undefined}
            >
              <span className={cx('transition-soft grid h-7 w-14 place-items-center rounded-full', active && 'bg-primary-soft')}>
                <Icon className="size-5" aria-hidden />
              </span>
              {label}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}

export function Toasts() {
  const { toasts } = useStore();
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex flex-col items-center gap-2 px-4" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 80px)' }} aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="animate-fade-up rounded-2xl bg-text px-4 py-2.5 text-sm font-medium text-bg shadow-lg">
          {t.text}
        </div>
      ))}
    </div>
  );
}

export function useApplyPrefs() {
  const { data } = useStore();
  const { theme, textSize, reduceMotion } = data.prefs;
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && mq.matches);
      document.documentElement.classList.toggle('dark', dark);
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#121614' : '#F6F5F1');
      if (Capacitor.isNativePlatform()) SystemBars.setStyle({ style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => {});
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);
  useEffect(() => {
    document.documentElement.classList.toggle('text-large', textSize === 'large');
    document.documentElement.classList.toggle('reduce-motion', reduceMotion);
  }, [textSize, reduceMotion]);
}

export function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

/** Back button: close a sheet -> go back -> tab root returns to Today -> on Today, press twice to exit. */
export function AndroidBackHandler() {
  const navigate = useNavigate();
  const location = useLocation();
  const { notify } = useStore();
  const lastPress = useRef(0);
  const loc = useRef(location);
  loc.current = location;
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const handle = CapApp.addListener('backButton', () => {
      if (document.querySelector('[role="dialog"][data-open="true"]')) {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        return;
      }
      const path = loc.current.pathname;
      if (path === '/' || path === '/welcome') {
        const now = Date.now();
        if (now - lastPress.current < 2000) CapApp.exitApp();
        else {
          lastPress.current = now;
          notify('Press back again to exit');
        }
        return;
      }
      if (TAB_ROOTS.includes(path)) navigate('/', { replace: true });
      else if (window.history.state?.idx > 0) navigate(-1);
      else navigate('/', { replace: true });
    });
    return () => {
      handle.then((h) => h.remove());
    };
  }, [navigate, notify]);
  return null;
}
