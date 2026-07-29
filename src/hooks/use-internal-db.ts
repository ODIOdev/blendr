"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import {
  DATA_BINS,
  getBinStats,
  listBin,
  removeFromBin,
  syncFromServer,
  writeToBin,
  type DataBinId,
  type InternalRecord,
} from "@/lib/internal-db/dataBins";

export type SyncStatus = "idle" | "syncing" | "ready" | "error";

type SyncState = {
  status: SyncStatus;
  counts: { imported: number; local: number };
};

let syncPromise: Promise<SyncState> | null = null;
const listeners = new Set<(state: SyncState) => void>();
let latest: SyncState = { status: "idle", counts: { imported: 0, local: 0 } };

function notify(state: SyncState) {
  latest = state;
  for (const listener of listeners) listener(state);
}

/** Starts once; shared across Providers + admin panel. */
export function ensureInternalDbSynced(): Promise<SyncState> {
  if (!syncPromise) {
    notify({ status: "syncing", counts: latest.counts });
    syncPromise = syncFromServer()
      .then((counts) => {
        const state: SyncState = { status: "ready", counts };
        notify(state);
        return state;
      })
      .catch(() => {
        const state: SyncState = { status: "error", counts: latest.counts };
        notify(state);
        return state;
      });
  }
  return syncPromise;
}

/** Call once on app boot to merge server JSON ↔ IndexedDB. */
export function useInternalDbInit() {
  const [state, setState] = useState<SyncState>(latest);

  useEffect(() => {
    listeners.add(setState);
    void ensureInternalDbSynced();
    return () => {
      listeners.delete(setState);
    };
  }, []);

  return state;
}

export function useDataBin(binId: DataBinId) {
  const [records, setRecords] = useState<InternalRecord[]>([]);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const rows = await listBin(binId);
      setRecords(rows);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load bin");
    }
  }, [binId]);

  useEffect(() => {
    void ensureInternalDbSynced().then(() => refresh());
  }, [refresh]);

  const save = useCallback(
    (payload: Record<string, unknown>, source = "admin") => {
      startTransition(async () => {
        try {
          await writeToBin(binId, payload, source);
          await refresh();
        } catch (err) {
          setError(err instanceof Error ? err.message : "Failed to save");
        }
      });
    },
    [binId, refresh],
  );

  const remove = useCallback(
    (id: string) => {
      startTransition(async () => {
        try {
          await removeFromBin(id);
          await refresh();
        } catch (err) {
          setError(err instanceof Error ? err.message : "Failed to delete");
        }
      });
    },
    [refresh],
  );

  return { records, save, remove, refresh, pending, error };
}

export function useBinStats() {
  const [stats, setStats] = useState<
    { binId: DataBinId; label: string; count: number }[]
  >([]);

  const refresh = useCallback(async () => {
    setStats(await getBinStats());
  }, []);

  useEffect(() => {
    void ensureInternalDbSynced().then(() => refresh());
  }, [refresh]);

  return { stats, refresh, bins: DATA_BINS };
}
