export type NativeIrFrequencyRange = {
  min: number;
  max: number;
};

export type NativeNetworkInfo = {
  ip: string;
  prefixLength: number;
  gateway: string;
  interfaceName: string;
  dns: string[];
};

export type NativeHostScan = {
  ip: string;
  ports: number[];
};

export type NativeSsdpResponse = {
  ip: string;
  location: string;
  server: string;
  st: string;
  usn: string;
  raw: string;
};

export type NativeTransmitResult = {
  ok: boolean;
  error?: string;
};

export type PocoNativeModule = {
  hasIrEmitter(): boolean;
  getIrCarrierFrequencies(): NativeIrFrequencyRange[];
  transmitIr(frequency: number, pattern: number[]): NativeTransmitResult;
  getNetworkInfo(): NativeNetworkInfo | Record<string, never>;
  scanIps(
    ips: string[],
    ports: number[],
    timeoutMs: number,
    concurrency: number,
  ): Promise<NativeHostScan[]>;
  ssdpDiscover(timeoutMs: number): Promise<NativeSsdpResponse[]>;
};
