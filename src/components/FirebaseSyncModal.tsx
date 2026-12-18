import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  Check,
  Cloud,
  Copy,
  Loader2,
  LogIn,
  LogOut,
  RefreshCw,
  X,
} from 'lucide-react';
import type { SyncStatus } from '../utils/watchedSync';

interface FirebaseSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  isConfigured: boolean;
  user: User | null;
  syncStatus: SyncStatus;
  syncError: string | null;
  lastSyncedAt: string | null;
  watchedCount: number;
  onLogin: () => Promise<User | null>;
  onLogout: () => Promise<void>;
  onSyncNow: () => Promise<{ watchedCount: number } | null>;
  onToast: (message: string) => void;
}

export function FirebaseSyncModal({
  isOpen,
  onClose,
  isConfigured,
  user,
  syncStatus,
  syncError,
  lastSyncedAt,
  watchedCount,
  onLogin,
  onLogout,
  onSyncNow,
  onToast,
}: FirebaseSyncModalProps) {
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [copiedUid, setCopiedUid] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setLocalError(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isBusy = submitting || syncStatus === 'syncing';
  const formattedLastSync = lastSyncedAt
    ? new Date(lastSyncedAt).toLocaleString('ko-KR')
    : null;

  const handleLogin = async () => {
    setLocalError(null);
    setSubmitting(true);
    try {
      const signedInUser = await onLogin();
      if (signedInUser) {
        onToast(`${signedInUser.email || signedInUser.displayName || 'Google'} 계정으로 동기화를 시작합니다.`);
      }
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Google 로그인에 실패했습니다.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleManualSync = async () => {
    setLocalError(null);
    try {
      const res = await onSyncNow();
      if (res) {
        onToast(`Firebase 동기화 완료 (${res.watchedCount}편 반영).`);
      }
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : '동기화에 실패했습니다.');
    }
  };

  const handleLogout = async () => {
    setLocalError(null);
    setSubmitting(true);
    try {
      await onLogout();
      onToast('로그아웃했습니다. (로컬 시청 기록은 유지됩니다)');
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : '로그아웃에 실패했습니다.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-6 dark:bg-black/80"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Firebase 시청 기록 동기화"
    >
      <div
        className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-neutral-200 bg-white p-4 shadow-2xl sm:p-6 dark:border-neutral-800 dark:bg-neutral-950"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
              <Cloud className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-neutral-900 sm:text-lg dark:text-white">
                시청 기록 클라우드 동기화
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Firebase · Google 계정 기반 실시간 동기화
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="rounded-lg p-1.5 text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!isConfigured ? (
          <div className="mt-5 space-y-3">
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
              <div className="flex items-center gap-1.5 font-semibold">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>Firebase 설정이 아직 연결되지 않았습니다</span>
              </div>
              <p className="mt-1.5 text-[11px] opacity-90">
                프로젝트 루트 <code className="rounded bg-white/70 px-1 py-0.5 dark:bg-neutral-900">.env</code> 또는 배포 환경 변수에{' '}
                <code className="rounded bg-white/70 px-1 py-0.5 dark:bg-neutral-900">VITE_FIREBASE_*</code> 값을 설정하면 Google 로그인 동기화가 활성화됩니다.
              </p>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-neutral-200 bg-neutral-100 px-4 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-200 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800"
              >
                닫기
              </button>
            </div>
          </div>
        ) : user ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-xs sm:p-4 dark:border-emerald-500/25 dark:bg-emerald-500/5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-300">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 dark:bg-emerald-400" />
                  실시간 동기화 연결됨
                </span>
                <span className="text-neutral-600 tabular-nums dark:text-neutral-300">
                  <strong className="text-neutral-900 dark:text-white">{watchedCount}</strong>편 저장됨
                </span>
              </div>

              <div className="mt-3 flex items-center gap-2.5">
                {user.photoURL && (
                  <img
                    src={user.photoURL}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="h-8 w-8 rounded-full border border-neutral-200 dark:border-neutral-700"
                  />
                )}
                <div className="min-w-0 flex-1">
                  {user.displayName && (
                    <p className="truncate text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                      {user.displayName}
                    </p>
                  )}
                  <p className="truncate text-[11px] text-neutral-600 dark:text-neutral-400">
                    {user.email || user.uid}
                  </p>
                </div>
              </div>

              {formattedLastSync && (
                <div className="mt-2.5 flex items-center justify-between border-t border-emerald-200/70 pt-2 text-[11px] text-neutral-600 dark:border-emerald-500/20 dark:text-neutral-400">
                  <span>마지막 동기화</span>
                  <span className="tabular-nums text-neutral-800 dark:text-neutral-300">
                    {formattedLastSync}
                  </span>
                </div>
              )}

              <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-neutral-500 dark:text-neutral-400">
                <span>사용자 UID</span>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(user.uid);
                      setCopiedUid(true);
                      window.setTimeout(() => setCopiedUid(false), 1800);
                    } catch {
                      onToast('UID 복사에 실패했습니다.');
                    }
                  }}
                  title="UID 복사 (관리자 등록용)"
                  className="inline-flex items-center gap-1 rounded bg-white/80 px-1.5 py-0.5 font-mono text-[10px] text-neutral-700 hover:text-neutral-950 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:text-white"
                >
                  <span className="max-w-[140px] truncate">{user.uid}</span>
                  {copiedUid ? (
                    <Check className="h-3 w-3 text-emerald-500" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                </button>
              </div>
            </div>

            {(localError || syncError) && (
              <div className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200">
                {localError || syncError}
              </div>
            )}

            <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
              PC와 모바일에서 같은 Google 계정으로 로그인하면 영화를 체크·해제할 때마다 실시간으로 자동 반영됩니다.
            </p>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={handleLogout}
                disabled={isBusy}
                className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-neutral-100 px-3.5 py-2 text-xs font-medium text-neutral-700 transition hover:border-red-300 hover:text-red-700 disabled:opacity-50 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:border-red-500/40 dark:hover:text-red-200"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>로그아웃</span>
              </button>

              <button
                type="button"
                onClick={handleManualSync}
                disabled={isBusy}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-semibold text-neutral-950 transition hover:bg-amber-300 disabled:opacity-60"
              >
                {isBusy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                <span>{isBusy ? '동기화 중...' : '지금 동기화'}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
              Google 계정으로 로그인하면 PC와 모바일에서 시청 여부를 실시간으로 동기화할 수 있습니다.
              현재 이 브라우저에 저장된 기록({watchedCount}편)은 로그인 즉시 안전하게 병합됩니다.
            </p>

            {(localError || syncError) && (
              <div className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200">
                {localError || syncError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-neutral-200 bg-neutral-100 px-4 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-200 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800"
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleLogin}
                disabled={isBusy}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-semibold text-neutral-950 transition hover:bg-amber-300 disabled:opacity-60"
              >
                {isBusy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <LogIn className="h-3.5 w-3.5" />
                )}
                <span>{isBusy ? '로그인 중...' : 'Google로 로그인'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
