import { create } from "zustand";

interface UIState {
  /** mobile: whether the chat panel (vs the sidebar list) is showing */
  mobilePanelOpen: boolean;
  setMobilePanelOpen: (open: boolean) => void;
  profileModalUserId: string | null;
  openProfileModal: (userId: string) => void;
  closeProfileModal: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  mobilePanelOpen: false,
  setMobilePanelOpen: (open) => set({ mobilePanelOpen: open }),
  profileModalUserId: null,
  openProfileModal: (userId) => set({ profileModalUserId: userId }),
  closeProfileModal: () => set({ profileModalUserId: null }),
}));
