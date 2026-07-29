/**
 * Data bins — typed internal storage categories for admin/dashboard inputs.
 */

import {
  deleteRecord,
  exportAll,
  importMany,
  listRecords,
  newRecordId,
  putRecord,
  type InternalRecord,
} from "@/lib/internal-db/internalDatabase";

export type DataBinId =
  | "leads"
  | "notes"
  | "ops_tasks"
  | "feature_ideas"
  | "support_tickets"
  | "config_snapshots"
  | "demo_inputs";

export type DataBinDefinition = {
  id: DataBinId;
  label: string;
  description: string;
  fields: { key: string; label: string; type: "text" | "textarea" | "number" | "email" }[];
};

export const DATA_BINS: DataBinDefinition[] = [
  {
    id: "leads",
    label: "Leads",
    description: "Inbound studio / partner interest captured internally.",
    fields: [
      { key: "name", label: "Name", type: "text" },
      { key: "email", label: "Email", type: "email" },
      { key: "studio", label: "Studio / business", type: "text" },
      { key: "notes", label: "Notes", type: "textarea" },
    ],
  },
  {
    id: "notes",
    label: "Internal notes",
    description: "Ops notes that stay on this admin device.",
    fields: [
      { key: "title", label: "Title", type: "text" },
      { key: "body", label: "Body", type: "textarea" },
    ],
  },
  {
    id: "ops_tasks",
    label: "Ops tasks",
    description: "Internal checklist items for platform ops.",
    fields: [
      { key: "task", label: "Task", type: "text" },
      { key: "owner", label: "Owner", type: "text" },
      { key: "priority", label: "Priority", type: "text" },
    ],
  },
  {
    id: "feature_ideas",
    label: "Feature ideas",
    description: "Product ideas captured from demos and support.",
    fields: [
      { key: "title", label: "Title", type: "text" },
      { key: "details", label: "Details", type: "textarea" },
    ],
  },
  {
    id: "support_tickets",
    label: "Support tickets",
    description: "Lightweight internal ticket log.",
    fields: [
      { key: "subject", label: "Subject", type: "text" },
      { key: "contact", label: "Contact", type: "email" },
      { key: "status", label: "Status", type: "text" },
      { key: "details", label: "Details", type: "textarea" },
    ],
  },
  {
    id: "config_snapshots",
    label: "Config snapshots",
    description: "Saved platform config notes / fee snapshots.",
    fields: [
      { key: "label", label: "Label", type: "text" },
      { key: "json", label: "Payload", type: "textarea" },
    ],
  },
  {
    id: "demo_inputs",
    label: "Demo inputs",
    description: "Catch-all bin for demo form submissions.",
    fields: [
      { key: "label", label: "Label", type: "text" },
      { key: "value", label: "Value", type: "textarea" },
    ],
  },
];

export function getBin(binId: string): DataBinDefinition | undefined {
  return DATA_BINS.find((b) => b.id === binId);
}

export async function writeToBin(
  binId: DataBinId,
  payload: Record<string, unknown>,
  source = "admin",
): Promise<InternalRecord> {
  const now = new Date().toISOString();
  const record: InternalRecord = {
    id: newRecordId(),
    binId,
    payload,
    createdAt: now,
    updatedAt: now,
    source,
  };
  await putRecord(record);
  await mirrorToServer([record]).catch(() => {
    /* server mirror is best-effort */
  });
  return record;
}

export async function updateBinRecord(
  id: string,
  payload: Record<string, unknown>,
): Promise<InternalRecord | null> {
  const existing = (await listRecords()).find((r) => r.id === id);
  if (!existing) return null;
  const next: InternalRecord = {
    ...existing,
    payload,
    updatedAt: new Date().toISOString(),
  };
  await putRecord(next);
  await mirrorToServer([next]).catch(() => undefined);
  return next;
}

export async function removeFromBin(id: string): Promise<void> {
  await deleteRecord(id);
  await deleteOnServer(id).catch(() => undefined);
}

export async function listBin(binId: DataBinId): Promise<InternalRecord[]> {
  return listRecords(binId);
}

export async function getBinStats(): Promise<
  { binId: DataBinId; label: string; count: number }[]
> {
  const all = await listRecords();
  return DATA_BINS.map((bin) => ({
    binId: bin.id,
    label: bin.label,
    count: all.filter((r) => r.binId === bin.id).length,
  }));
}

/** Push local records to server JSON store (local/dev). */
export async function mirrorToServer(records: InternalRecord[]): Promise<void> {
  if (typeof window === "undefined") return;
  await fetch("/api/admin/data-bins", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ records }),
  });
}

async function deleteOnServer(id: string): Promise<void> {
  if (typeof window === "undefined") return;
  await fetch(`/api/admin/data-bins?id=${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

/** Pull server snapshot and merge into IndexedDB on app init. */
export async function syncFromServer(): Promise<{
  imported: number;
  local: number;
}> {
  if (typeof window === "undefined") {
    return { imported: 0, local: 0 };
  }

  const res = await fetch("/api/admin/data-bins", { method: "GET" });
  if (!res.ok) {
    const local = await exportAll();
    return { imported: 0, local: local.length };
  }

  const data = (await res.json()) as { records?: InternalRecord[] };
  const remote = data.records ?? [];
  if (remote.length) {
    await importMany(remote);
  }

  // Push any local-only rows back up
  const local = await exportAll();
  const remoteIds = new Set(remote.map((r) => r.id));
  const missing = local.filter((r) => !remoteIds.has(r.id));
  if (missing.length) {
    await mirrorToServer(missing).catch(() => undefined);
  }

  return { imported: remote.length, local: local.length };
}

export type { InternalRecord };
