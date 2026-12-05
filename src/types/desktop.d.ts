export interface LocalBenchDesktopBridge {
  platform: string;
}

declare global {
  interface Window {
    localbenchDesktop?: LocalBenchDesktopBridge;
  }
}

export {};
