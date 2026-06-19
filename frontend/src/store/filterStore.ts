import { create } from 'zustand';

export type Preset = '7d' | '30d' | '90d' | '6m' | '1y' | '3y' | '5y' | 'all';

interface FilterState {
  preset: Preset;
  plantId: string | undefined;
  setPreset: (p: Preset) => void;
  setPlantId: (id: string | undefined) => void;
}

export const useFilterStore = create<FilterState>((set) => ({
  preset: '90d',
  plantId: undefined,
  setPreset: (preset) => set({ preset }),
  setPlantId: (plantId) => set({ plantId }),
}));

export const PRESET_OPTIONS: { value: Preset; label: string }[] = [
  { value: '7d', label: '7 Days' },
  { value: '30d', label: '30 Days' },
  { value: '90d', label: '90 Days' },
  { value: '6m', label: '6 Months' },
  { value: '1y', label: '1 Year' },
  { value: '3y', label: '3 Years' },
  { value: '5y', label: '5 Years' },
  { value: 'all', label: 'All Time' },
];
