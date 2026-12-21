export type Weather = {
  temperature: number;
  wind: number;
  code: number;
  isDay: boolean;
  time: string;
};

export type WeatherKind = "clear" | "cloudy" | "fog" | "rain" | "snow" | "storm" | "unknown";

export function weatherCondition(code: number): { kind: WeatherKind; label: string } {
  if (code === 0) return { kind: "clear", label: "clear" };
  if (code === 1) return { kind: "clear", label: "mostly clear" };
  if (code === 2) return { kind: "cloudy", label: "partly cloudy" };
  if (code === 3) return { kind: "cloudy", label: "overcast" };
  if ([45, 48].includes(code)) return { kind: "fog", label: "foggy" };
  if ([51, 53, 55, 56, 57].includes(code)) return { kind: "rain", label: "drizzly" };
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return { kind: "rain", label: "rainy" };
  if ([71, 73, 75, 77, 85, 86].includes(code)) return { kind: "snow", label: "snowy" };
  if ([95, 96, 99].includes(code)) return { kind: "storm", label: "stormy" };
  return { kind: "unknown", label: "unclear" };
}

export type TemperatureFeel = "freezing" | "cold" | "cool" | "mild" | "warm" | "hot";

export function temperatureFeel(celsius: number): TemperatureFeel {
  if (celsius <= 0) return "freezing";
  if (celsius <= 8) return "cold";
  if (celsius <= 15) return "cool";
  if (celsius <= 21) return "mild";
  if (celsius <= 27) return "warm";
  return "hot";
}

export function parseWeather(data: unknown): Weather {
  const current = (data as { current?: Record<string, unknown> } | null)?.current;
  if (!current || typeof current.temperature_2m !== "number" ||
    typeof current.wind_speed_10m !== "number" || typeof current.weather_code !== "number" ||
    (current.is_day !== 0 && current.is_day !== 1) || typeof current.time !== "string" ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(current.time) ||
    !Number.isFinite(current.temperature_2m) || !Number.isFinite(current.wind_speed_10m) ||
    !Number.isFinite(current.weather_code) || current.wind_speed_10m < 0) {
    throw new Error("Invalid weather response");
  }
  return {
    temperature: current.temperature_2m,
    wind: current.wind_speed_10m,
    code: current.weather_code,
    isDay: current.is_day === 1,
    time: current.time,
  };
}

const PREVIEW_CODES: Record<string, number> = {
  clear: 0, cloudy: 3, fog: 45, rain: 63, snow: 73, storm: 95,
};

// `?sky=rain&temp=-2&night=1&wind=25` previews any weather without waiting for it.
export function weatherPreview(search: string): Weather | null {
  const params = new URLSearchParams(search);
  const sky = params.get("sky");
  if (!sky || !(sky in PREVIEW_CODES)) return null;
  const temperature = Number(params.get("temp") ?? 12);
  const wind = Number(params.get("wind") ?? 6);
  return {
    temperature: Number.isFinite(temperature) ? temperature : 12,
    wind: Number.isFinite(wind) && wind >= 0 ? wind : 6,
    code: PREVIEW_CODES[sky],
    isDay: params.get("night") !== "1",
    time: "2026-01-01T12:00",
  };
}

export const AMSTERDAM_WEATHER_URL = "https://api.open-meteo.com/v1/forecast?latitude=52.3676&longitude=4.9041&current=temperature_2m,is_day,weather_code,wind_speed_10m&timezone=Europe%2FAmsterdam";
