import { connection } from "next/server";
import { read } from "@/lib/store";

/** Request-time settings read. connection() keeps the JSON file out of the static prerender. */
export async function getSettings() {
  await connection();
  return (await read()).settings;
}
