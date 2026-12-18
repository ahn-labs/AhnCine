import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Cloud,
  CloudOff,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import type { SyncStatus } from '../utils/watchedSync';

interface HeaderProps {
  totalCount: number;
  watchedCount: number;
  filteredTotal: number;
  filteredWatched: number;
  isSyncConnected: boolean;
  syncStatus: SyncStatus;
  onOpenSync: () => void;
  isAdmin: boolean;
  onOpenAdmin: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

export function Header({
  totalCount,
  watchedCount,
  filteredTotal,
  filteredWatched,
  isSyncConnected,
  syncStatus,
  onOpenSync,
  isAdmin,
  onOpenAdmin,
  theme,
  onToggleTheme,
}: HeaderProps) {
  const headerRef = useRef<HTMLElement>(null);
  const [expandedHeight, setExpandedHeight] = useState<number | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);

  // Measure the expanded header height before compression so the document flow spacer
  // keeps a constant height and never shifts scrollY or triggers sticky height oscillation.
  useLayoutEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    setExpandedHeight(el.offsetHeight);
  }, []);

  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;

    const updateHeight = () => {
      if (!isScrolled || window.innerWidth >= 640) {
        setExpandedHeight(el.offsetHeight);
      }
    };

    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateHeight) : null;
    observer?.observe(el);
    window.addEventListener('resize', updateHeight, { passive: true });
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', updateHeight);
    };
  }, [isScrolled]);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setIsScrolled((prev) => {
        if (!prev && y > 60) return true;
        if (prev && y < 50) return false;
        return prev;
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const overallPercent =
    totalCount > 0 ? Math.round((watchedCount / totalCount) * 100) : 0;
  const filteredPercent =
    filteredTotal > 0 ? Math.round((filteredWatched / filteredTotal) * 100) : 0;
  const isFiltered = filteredTotal !== totalCount;
  const activeCount = isFiltered ? filteredWatched : watchedCount;
  const activeTotal = isFiltered ? filteredTotal : totalCount;
  const activePercent = isFiltered ? filteredPercent : overallPercent;

  const compactBtnClass =
    'inline-flex items-center gap-1 rounded-md border border-neutral-200 bg-neutral-100 px-1.5 py-1 text-[10px] font-medium text-neutral-700 transition hover:border-neutral-300 hover:bg-neutral-200/70 hover:text-neutral-950 sm:px-2 sm:py-1 sm:text-[11px] dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:border-neutral-700 dark:hover:bg-neutral-800 dark:hover:text-white';

  return (
    <div
      style={
        expandedHeight !== null
          ? { height: expandedHeight, overflowAnchor: 'none' }
          : { overflowAnchor: 'none' }
      }
    >
      <header
        ref={headerRef}
        className={`${
          expandedHeight !== null ? 'fixed top-0 right-0 left-0' : 'sticky top-0'
        } z-30 border-b border-neutral-200 bg-white/95 backdrop-blur-md transition-[padding] duration-200 dark:border-neutral-800/80 dark:bg-neutral-950/95`}
      >
      <div
        className={`mx-auto flex max-w-7xl flex-col px-3 transition-all duration-200 sm:gap-2.5 sm:px-6 sm:py-3.5 ${
          isScrolled ? 'gap-1 py-1.5' : 'gap-2 py-2.5'
        }`}
      >
        {/* Top Row: Brand title on left + compact utility buttons (Theme, Sync/Login) on top-right */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
            <img
              src={`${import.meta.env.BASE_URL}favicon.svg`}
              alt=""
              className={`shrink-0 transition-all duration-200 sm:h-9 sm:w-9 ${
                isScrolled ? 'h-6 w-6' : 'h-8 w-8'
              }`}
            />
            <div className="flex min-w-0 items-center gap-2">
              <h1
                className={`truncate font-bold tracking-tight text-neutral-900 transition-all duration-200 sm:text-xl dark:text-neutral-50 ${
                  isScrolled ? 'text-sm' : 'text-base'
                }`}
              >
                AhnCine
              </h1>
              <span className="hidden rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 sm:inline-flex dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
                영화제 · 명작 컬렉션
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            {isAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className={compactBtnClass}
                title="관리자: 영화제 수상작 추가"
              >
                <ShieldCheck className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                <span>관리</span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleTheme}
              className={compactBtnClass}
              title={theme === 'dark' ? '라이트 테마로 전환' : '다크 테마로 전환'}
              aria-label={theme === 'dark' ? '라이트 테마로 전환' : '다크 테마로 전환'}
            >
              {theme === 'dark' ? (
                <Sun className="h-3 w-3 text-amber-400" />
              ) : (
                <Moon className="h-3 w-3 text-neutral-700" />
              )}
              <span className="hidden sm:inline">{theme === 'dark' ? '라이트' : '다크'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenSync}
              className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-1 text-[10px] font-medium transition sm:px-2 sm:py-1 sm:text-[11px] ${
                syncStatus === 'error'
                  ? 'border-red-300 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-200 dark:hover:bg-red-500/20'
                  : isSyncConnected
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-200 dark:hover:bg-emerald-500/20'
                    : 'border-neutral-200 bg-neutral-100 text-neutral-700 hover:border-neutral-300 hover:bg-neutral-200/70 hover:text-neutral-950 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:border-neutral-700 dark:hover:bg-neutral-800 dark:hover:text-white'
              }`}
              title="Firebase 클라우드 시청 기록 동기화"
            >
              {syncStatus === 'syncing' ? (
                <RefreshCw className="h-3 w-3 animate-spin" />
              ) : isSyncConnected ? (
                <Cloud className="h-3 w-3" />
              ) : (
                <CloudOff className="h-3 w-3" />
              )}
              <span>
                {syncStatus === 'syncing'
                  ? '동기화'
                  : syncStatus === 'error'
                    ? '오류'
                    : isSyncConnected
                      ? '동기화됨'
                      : '로그인'}
              </span>
            </button>
          </div>
        </div>

        {/* Second Row: Subtitle + Watched Progress Bar */}
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <p
            className={`truncate text-[11px] text-neutral-500 sm:block sm:text-xs dark:text-neutral-400 ${
              isScrolled ? 'hidden' : 'block'
            }`}
          >
            주요 영화제 수상작 · 추천 명작 · 거장 컬렉션 아카이브
          </p>

          <div className="w-full sm:w-64">
            <div
              className={`flex items-center justify-between gap-2 sm:mb-1 sm:text-[11px] ${
                isScrolled ? 'mb-0 text-[10px]' : 'mb-1 text-[11px]'
              }`}
            >
              <span className="shrink-0 font-medium text-neutral-600 dark:text-neutral-300">
                {isFiltered ? '현재 조건 시청률' : '전체 시청률'}
              </span>
              {isScrolled && (
                <div className="h-1 min-w-0 flex-1 overflow-hidden rounded-full bg-neutral-200 sm:hidden dark:bg-neutral-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-500 to-amber-400 transition-all duration-300 dark:to-amber-300"
                    style={{ width: `${activePercent}%` }}
                  />
                </div>
              )}
              <span className="shrink-0 tabular-nums text-amber-700 dark:text-amber-300">
                <strong className="font-semibold">{activeCount}</strong> / {activeTotal}편 (
                {activePercent}%)
              </span>
            </div>
            <div
              className={`h-1.5 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800 ${
                isScrolled ? 'hidden sm:block' : 'block'
              }`}
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-500 to-amber-400 transition-all duration-300 dark:to-amber-300"
                style={{ width: `${activePercent}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </header>
    </div>
  );
}
