import { findLocation, nearestLocation } from "@/lib/locations";
import { getWeather } from "@/lib/weather";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const lat = searchParams.get("lat");
  const lon = searchParams.get("lon");
  let loc = findLocation(searchParams.get("loc"));
  let la: number | undefined;
  let lo: number | undefined;
  if (lat && lon && !Number.isNaN(Number(lat)) && !Number.isNaN(Number(lon))) {
    la = Number(lat);
    lo = Number(lon);
    loc = nearestLocation(la, lo);
  }
  try {
    const weather = await getWeather(loc, la, lo);
    return Response.json({ location: loc, weather });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}
