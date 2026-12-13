import { useEffect, useState } from "react";
import * as Battery from "expo-battery";
import * as Network from "expo-network";

/**
 * Small wrappers around expo-battery/expo-network that avoid their web listeners.
 * The hooks from those packages crash on web in SDK 58 (`addListener is not a
 * function`), so we read the values once and refresh on mount instead.
 */
export function usePhoneBattery() {
  const [level, setLevel] = useState(-1);

  useEffect(() => {
    let active = true;
    Battery.getBatteryLevelAsync()
      .then((value) => {
        if (active) setLevel(value);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return level;
}

export function usePhoneNetwork() {
  const [state, setState] = useState<{
    connected: boolean;
    type: string | null;
    ip: string | null;
  }>({ connected: false, type: null, ip: null });

  useEffect(() => {
    let active = true;
    Promise.all([
      Network.getNetworkStateAsync().catch(() => null),
      Network.getIpAddressAsync().catch(() => null),
    ]).then(([network, ip]) => {
      if (!active) return;
      setState({
        connected: Boolean(network?.isConnected),
        type: network?.type ?? null,
        ip: ip && ip !== "0.0.0.0" ? ip : null,
      });
    });
    return () => {
      active = false;
    };
  }, []);

  return state;
}
