import { Command, CommandResult } from "@/domain/types";
import { fetchWithTimeout } from "@/lib/utils";

type HuePairResult = CommandResult & { username?: string };

export async function huePair(host: string): Promise<HuePairResult> {
  try {
    const response = await fetchWithTimeout(
      `http://${host}/api`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ devicetype: "poco-control#poco" }),
      },
      6000,
    );
    const payload = (await response.json()) as {
      success?: { username?: string };
      error?: { description?: string; type?: number };
    }[];
    const first = payload?.[0];
    if (first?.success?.username) {
      return { ok: true, username: first.success.username };
    }
    const description = first?.error?.description ?? "Respuesta inesperada del puente";
    if (first?.error?.type === 101) {
      return {
        ok: false,
        message: "Presiona el botón físico del puente Hue y vuelve a intentar.",
      };
    }
    return { ok: false, message: description };
  } catch {
    return {
      ok: false,
      message: `No se pudo conectar con el puente en ${host}`,
    };
  }
}

export async function hueCommand(
  host: string,
  username: string,
  lightId: string,
  command: Command,
): Promise<CommandResult> {
  const body: Record<string, unknown> = {};
  if (command.type === "power") body.on = command.value;
  if (command.type === "brightness") {
    body.on = command.value > 0;
    body.bri = Math.max(1, Math.min(254, Math.round((command.value / 100) * 254)));
  }
  if (command.type === "key" && command.value === "power") {
    body.on = true;
  }
  if (Object.keys(body).length === 0) {
    return { ok: false, message: "Comando no soportado por Hue" };
  }

  try {
    const response = await fetchWithTimeout(
      `http://${host}/api/${username}/lights/${lightId}/state`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      },
      3000,
    );
    if (!response.ok) {
      return { ok: false, message: `Hue respondió ${response.status}` };
    }
    const payload = (await response.json()) as {
      error?: { description?: string };
    }[];
    const error = payload?.[0]?.error?.description;
    return error ? { ok: false, message: error } : { ok: true };
  } catch {
    return { ok: false, message: "El puente Hue no respondió" };
  }
}

