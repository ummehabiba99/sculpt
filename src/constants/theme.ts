import { useColorScheme } from 'react-native';

const light = {
  bg: '#F4F5F9',
  card: '#FFFFFF',
  cardAlt: '#ECEEF4',
  text: '#11131A',
  dim: '#6B7385',
  border: '#E1E4EC',
  primary: '#F2541B',
  onPrimary: '#FFFFFF',
  primarySoft: '#FFE9DF',
  success: '#16A34A',
  warn: '#D97706',
  danger: '#DC2626',
  water: '#0EA5E9',
  protein: '#8B5CF6',
  steps: '#10B981',
  figure: '#1E2330',
  figureFar: '#AEB5C4',
  equipment: '#7C8AA5',
  stage: '#E9ECF3',
};

const dark: typeof light = {
  bg: '#0B0D12',
  card: '#151922',
  cardAlt: '#1E2430',
  text: '#F3F4F7',
  dim: '#98A1B3',
  border: '#272E3C',
  primary: '#FF6B35',
  onPrimary: '#FFFFFF',
  primarySoft: '#3A2118',
  success: '#22C55E',
  warn: '#F59E0B',
  danger: '#EF4444',
  water: '#38BDF8',
  protein: '#A78BFA',
  steps: '#34D399',
  figure: '#F3F4F7',
  figureFar: '#566074',
  equipment: '#6F7C96',
  stage: '#10141C',
};

export const Palette = { light, dark };
export type Colors = typeof light;
export type ColorName = keyof Colors;

export function useColors(): Colors {
  return useColorScheme() === 'dark' ? dark : light;
}

export const Space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const Radius = { sm: 10, md: 16, lg: 22, pill: 999 } as const;
