import { useEffect, useState } from 'react';
import {
  Check,
  Cloud,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  RefreshCw,
  Unlink,
  X,
} from 'lucide-react';
import {
  GIST_FILENAME,
  GITHUB_TOKEN_CREATE_URL,
  type GistSyncConfig,
  type SyncStatus,
} from '../utils/gistSync';

interface GistSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  syncConfig: GistSyncConfig | null;
  syncStatus: SyncStatus;
  syncError: string | null;
  watchedCount: number;
  onConnect: (token: string, gistId?: string) => Promise<{
    username: string;
    gistId: string;
    watchedCount: number;
  }>;
  onDisconnect: () => void;
  onSyncNow: () => Promise<{
    watchedCount: number;
    pulledChanges: boolean;
    pushedChanges: boolean;
  } | null>;
  onToast: (message: string) => void;
}

export function GistSyncModal({
  isOpen,
  onClose,
  syncConfig,
  syncStatus,
  syncError,
  watchedCount,
  onConnect,
  onDisconnect,
  onSyncNow,
  onToast,
}: GistSyncModalProps) {
  const [token, setToken] = useState('');
  const [gistId, setGistId] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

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
  const formattedLastSync = syncConfig?.lastSyncedAt
    ? new Date(syncConfig.lastSyncedAt).toLocaleString('ko-KR')
    : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setSubmitting(true);
    try {
      const res = await onConnect(token, gistId);
      setToken('');
      setGistId('');
      onToast(`@${res.username} GitHub Gist와 연결되었습니다 (${res.watchedCount}편 동기화).`);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : '연결에 실패했습니다.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleManualSync = async () => {
    setLocalError(null);
    try {
      const res = await onSyncNow();
      if (res) {
        onToast(`동기화 완료 (${res.watchedCount}편 반영).`);
      }
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : '동기화에 실패했습니다.');
    }
  };

  const handleCopyGistId = async () => {
    if (!syncConfig?.gistId) return;
    try {
      await navigator.clipboard.writeText(syncConfig.gistId);
      setCopiedId(true);
      window.setTimeout(() => setCopiedId(false), 1800);
    } catch {
      onToast('클립보드 복사에 실패했습니다.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-6 dark:bg-black/80"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="GitHub Gist 관람 기록 동기화"
    >
      <div
        className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-neutral-200 bg-white p-4 shadow-2xl sm:p-6 dark:border-neutral-800 dark:bg-neutral-950"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
              <Cloud className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-neutral-900 sm:text-lg dark:text-white">
                GitHub Gist 관람 기록 동기화
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                비공개 Gist({GIST_FILENAME})로 PC·모바일 기록을 자동 동기화합니다.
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

        {syncConfig ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-xs sm:p-4 dark:border-emerald-500/25 dark:bg-emerald-500/5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-300">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 dark:bg-emerald-400" />
                  연결됨 {syncConfig.username ? `(@${syncConfig.username})` : ''}
                </span>
                <span className="text-neutral-600 tabular-nums dark:text-neutral-300">
                  저장된 관람 기록 <strong className="text-neutral-900 dark:text-white">{watchedCount}</strong>편
                </span>
              </div>

              <div className="mt-3 space-y-1.5 text-neutral-600 dark:text-neutral-400">
                <div className="flex items-center justify-between gap-2">
                  <span>Gist ID:</span>
                  <div className="flex items-center gap-1.5">
                    <code className="max-w-[170px] truncate rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-neutral-800 border border-neutral-200 sm:max-w-none dark:border-transparent dark:bg-neutral-900 dark:text-neutral-200">
                      {syncConfig.gistId}
                    </code>
                    <button
                      type="button"
                      onClick={handleCopyGistId}
                      title="Gist ID 복사"
                      className="rounded-md border border-neutral-200 bg-white p-1 text-neutral-600 hover:border-neutral-300 hover:text-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:border-neutral-700 dark:hover:text-white"
                    >
                      {copiedId ? <Check className="h-3 w-3 text-emerald-500 dark:text-emerald-400" /> : <Copy className="h-3 w-3" />}
                    </button>
                    <a
                      href={`https://gist.github.com/${syncConfig.gistId}`}
                      target="_blank"
                      rel="noreferrer"
                      title="GitHub에서 Gist 열기"
                      className="rounded-md border border-neutral-200 bg-white p-1 text-neutral-600 hover:border-neutral-300 hover:text-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:border-neutral-700 dark:hover:text-white"
                    >
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
                {formattedLastSync && (
                  <div className="flex items-center justify-between gap-2">
                    <span>마지막 동기화:</span>
                    <span className="text-neutral-800 tabular-nums dark:text-neutral-300">{formattedLastSync}</span>
                  </div>
                )}
              </div>
            </div>

            {(localError || syncError) && (
              <div className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200">
                {localError || syncError}
              </div>
            )}

            <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
              다른 기기(모바일/PC)에서도 동일한 GitHub 계정으로 발급한 토큰만 입력하면 기존 Gist를 자동으로 찾아 동기화됩니다.
              영화를 체크/해제할 때마다 약 1초 뒤 자동 반영되며, 탭으로 돌아올 때도 최신 상태를 확인합니다.
            </p>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  onDisconnect();
                  onToast('GitHub Gist 연결을 해제했습니다. (로컬 관람 기록은 유지됩니다)');
                }}
                disabled={isBusy}
                className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-neutral-100 px-3.5 py-2 text-xs font-medium text-neutral-700 transition hover:border-red-300 hover:text-red-700 disabled:opacity-50 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:border-red-500/40 dark:hover:text-red-200"
              >
                <Unlink className="h-3.5 w-3.5" />
                <span>연결 해제</span>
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
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-3.5 text-xs leading-relaxed text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900/60 dark:text-neutral-300">
              <p className="font-semibold text-neutral-900 dark:text-neutral-100">설정 방법 (최초 1회)</p>
              <ol className="mt-1.5 list-decimal space-y-1 pl-4 text-neutral-600 dark:text-neutral-400">
                <li>
                  아래 버튼으로 GitHub에서 <code className="font-semibold text-amber-700 dark:font-normal dark:text-amber-300">gist</code> 권한만 체크된 토큰을 발급받으세요.
                </li>
                <li>발급된 토큰을 아래에 입력하고 연결하면 비공개 Gist가 자동 검색(또는 생성)됩니다.</li>
                <li>다른 기기에서도 같은 토큰만 입력하면 기존 기록과 자동 병합됩니다.</li>
              </ol>
              <a
                href={GITHUB_TOKEN_CREATE_URL}
                target="_blank"
                rel="noreferrer"
                className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800 transition hover:bg-amber-100 dark:border-amber-500/35 dark:bg-amber-500/10 dark:text-amber-200 dark:hover:bg-amber-500/20"
              >
                <span>GitHub Gist 토큰 발급받기</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>

            <div>
              <label
                htmlFor="gist-token-input"
                className="block text-xs font-medium text-neutral-700 dark:text-neutral-300"
              >
                GitHub Personal Access Token <span className="text-amber-600 dark:text-amber-400">*</span>
              </label>
              <div className="relative mt-1.5">
                <input
                  id="gist-token-input"
                  type={showToken ? 'text' : 'password'}
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="ghp_... 또는 github_pat_..."
                  autoComplete="off"
                  className="w-full rounded-xl border border-neutral-200 bg-neutral-100/80 py-2 pr-10 pl-3 text-xs text-neutral-900 placeholder-neutral-400 outline-none transition focus:border-amber-500/60 sm:text-sm dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 dark:placeholder-neutral-500"
                />
                <button
                  type="button"
                  onClick={() => setShowToken((prev) => !prev)}
                  aria-label={showToken ? '토큰 숨기기' : '토큰 보기'}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200"
                >
                  {showToken ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
              <p className="mt-1 text-[11px] text-neutral-500">
                입력한 토큰은 현재 브라우저의 localStorage에만 저장되며 외부 서버로 전송되지 않습니다.
              </p>
            </div>

            <div>
              <label
                htmlFor="gist-id-input"
                className="block text-xs font-medium text-neutral-700 dark:text-neutral-300"
              >
                Gist ID <span className="text-neutral-500">(선택 사항)</span>
              </label>
              <input
                id="gist-id-input"
                type="text"
                value={gistId}
                onChange={(e) => setGistId(e.target.value)}
                placeholder="비워두면 자동으로 찾거나 새 비공개 Gist 생성"
                autoComplete="off"
                className="mt-1.5 w-full rounded-xl border border-neutral-200 bg-neutral-100/80 px-3 py-2 text-xs text-neutral-900 placeholder-neutral-400 outline-none transition focus:border-amber-500/60 sm:text-sm dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 dark:placeholder-neutral-500"
              />
            </div>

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
                type="submit"
                disabled={isBusy || !token.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-semibold text-neutral-950 transition hover:bg-amber-300 disabled:opacity-50"
              >
                {isBusy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Cloud className="h-3.5 w-3.5" />
                )}
                <span>{isBusy ? '연결 중...' : '연결 및 동기화'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
