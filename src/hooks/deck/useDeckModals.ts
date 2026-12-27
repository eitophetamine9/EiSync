import { useCallback, useState } from 'react';

export interface DeckModalsState {
  shortcutsOpen: boolean;
  zenModeOpen: boolean;
  commandPaletteOpen: boolean;
  accountSettingsOpen: boolean;
  mixtapesDrawerOpen: boolean;
  diagnosticsOpen: boolean;
  hasAnyModalOpen: boolean;
  setShortcutsOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setZenModeOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setCommandPaletteOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setAccountSettingsOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setMixtapesDrawerOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setDiagnosticsOpen: React.Dispatch<React.SetStateAction<boolean>>;
  closeAllModals: () => void;
}

export function useDeckModals(): DeckModalsState {
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [zenModeOpen, setZenModeOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [accountSettingsOpen, setAccountSettingsOpen] = useState(false);
  const [mixtapesDrawerOpen, setMixtapesDrawerOpen] = useState(false);
  const [diagnosticsOpen, setDiagnosticsOpen] = useState(false);

  const closeAllModals = useCallback(() => {
    setShortcutsOpen(false);
    setZenModeOpen(false);
    setCommandPaletteOpen(false);
    setAccountSettingsOpen(false);
    setMixtapesDrawerOpen(false);
    setDiagnosticsOpen(false);
  }, []);

  const hasAnyModalOpen =
    shortcutsOpen ||
    zenModeOpen ||
    commandPaletteOpen ||
    accountSettingsOpen ||
    mixtapesDrawerOpen ||
    diagnosticsOpen;

  return {
    shortcutsOpen,
    zenModeOpen,
    commandPaletteOpen,
    accountSettingsOpen,
    mixtapesDrawerOpen,
    diagnosticsOpen,
    hasAnyModalOpen,
    setShortcutsOpen,
    setZenModeOpen,
    setCommandPaletteOpen,
    setAccountSettingsOpen,
    setMixtapesDrawerOpen,
    setDiagnosticsOpen,
    closeAllModals,
  };
}
