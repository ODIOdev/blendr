import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import type { InternalRecord } from "@/lib/internal-db/internalDatabase";
import { AuthError, requirePlatformAdmin } from "@/lib/auth";

const DATA_DIR = path.join(process.cwd(), "data", "internal");
const DB_FILE = path.join(DATA_DIR, "database.json");

type StoreFile = {
  updatedAt: string;
  records: InternalRecord[];
};

async function ensureStore(): Promise<StoreFile> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(DB_FILE, "utf8");
    return JSON.parse(raw) as StoreFile;
  } catch {
    const empty: StoreFile = { updatedAt: new Date().toISOString(), records: [] };
    await fs.writeFile(DB_FILE, JSON.stringify(empty, null, 2), "utf8");
    return empty;
  }
}

async function writeStore(store: StoreFile) {
  store.updatedAt = new Date().toISOString();
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DB_FILE, JSON.stringify(store, null, 2), "utf8");
}

async function assertAdmin() {
  try {
    await requirePlatformAdmin();
  } catch (err) {
    // Local/dev: allow writes without auth so bins work before Supabase is wired.
    if (
      process.env.ALLOW_OPEN_DATA_BINS === "1" ||
      process.env.NODE_ENV !== "production"
    ) {
      return;
    }
    if (err instanceof AuthError) throw err;
    throw new AuthError("Platform admin required", 403);
  }
}

export async function GET() {
  try {
    await assertAdmin();
    const store = await ensureStore();
    return NextResponse.json(store);
  } catch (err) {
    const status = err instanceof AuthError ? err.status : 500;
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to read store" },
      { status },
    );
  }
}

export async function POST(request: Request) {
  try {
    await assertAdmin();
    const body = (await request.json()) as { records?: InternalRecord[] };
    const incoming = body.records ?? [];
    const store = await ensureStore();
    const byId = new Map(store.records.map((r) => [r.id, r]));
    for (const record of incoming) {
      byId.set(record.id, record);
    }
    store.records = [...byId.values()].sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt),
    );
    await writeStore(store);
    return NextResponse.json({ ok: true, count: store.records.length });
  } catch (err) {
    const status = err instanceof AuthError ? err.status : 500;
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to write store" },
      { status },
    );
  }
}

export async function DELETE(request: Request) {
  try {
    await assertAdmin();
    const id = new URL(request.url).searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "id required" }, { status: 400 });
    }
    const store = await ensureStore();
    store.records = store.records.filter((r) => r.id !== id);
    await writeStore(store);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const status = err instanceof AuthError ? err.status : 500;
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete" },
      { status },
    );
  }
}
