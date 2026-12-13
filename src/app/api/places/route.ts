import { searchPlaces } from "@/lib/astro/places";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q") ?? "";
  return Response.json(await searchPlaces(q.slice(0, 60)), { headers: { "cache-control": "public, max-age=86400" } });
}
