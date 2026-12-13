export type IrBrand = "lg" | "samsung";

export type IrCommand =
  | "power"
  | "input"
  | "volup"
  | "voldown"
  | "mute"
  | "chup"
  | "chdown"
  | "up"
  | "down"
  | "left"
  | "right"
  | "ok"
  | "back"
  | "home"
  | "play"
  | "pause"
  | "playpause"
  | "stop"
  | "rewind"
  | "forward"
  | "settings"
  | "exit";

export type IrBrandInfo = {
  id: IrBrand;
  label: string;
  hint: string;
  address: number;
};

export const IR_BRANDS: IrBrandInfo[] = [
  { id: "lg", label: "LG", hint: "LG / webOS", address: 0x04 },
  { id: "samsung", label: "Samsung", hint: "TV Samsung", address: 0x07 },
];

const LG_CODES: Partial<Record<IrCommand, number>> = {
  power: 0x08,
  input: 0x0b,
  volup: 0x02,
  voldown: 0x03,
  mute: 0x09,
  chup: 0x00,
  chdown: 0x01,
  up: 0x40,
  down: 0x41,
  left: 0x07,
  right: 0x06,
  ok: 0x44,
  back: 0x28,
  home: 0x43,
  play: 0xb0,
  pause: 0xba,
  playpause: 0xb0,
  stop: 0xb1,
  rewind: 0x8b,
  forward: 0x8a,
  settings: 0x43,
  exit: 0x5b,
};

const SAMSUNG_CODES: Partial<Record<IrCommand, number>> = {
  power: 0x02,
  input: 0x01,
  volup: 0x07,
  voldown: 0x0b,
  mute: 0x0f,
  chup: 0x12,
  chdown: 0x10,
  up: 0x60,
  down: 0x61,
  left: 0x65,
  right: 0x62,
  ok: 0x68,
  back: 0x58,
  home: 0x79,
  play: 0x47,
  pause: 0x4a,
  playpause: 0x47,
  stop: 0x46,
  rewind: 0x45,
  forward: 0x48,
  settings: 0x1a,
  exit: 0x2d,
};

const CODEBOOKS: Record<IrBrand, Partial<Record<IrCommand, number>>> = {
  lg: LG_CODES,
  samsung: SAMSUNG_CODES,
};

export function brandLabel(brand: IrBrand | string | undefined) {
  return IR_BRANDS.find((item) => item.id === brand)?.label ?? "IR";
}

/**
 * Builds a NEC frame: 9ms leader, 4.5ms space, 32 data bits (LSB first),
 * each bit 560us + (560us or 1690us), and a final 560us mark.
 */
export function necPattern(address: number, command: number) {
  const bytes = [address & 0xff, (address ^ 0xff) & 0xff, command & 0xff, (command ^ 0xff) & 0xff];
  const pattern: number[] = [9000, 4500];
  for (const byte of bytes) {
    for (let bit = 0; bit < 8; bit += 1) {
      pattern.push(560, (byte >> bit) & 1 ? 1690 : 560);
    }
  }
  pattern.push(560);
  return pattern;
}

export function irPattern(brand: IrBrand, command: IrCommand) {
  const info = IR_BRANDS.find((item) => item.id === brand);
  const code = CODEBOOKS[brand]?.[command];
  if (!info || code === undefined) return null;
  return {
    frequency: 38000,
    pattern: necPattern(info.address, code),
    label: `${info.label} · ${command}`,
  };
}

export function pickIrFrequency(
  frequencies: { min: number; max: number }[],
  preferred = 38000,
) {
  if (frequencies.length === 0) return preferred;
  if (
    frequencies.some(
      (range) => preferred >= range.min && preferred <= range.max,
    )
  ) {
    return preferred;
  }
  const closest = frequencies.reduce((best, current) => {
    const bestDistance =
      preferred < best.min ? best.min - preferred : preferred - best.max;
    const currentDistance =
      preferred < current.min
        ? current.min - preferred
        : preferred - current.max;
    return currentDistance < bestDistance ? current : best;
  });
  return Math.round((closest.min + closest.max) / 2000) * 1000;
}
