export interface ShortcutLabels {
  isMac: boolean;
  palette: string;
  copy: string;
  keymapLabel: string;
}

interface NavigatorWithUAData extends Navigator {
  userAgentData?: {
    platform?: string;
  };
}

export function isMacOS(): boolean {
  if (typeof window !== 'undefined') {
    const desktopPlatform = window.localbenchDesktop?.platform;
    if (desktopPlatform) {
      return desktopPlatform === 'darwin';
    }
  }

  if (typeof navigator === 'undefined') {
    return false;
  }

  const nav = navigator as NavigatorWithUAData;
  const uaPlatform = nav.userAgentData?.platform;
  if (uaPlatform) {
    return uaPlatform.toLowerCase() === 'macos';
  }

  if (navigator.platform) {
    return /mac/i.test(navigator.platform);
  }

  return /macintosh|mac os x/i.test(navigator.userAgent);
}

export function getShortcutLabels(isMac = isMacOS()): ShortcutLabels {
  return isMac
    ? {
        isMac: true,
        palette: 'Cmd+K',
        copy: 'Cmd+Shift+C',
        keymapLabel: 'macOS keymap',
      }
    : {
        isMac: false,
        palette: 'Ctrl+K',
        copy: 'Ctrl+Shift+C',
        keymapLabel: 'Windows default keymap',
      };
}
