"use client";

import { useEffect } from "react";
import { ensureInternalDbSynced } from "@/hooks/use-internal-db";

/** Mount once under Providers to sync IndexedDB ↔ data/internal on boot. */
export function InternalDbSync() {
  useEffect(() => {
    void ensureInternalDbSynced();
  }, []);
  return null;
}
