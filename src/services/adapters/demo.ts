import { Command, Device, CommandResult } from "@/domain/types";
import { delay } from "@/lib/utils";

/**
 * Demo adapter: keeps the UI fully explorable without hardware.
 * It simulates realistic latency without random failures.
 */
export async function demoCommand(
  _device: Device,
  _command: Command,
): Promise<CommandResult> {
  await delay(240);
  return { ok: true };
}
