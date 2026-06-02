import { create } from 'zustand';
import { storage } from './storage';

export type LanguageCode = 'tr' | 'en';

interface LanguageState {
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => Promise<void>;
  loadLanguage: () => Promise<void>;
}

export const useLanguageStore = create<LanguageState>((set) => ({
  language: 'tr',
  setLanguage: async (lang: LanguageCode) => {
    try {
      await storage.setString('workseal_language', lang);
    } catch (e) {
      console.warn('[LanguageStore] Failed to save language:', e);
    }
    set({ language: lang });
  },
  loadLanguage: async () => {
    try {
      const savedLang = await storage.getString('workseal_language') as LanguageCode | null;
      set({ language: savedLang || 'tr' });
    } catch {
      set({ language: 'tr' });
    }
  },
}));
