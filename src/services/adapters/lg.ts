import { Command, CommandResult, Device } from "@/domain/types";

const MANIFEST = {
  manifestVersion: 1,
  appVersion: "1.0.0",
  signed: {
    created: "20260101",
    appId: "com.pococontrol.app",
    vendorId: "com.reyesgiova",
    localizedAppNames: { "": "Poco Control" },
    localizedVendorNames: { "": "Poco Control" },
    permissions: [
      "CONTROL_POWER",
      "CONTROL_AUDIO",
      "CONTROL_INPUT_TV",
      "READ_TV_CURRENT_CHANNEL",
      "CONTROL_INPUT_MEDIA_PLAYBACK",
      "CONTROL_INPUT_JOYSTICK",
      "READ_INSTALLED_APPS",
      "READ_CURRENT_CHANNEL",
      "READ_RUNNING_APPS",
      "READ_TV_CURRENT_TIME",
      "WRITE_SETTINGS",
    ],
  },
  permissions: [
    "CONTROL_POWER",
    "CONTROL_AUDIO",
    "CONTROL_INPUT_TV",
    "READ_TV_CURRENT_CHANNEL",
    "CONTROL_INPUT_MEDIA_PLAYBACK",
    "CONTROL_INPUT_JOYSTICK",
    "READ_INSTALLED_APPS",
    "READ_CURRENT_CHANNEL",
    "READ_RUNNING_APPS",
    "READ_TV_CURRENT_TIME",
    "WRITE_SETTINGS",
  ],
};

type LgMessage = {
  id?: string;
  type?: string;
  payload?: Record<string, unknown>;
  error?: string;
};

type LgPairResult = CommandResult & { clientKey?: string };

function parseMessage(data: unknown): LgMessage | null {
  if (typeof data !== "string") return null;
  try {
    return JSON.parse(data) as LgMessage;
  } catch {
    return null;
  }
}

function registerPayload(clientKey?: string) {
  return {
    forcePairing: false,
    pairingType: "PROMPT",
    ...(clientKey ? { "client-key": clientKey } : {}),
    manifest: MANIFEST,
  };
}

export async function lgPair(host: string): Promise<LgPairResult> {
  return new Promise((resolve) => {
    let settled = false;
    let socket: WebSocket | null = null;
    const finish = (result: LgPairResult) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        socket?.close();
      } catch {
        // no-op
      }
      resolve(result);
    };
    const timer = setTimeout(
      () =>
        finish({
          ok: false,
          message:
            "La TV no respondió. Acepta la solicitud en la pantalla con el control.",
        }),
      60000,
    );

    try {
      socket = new WebSocket(`ws://${host}:3000`);
    } catch {
      finish({ ok: false, message: "No se pudo abrir la conexión con la TV." });
      return;
    }

    socket.onopen = () => {
      socket?.send(
        JSON.stringify({
          id: "register_0",
          type: "register",
          payload: registerPayload(),
        }),
      );
    };

    socket.onmessage = (event) => {
      const message = parseMessage(event.data);
      if (!message) return;
      if (message.type === "registered") {
        const clientKey = message.payload?.["client-key"];
        finish({
          ok: true,
          clientKey: typeof clientKey === "string" ? clientKey : undefined,
        });
        return;
      }
      if (message.type === "error") {
        finish({
          ok: false,
          message:
            message.error ??
            (typeof message.payload?.errorText === "string"
              ? message.payload.errorText
              : "La TV rechazó la vinculación."),
        });
      }
    };

    socket.onerror = () => {
      finish({
        ok: false,
        message:
          "No se pudo conectar. Verifica que la TV esté encendida y en la misma red.",
      });
    };

    socket.onclose = () => {
      if (!settled) {
        finish({
          ok: false,
          message: "La TV cerró la conexión antes de aceptar la vinculación.",
        });
      }
    };
  });
}

async function lgRequest(
  host: string,
  clientKey: string,
  uri: string,
  payload: Record<string, unknown> = {},
): Promise<{ ok: boolean; payload?: Record<string, unknown>; message?: string }> {
  return new Promise((resolve) => {
    let settled = false;
    let socket: WebSocket | null = null;
    const requestId = `req_${Date.now()}`;
    const finish = (result: {
      ok: boolean;
      payload?: Record<string, unknown>;
      message?: string;
    }) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        socket?.close();
      } catch {
        // no-op
      }
      resolve(result);
    };
    const timer = setTimeout(
      () => finish({ ok: false, message: "La TV no respondió al comando." }),
      7000,
    );

    try {
      socket = new WebSocket(`ws://${host}:3000`);
    } catch {
      finish({ ok: false, message: "No se pudo abrir la conexión con la TV." });
      return;
    }

    socket.onopen = () => {
      socket?.send(
        JSON.stringify({
          id: "register_0",
          type: "register",
          payload: registerPayload(clientKey),
        }),
      );
    };

    socket.onmessage = (event) => {
      const message = parseMessage(event.data);
      if (!message) return;
      if (message.type === "registered") {
        socket?.send(
          JSON.stringify({
            id: requestId,
            type: "request",
            uri,
            payload,
          }),
        );
        return;
      }
      if (message.type === "error") {
        finish({
          ok: false,
          message:
            message.error ??
            (typeof message.payload?.errorText === "string"
              ? message.payload.errorText
              : "La TV rechazó el comando. Vuelve a vincular."),
        });
        return;
      }
      if (message.id === requestId) {
        finish({ ok: true, payload: message.payload });
      }
    };

    socket.onerror = () => {
      finish({ ok: false, message: "Error de conexión con la TV." });
    };

    socket.onclose = () => {
      if (!settled) {
        finish({ ok: false, message: "La TV cerró la conexión." });
      }
    };
  });
}

async function pointerButton(
  host: string,
  clientKey: string,
  button: string,
): Promise<CommandResult> {
  const pointer = await lgRequest(
    host,
    clientKey,
    "ssap://com.webos.service.networkinput/getPointerInputSocket",
  );
  if (!pointer.ok) return { ok: false, message: pointer.message };
  const socketPath = pointer.payload?.socketPath;
  if (typeof socketPath !== "string") {
    return { ok: false, message: "La TV no entregó el socket de control." };
  }

  return new Promise((resolve) => {
    let settled = false;
    let socket: WebSocket | null = null;
    const finish = (result: CommandResult) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        socket?.close();
      } catch {
        // no-op
      }
      resolve(result);
    };
    const timer = setTimeout(
      () => finish({ ok: false, message: "La TV no respondió al botón." }),
      5000,
    );

    try {
      socket = new WebSocket(socketPath);
    } catch {
      finish({ ok: false, message: "No se pudo abrir el socket de botones." });
      return;
    }
    socket.onopen = () => {
      socket?.send(JSON.stringify({ type: "button", name: button }));
      setTimeout(() => finish({ ok: true }), 120);
    };
    socket.onerror = () => finish({ ok: false, message: "Error al enviar el botón." });
  });
}

const LG_KEYS: Record<string, string> = {
  up: "UP",
  down: "DOWN",
  left: "LEFT",
  right: "RIGHT",
  select: "ENTER",
  back: "BACK",
  home: "HOME",
  menu: "MENU",
  play: "PLAY",
  pause: "PAUSE",
  playpause: "PLAY",
  mute: "MUTE",
  chup: "CHANNELUP",
  chdown: "CHANNELDOWN",
  volup: "VOLUMEUP",
  voldown: "VOLUMEDOWN",
  exit: "EXIT",
  info: "INFO",
};

export async function lgCommand(
  device: Device,
  command: Command,
): Promise<CommandResult> {
  if (!device.host) return { ok: false, message: "Falta la IP de la TV." };
  const clientKey = device.meta?.clientKey;
  if (!clientKey) {
    return {
      ok: false,
      message: "Vincula la TV LG primero desde el detalle del dispositivo.",
    };
  }

  if (command.type === "power") {
    return lgRequest(
      device.host,
      clientKey,
      command.value ? "ssap://system/turnOn" : "ssap://system/turnOff",
    );
  }

  if (command.type === "volume") {
    const difference = command.value - device.volume;
    if (difference === 0) return { ok: true };
    const step = difference > 0 ? "VOLUMEUP" : "VOLUMEDOWN";
    const times = Math.min(5, Math.max(1, Math.abs(Math.round(difference / 2))));
    for (let index = 0; index < times; index += 1) {
      const result = await pointerButton(device.host, clientKey, step);
      if (!result.ok) return result;
    }
    return { ok: true };
  }

  if (command.type === "key") {
    const button = LG_KEYS[command.value];
    if (button) {
      return pointerButton(device.host, clientKey, button);
    }
    if (command.value === "power") {
      return lgRequest(device.host, clientKey, "ssap://system/turnOff");
    }
    return { ok: false, message: `Botón no soportado: ${command.value}` };
  }

  if (command.type === "launch") {
    return lgRequest(device.host, clientKey, "ssap://system.launcher/launch", {
      id: command.value,
    });
  }

  return { ok: false, message: "Comando no soportado por LG webOS." };
}
