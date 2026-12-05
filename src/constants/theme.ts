import { Platform, type TextStyle } from 'react-native';

// ---------------------------------------------------------------------------
// Palette — the single source of truth for Still's visual language.
// Warm, natural, low saturation. Design less. Feel more.
// ---------------------------------------------------------------------------
export const palette = {
  background: '#F7F6F2',
  text: '#292B28',
  secondaryText: '#888A84',
  forest: '#243B32',
  sage: '#A6B5A0',
  sageDeep: '#657561',
  softGreen: '#E1E9E2',
  sand: '#EEE4D9',
  lavender: '#E8E5ED',
  warmCard: '#F0EEE5',
  divider: '#E8E6DF',
  playerDark: '#202923',
  danger: '#9B6961',
} as const;

export type Colors = {
  background: string;
  surface: string;
  surfaceStrong: string;
  text: string;
  secondary: string;
  accent: string;
  accentDark: string;
  forest: string;
  softGreen: string;
  sand: string;
  lavender: string;
  warmCard: string;
  divider: string;
  border: string;
  inverse: string;
  danger: string;
};

export const lightColors: Colors = {
  background: palette.background,
  surface: palette.warmCard,
  surfaceStrong: '#E8E5DC',
  text: palette.text,
  secondary: palette.secondaryText,
  accent: palette.sage,
  accentDark: palette.sageDeep,
  forest: palette.forest,
  softGreen: palette.softGreen,
  sand: palette.sand,
  lavender: palette.lavender,
  warmCard: palette.warmCard,
  divider: palette.divider,
  border: palette.divider,
  inverse: palette.background,
  danger: palette.danger,
};

export const darkColors: Colors = {
  background: palette.playerDark,
  surface: '#292F2B',
  surfaceStrong: '#343B36',
  text: '#F1F0EA',
  secondary: '#A5ADA5',
  accent: palette.sage,
  accentDark: '#C0CDBA',
  forest: '#2E4339',
  softGreen: '#2F3A33',
  sand: '#3D3A30',
  lavender: '#34323C',
  warmCard: '#292F2B',
  divider: '#3A423C',
  border: '#3A423C',
  inverse: palette.playerDark,
  danger: '#D09A91',
};

// ---------------------------------------------------------------------------
// Typography — one scale, shared by every screen.
// Serif for titles and quiet emphasis, sans for reading.
// ---------------------------------------------------------------------------
export const serif = Platform.select({
  ios: 'Georgia',
  android: 'serif',
  web: "Georgia, 'Times New Roman', serif",
  default: 'serif',
});

export const typography: Record<
  | 'greeting'
  | 'pageTitle'
  | 'pageTitleCompact'
  | 'heroTitle'
  | 'heroTitleCompact'
  | 'sectionTitle'
  | 'cardTitle'
  | 'body'
  | 'bodySmall'
  | 'auxiliary'
  | 'caption'
  | 'eyebrow'
  | 'button',
  TextStyle
> = {
  greeting: { fontFamily: serif, fontSize: 40, lineHeight: 50, letterSpacing: -1 },
  pageTitle: { fontFamily: serif, fontSize: 34, lineHeight: 42, letterSpacing: -0.8 },
  pageTitleCompact: { fontFamily: serif, fontSize: 28, lineHeight: 36, letterSpacing: -0.6 },
  heroTitle: { fontFamily: serif, fontSize: 42, lineHeight: 50, letterSpacing: -1 },
  heroTitleCompact: { fontFamily: serif, fontSize: 32, lineHeight: 40, letterSpacing: -0.8 },
  sectionTitle: { fontFamily: serif, fontSize: 24, lineHeight: 31, letterSpacing: -0.4 },
  cardTitle: { fontFamily: serif, fontSize: 20, lineHeight: 27, letterSpacing: -0.2 },
  body: { fontSize: 14, lineHeight: 23 },
  bodySmall: { fontSize: 13, lineHeight: 21 },
  auxiliary: { fontSize: 11, lineHeight: 18 },
  caption: { fontSize: 10, lineHeight: 16 },
  eyebrow: { fontSize: 9, lineHeight: 16, letterSpacing: 2.2, fontWeight: '600' },
  button: { fontSize: 14, lineHeight: 20, fontWeight: '500', letterSpacing: 0.1 },
};

// ---------------------------------------------------------------------------
// Spacing — page margins, section rhythm, card padding, icon gaps.
// ---------------------------------------------------------------------------
export const spacing = {
  xxs: 4,
  xs: 6,
  sm: 12,
  md: 20,
  lg: 28,
  xl: 40,
  xxl: 64,
  gutter: 24,
  section: 56,
};

export const layout = {
  maxWidth: 1040,
  contentMaxWidth: 1000,
  readingWidth: 620,
  pageGutter: 24,
  pageGutterWide: 40,
  tabBarHeight: 74,
  sidebarWidth: 224,
};

// ---------------------------------------------------------------------------
// Radius — small controls, cards, hero surfaces, modals, buttons.
// ---------------------------------------------------------------------------
export const radius = {
  sm: 12,
  md: 18,
  lg: 28,
  xl: 32,
  control: 14,
  card: 24,
  hero: 30,
  modal: 28,
  pill: 999,
};

// ---------------------------------------------------------------------------
// Icons — one stroke weight, one set of sizes.
// ---------------------------------------------------------------------------
export const iconSize = {
  sm: 16,
  md: 18,
  lg: 20,
  xl: 24,
  stroke: 1.5,
};

// ---------------------------------------------------------------------------
// Motion — the shared easing and timing vocabulary.
// ---------------------------------------------------------------------------
export const motion = {
  quick: 180,
  base: 320,
  slow: 420,
};

// ---------------------------------------------------------------------------
// Player — immersive dark theme, still part of the same natural palette.
// ---------------------------------------------------------------------------
export const playerColors = {
  background: palette.playerDark,
  surface: '#2A332D',
  text: '#F7F6F2',
  secondary: '#A5ADA5',
  accent: palette.sage,
  line: '#3A453D',
  glow: '#4C5A4F',
  error: '#D8B6AB',
} as const;
