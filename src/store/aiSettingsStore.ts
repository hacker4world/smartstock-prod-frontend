import { create } from "zustand";
import {
  getAiAgentSettings,
  updateAiAgentSettings,
} from "@/services/ai-agent.service";

interface AiSettingsState {
  /** Whether the AI agent is enabled according to the backend. */
  enabled: boolean;
  /** True while a settings request is in flight. */
  loading: boolean;
  /** True once at least one settings request has completed. */
  initialized: boolean;
  /** True while an enable/disable update is in flight. */
  updating: boolean;
  fetchSettings: () => Promise<void>;
  setEnabled: (enabled: boolean) => Promise<boolean>;
}

export const useAiSettingsStore = create<AiSettingsState>((set) => ({
  enabled: false,
  loading: false,
  initialized: false,
  updating: false,

  fetchSettings: async () => {
    set({ loading: true });
    try {
      const settings = await getAiAgentSettings();
      set({
        enabled: Boolean(settings?.enabled),
        loading: false,
        initialized: true,
      });
    } catch {
      set({ loading: false, initialized: true });
    }
  },

  setEnabled: async (enabled) => {
    set({ updating: true });
    try {
      const settings = await updateAiAgentSettings(enabled);
      const nextEnabled = Boolean(settings?.enabled);
      set({ enabled: nextEnabled, updating: false });
      return nextEnabled;
    } catch (error) {
      set({ updating: false });
      throw error;
    }
  },
}));
