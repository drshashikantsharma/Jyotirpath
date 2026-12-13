import "server-only";
import { promises as fs } from "fs";
import path from "path";
import type { DB } from "./types";
import { DEFAULT_SETTINGS } from "./defaults";

/**
 * Minimal JSON-file store for development and single-instance deployments.
 * All writes go through a single in-process queue, so read-modify-write is atomic
 * within one server process. Swap for Postgres (Supabase) before running more than one instance.
 */
const DATA_FILE = process.env.DATA_FILE ?? path.join(process.cwd(), ".data", "db.json");

let queue: Promise<unknown> = Promise.resolve();

function empty(): DB {
  return { settings: structuredClone(DEFAULT_SETTINGS), users: [], bookings: [], questions: [], otps: [] };
}

async function load(): Promise<DB> {
  try {
    const raw = await fs.readFile(/*turbopackIgnore: true*/ DATA_FILE, "utf8");
    const db = JSON.parse(raw) as DB;
    db.settings = { ...structuredClone(DEFAULT_SETTINGS), ...db.settings };
    return db;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return empty();
    throw e;
  }
}

async function save(db: DB) {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
  const tmp = `${DATA_FILE}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(db, null, 2));
  await fs.rename(tmp, DATA_FILE);
}

export async function read(): Promise<DB> {
  await queue.catch(() => {});
  return load();
}

export function write<T>(fn: (db: DB) => T | Promise<T>): Promise<T> {
  const run = queue.catch(() => {}).then(async () => {
    const db = await load();
    const result = await fn(db);
    await save(db);
    return result;
  });
  queue = run;
  return run;
}

export function newId(prefix: string) {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
}
