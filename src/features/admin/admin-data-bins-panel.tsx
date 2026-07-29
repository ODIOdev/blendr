"use client";

import { useMemo, useState } from "react";
import { format } from "date-fns";
import { Database, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  DATA_BINS,
  type DataBinId,
} from "@/lib/internal-db/dataBins";
import {
  useBinStats,
  useDataBin,
  useInternalDbInit,
} from "@/hooks/use-internal-db";
import { DataBinDemoForm } from "@/features/admin/data-bin-demo-form";

export function AdminDataBinsPanel() {
  const { status, counts } = useInternalDbInit();
  const { stats, refresh: refreshStats } = useBinStats();
  const [activeBin, setActiveBin] = useState<DataBinId>("leads");
  const bin = useMemo(
    () => DATA_BINS.find((b) => b.id === activeBin)!,
    [activeBin],
  );
  const { records, save, remove, pending, error, refresh } = useDataBin(activeBin);
  const [form, setForm] = useState<Record<string, string>>({});

  function onBinChange(next: DataBinId) {
    setActiveBin(next);
    setForm({});
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const payload: Record<string, unknown> = {};
    for (const field of bin.fields) {
      payload[field.key] = form[field.key]?.trim() ?? "";
    }
    save(payload, "admin-panel");
    setForm({});
    await refresh();
    await refreshStats();
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Data bins"
        description="Internal storage for admin-entered leads, notes, ops tasks, and demos. Saved in IndexedDB and mirrored to data/internal."
        actions={
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Database className="size-4" />
            <span>
              Sync: {status}
              {status === "ready"
                ? ` · ${counts.local} local / ${counts.imported} pulled`
                : null}
            </span>
          </div>
        }
      />

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <button
            key={s.binId}
            type="button"
            onClick={() => onBinChange(s.binId)}
            className={`blendr-card p-4 text-left transition ${
              activeBin === s.binId
                ? "ring-2 ring-primary"
                : "hover:bg-muted/40"
            }`}
          >
            <p className="text-xs text-muted-foreground">{s.label}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{s.count}</p>
          </button>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="blendr-card space-y-4 p-5">
          <div>
            <h3 className="font-semibold">{bin.label}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{bin.description}</p>
          </div>

          <form onSubmit={onSubmit} className="space-y-3">
            {bin.fields.map((field) => (
              <div key={field.key} className="space-y-1.5">
                <Label htmlFor={`bin-${field.key}`}>{field.label}</Label>
                {field.type === "textarea" ? (
                  <Textarea
                    id={`bin-${field.key}`}
                    value={form[field.key] ?? ""}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, [field.key]: e.target.value }))
                    }
                    rows={3}
                    required={field.key !== "notes" && field.key !== "details"}
                  />
                ) : (
                  <Input
                    id={`bin-${field.key}`}
                    type={field.type === "email" ? "email" : field.type === "number" ? "number" : "text"}
                    value={form[field.key] ?? ""}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, [field.key]: e.target.value }))
                    }
                    required={field.key !== "notes" && field.key !== "details"}
                  />
                )}
              </div>
            ))}
            {error ? (
              <p className="text-sm text-destructive">{error}</p>
            ) : null}
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Save to bin"}
            </Button>
          </form>
        </section>

        <section className="blendr-card space-y-4 p-5">
          <h3 className="font-semibold">Records</h3>
          <ul className="max-h-[28rem] space-y-3 overflow-y-auto">
            {records.map((row) => (
              <li
                key={row.id}
                className="rounded-lg border border-border p-3 text-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    {Object.entries(row.payload).map(([key, value]) => (
                      <p key={key} className="break-words">
                        <span className="text-muted-foreground">{key}: </span>
                        {String(value ?? "")}
                      </p>
                    ))}
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(row.updatedAt), "MMM d, yyyy · h:mm a")}
                      {row.source ? ` · ${row.source}` : null}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Delete record"
                    onClick={async () => {
                      remove(row.id);
                      await refreshStats();
                    }}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </li>
            ))}
            {!records.length ? (
              <li className="py-8 text-center text-sm text-muted-foreground">
                No records in this bin yet.
              </li>
            ) : null}
          </ul>
        </section>
      </div>

      <DataBinDemoForm
        onSaved={async () => {
          await refresh();
          await refreshStats();
        }}
      />
    </div>
  );
}
