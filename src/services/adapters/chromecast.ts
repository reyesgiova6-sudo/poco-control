import { CommandResult } from "@/domain/types";
import { fetchWithTimeout } from "@/lib/utils";

const DIAL_APPS: Record<string, string> = {
  youtube: "YouTube",
  netflix: "Netflix",
  spotify: "Spotify",
  prime: "Amazon",
};

export async function chromecastLaunch(
  host: string,
  app: string,
): Promise<CommandResult> {
  const dialName = DIAL_APPS[app.toLowerCase()] ?? app;
  try {
    const response = await fetchWithTimeout(
      `http://${host}:8008/apps/${encodeURIComponent(dialName)}`,
      { method: "POST", headers: { "Content-Type": "text/plain; charset=utf-8" } },
      4000,
    );
    if (response.ok) return { ok: true };
    return {
      ok: false,
      message: `El dispositivo respondió ${response.status}`,
    };
  } catch {
    return {
      ok: false,
      message: "No se pudo lanzar la app en el Chromecast",
    };
  }
}
