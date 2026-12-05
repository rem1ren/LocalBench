import { useState, useCallback, useEffect, useRef, type ReactNode } from 'react';
import type { ToolActionHandle, ToolId } from './types/tool';
import { DEFAULT_PINNED_TOOLS, TOOL_BY_ID } from './tools/registry';
import { isMacOS } from './lib/platform';
import { useLocalStorage } from './hooks/useLocalStorage';
import { useTheme } from './hooks/useTheme';
import { Sidebar } from './components/layout/Sidebar';
import { ToolHeader } from './components/layout/ToolHeader';
import { StatusBar } from './components/layout/StatusBar';
import { CommandPalette } from './components/overlays/CommandPalette';
import { ShortcutsModal } from './components/overlays/ShortcutsModal';
import { JwtDecoderTool } from './tools/JwtDecoderTool';
import { JsonToYamlTool } from './tools/JsonToYamlTool';
import { Base64Tool } from './tools/Base64Tool';
import { UrlEncodeTool } from './tools/UrlEncodeTool';
import { UuidUlidTool } from './tools/UuidUlidTool';
import { HashGeneratorTool } from './tools/HashGeneratorTool';
import { JsonFormatterTool } from './tools/JsonFormatterTool';
import { TextDiffTool } from './tools/TextDiffTool';
import { SqlFormatterTool } from './tools/SqlFormatterTool';
import { UnixTimestampTool } from './tools/UnixTimestampTool';
import { CronExplainerTool } from './tools/CronExplainerTool';
import { RegexTesterTool } from './tools/RegexTesterTool';

export function App() {
  const { theme, toggleTheme } = useTheme();
  const [activeToolId, setActiveToolId] = useLocalStorage<ToolId>(
    'localbench:active-tool',
    'jwt-decoder'
  );
  const [pinnedIds, setPinnedIds] = useLocalStorage<ToolId[]>(
    'localbench:pinned',
    DEFAULT_PINNED_TOOLS
  );
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [headerActions, setHeaderActions] = useState<ReactNode>(null);
  const [toast, setToast] = useState<string | null>(null);

  const actionsRef = useRef<ToolActionHandle | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const activeTool = TOOL_BY_ID[activeToolId] ?? TOOL_BY_ID['jwt-decoder'];
  const isPinned = pinnedIds.includes(activeTool.id);

  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2200);
  }, []);

  const registerActions = useCallback((actions: ToolActionHandle) => {
    actionsRef.current = actions;
  }, []);

  const handleTogglePin = useCallback(() => {
    setPinnedIds((prev) => {
      const exists = prev.includes(activeTool.id);
      if (exists) {
        notify(`Unpinned ${activeTool.title}`);
        return prev.filter((id) => id !== activeTool.id);
      }
      notify(`Pinned ${activeTool.title}`);
      return [...prev, activeTool.id];
    });
  }, [activeTool, setPinnedIds, notify]);

  const handleSelectTool = useCallback(
    (id: ToolId) => {
      if (id === activeTool.id) return;
      setHeaderActions(null);
      setActiveToolId(id);
    },
    [activeTool.id, setActiveToolId]
  );

  const handleCopyActive = useCallback(() => {
    actionsRef.current?.copyPrimary();
  }, []);

  const handleClearActive = useCallback(() => {
    actionsRef.current?.clear();
    notify('Cleared active input');
  }, [notify]);

  useEffect(() => {
    document.title = `${activeTool.title} — LocalBench`;
  }, [activeTool.title]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target !== null &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      const isMac = isMacOS();
      const primaryModifier = isMac
        ? e.metaKey && !e.ctrlKey && !e.altKey
        : (e.ctrlKey || e.metaKey) && !e.altKey;

      // Ctrl+K / Cmd+K -> Command Palette
      if (primaryModifier && !e.shiftKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShortcutsOpen(false);
        setPaletteOpen((open) => !open);
        return;
      }

      // Ctrl+Shift+C / Cmd+Shift+C -> Copy primary output
      if (primaryModifier && e.shiftKey && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        handleCopyActive();
        return;
      }

      // ? -> Keyboard shortcuts modal (when not typing)
      if (e.key === '?' && !isEditable && !paletteOpen) {
        e.preventDefault();
        setShortcutsOpen((open) => !open);
        return;
      }

      // Esc -> Dismiss modals/drawer first, else clear active tool
      if (e.key === 'Escape') {
        if (paletteOpen) {
          e.preventDefault();
          setPaletteOpen(false);
        } else if (shortcutsOpen) {
          e.preventDefault();
          setShortcutsOpen(false);
        } else if (mobileMenuOpen) {
          e.preventDefault();
          setMobileMenuOpen(false);
        } else {
          e.preventDefault();
          handleClearActive();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [paletteOpen, shortcutsOpen, mobileMenuOpen, handleCopyActive, handleClearActive]);

  const commonProps = {
    onRegisterActions: registerActions,
    onNotify: notify,
    setHeaderActions,
  };

  const renderTool = () => {
    switch (activeTool.id) {
      case 'jwt-decoder':
        return <JwtDecoderTool {...commonProps} />;
      case 'json-to-yaml':
        return <JsonToYamlTool {...commonProps} />;
      case 'base64':
        return <Base64Tool {...commonProps} />;
      case 'url-encode':
        return <UrlEncodeTool {...commonProps} />;
      case 'uuid-ulid':
        return <UuidUlidTool {...commonProps} />;
      case 'hash-generator':
        return <HashGeneratorTool {...commonProps} />;
      case 'json-formatter':
        return <JsonFormatterTool {...commonProps} />;
      case 'text-diff':
        return <TextDiffTool {...commonProps} />;
      case 'sql-formatter':
        return <SqlFormatterTool {...commonProps} />;
      case 'unix-timestamp':
        return <UnixTimestampTool {...commonProps} />;
      case 'cron-explainer':
        return <CronExplainerTool {...commonProps} />;
      case 'regex-tester':
        return <RegexTesterTool {...commonProps} />;
    }
  };

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-bg-canvas text-text-primary">
      <div className="flex-1 min-h-0 flex overflow-hidden">
        <Sidebar
          activeToolId={activeTool.id}
          pinnedIds={pinnedIds}
          onSelectTool={handleSelectTool}
          onOpenPalette={() => setPaletteOpen(true)}
          onOpenShortcuts={() => setShortcutsOpen(true)}
          theme={theme}
          onToggleTheme={toggleTheme}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        <main className="flex-1 min-w-0 min-h-0 flex flex-col bg-bg-canvas overflow-hidden">
          <ToolHeader
            tool={activeTool}
            isPinned={isPinned}
            onTogglePin={handleTogglePin}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            actions={headerActions}
          />

          <div className="flex-1 min-h-0 overflow-y-auto p-4 lg:p-6 flex flex-col">
            <div className="w-full max-w-[1600px] mx-auto flex-1 min-h-0 flex flex-col">
              {renderTool()}
            </div>
          </div>
        </main>
      </div>

      <StatusBar toast={toast} onOpenPalette={() => setPaletteOpen(true)} />

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        activeToolId={activeTool.id}
        onSelectTool={handleSelectTool}
        theme={theme}
        onToggleTheme={toggleTheme}
        onClearActive={handleClearActive}
        onCopyActive={handleCopyActive}
        onOpenShortcuts={() => setShortcutsOpen(true)}
      />

      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
    </div>
  );
}
