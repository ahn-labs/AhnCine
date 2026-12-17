import type { WatchedMap } from '../types/movie';

export type DeletedWatchedMap = Record<string, string>;
export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error';

interface EventRecord {
  state: 'watched' | 'deleted';
  at: string;
  ms: number;
}

function parseMs(iso?: string | null): number {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

function pickLatestEvent(watchedAt?: string, deletedAt?: string): EventRecord | null {
  const wMs = parseMs(watchedAt);
  const dMs = parseMs(deletedAt);

  if (!watchedAt && !deletedAt) return null;
  if (watchedAt && (!deletedAt || wMs >= dMs)) {
    return { state: 'watched', at: watchedAt, ms: wMs };
  }
  return { state: 'deleted', at: deletedAt!, ms: dMs };
}

export function normalizeRemoteWatchedPayload(raw: unknown): {
  watched: WatchedMap;
  deleted: DeletedWatchedMap;
} {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { watched: {}, deleted: {} };
  }

  const obj = raw as Record<string, unknown>;
  const rawWatched =
    obj.watched && typeof obj.watched === 'object' && !Array.isArray(obj.watched)
      ? (obj.watched as Record<string, unknown>)
      : {};
  const rawDeleted =
    obj.deleted && typeof obj.deleted === 'object' && !Array.isArray(obj.deleted)
      ? (obj.deleted as Record<string, unknown>)
      : {};

  const watched: WatchedMap = {};
  for (const [k, v] of Object.entries(rawWatched)) {
    if (v && typeof v === 'object' && typeof (v as { watchedAt?: unknown }).watchedAt === 'string') {
      watched[k] = { watchedAt: (v as { watchedAt: string }).watchedAt };
    }
  }

  const deleted: DeletedWatchedMap = {};
  for (const [k, v] of Object.entries(rawDeleted)) {
    if (typeof v === 'string') {
      deleted[k] = v;
    }
  }

  return { watched, deleted };
}

export function mergeWatchedStates(
  localWatched: WatchedMap,
  localDeleted: DeletedWatchedMap,
  remoteWatched: WatchedMap,
  remoteDeleted: DeletedWatchedMap
): {
  watched: WatchedMap;
  deleted: DeletedWatchedMap;
  localChanged: boolean;
  remoteChanged: boolean;
} {
  const allKeys = new Set([
    ...Object.keys(localWatched),
    ...Object.keys(localDeleted),
    ...Object.keys(remoteWatched),
    ...Object.keys(remoteDeleted),
  ]);

  const mergedWatched: WatchedMap = {};
  const mergedDeleted: DeletedWatchedMap = {};
  let localChanged = false;
  let remoteChanged = false;

  for (const key of allKeys) {
    const localEv = pickLatestEvent(localWatched[key]?.watchedAt, localDeleted[key]);
    const remoteEv = pickLatestEvent(remoteWatched[key]?.watchedAt, remoteDeleted[key]);

    let winner: EventRecord | null = null;
    if (localEv && remoteEv) {
      winner = remoteEv.ms > localEv.ms ? remoteEv : localEv;
    } else {
      winner = localEv ?? remoteEv;
    }

    if (!winner) continue;

    if (winner.state === 'watched') {
      mergedWatched[key] = { watchedAt: winner.at };
      if (!localEv || localEv.state !== 'watched' || localEv.at !== winner.at) {
        localChanged = true;
      }
      if (!remoteEv || remoteEv.state !== 'watched' || remoteEv.at !== winner.at) {
        remoteChanged = true;
      }
    } else {
      mergedDeleted[key] = winner.at;
      if (!localEv || localEv.state !== 'deleted' || localEv.at !== winner.at) {
        localChanged = true;
      }
      if (!remoteEv || remoteEv.state !== 'deleted' || remoteEv.at !== winner.at) {
        remoteChanged = true;
      }
    }
  }

  return {
    watched: mergedWatched,
    deleted: mergedDeleted,
    localChanged,
    remoteChanged,
  };
}
