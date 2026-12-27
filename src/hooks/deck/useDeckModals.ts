import { useState } from 'react';

export interface DeckModalsState {
  shortcutsOpen: boolean;
  zenModeOpen: boolean;
  commandPaletteOpen: boolean;
  accountSettingsOpen: boolean;
  mixtapesDrawerOpen: boolean;
  hasAnyModalOpen: boolean;
  setShortcutsOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setZenModeOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setCommandPaletteOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setAccountSettingsOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setMixtapesDrawerOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

export function useDeckModals(): DeckModalsState {
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [zenModeOpen, setZenModeOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [accountSettingsOpen, setAccountSettingsOpen] = useState(false);
  const [mixtapesDrawerOpen, setMixtapesDrawerOpen] = useState(false);

  const hasAnyModalOpen =
    shortcutsOpen ||
    zenModeOpen ||
    commandPaletteOpen ||
    accountSettingsOpen ||
    mixtapesDrawerOpen;

  return {
    shortcutsOpen,
    zenModeOpen,
    commandPaletteOpen,
    accountSettingsOpen,
    mixtapesDrawerOpen,
    hasAnyModalOpen,
    setShortcutsOpen,
    setZenModeOpen,
    setCommandPaletteOpen,
    setAccountSettingsOpen,
    setMixtapesDrawerOpen,
  };
}
