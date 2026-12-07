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
// Typography — Manrope for every Latin glyph, with the platform's own CJK
// font stepping in for Chinese so mixed copy still reads naturally.
// Display / Heading / Body / Caption / Label share one weight ladder:
// 700 for tiny uppercase labels, 600 for titles and labels, 500 for meta,
// 400 for reading. Nothing relies on synthetic bolding.
// ---------------------------------------------------------------------------
export const fonts = {
  regular: 'Manrope_400Regular',
  medium: 'Manrope_500Medium',
  semibold: 'Manrope_600SemiBold',
  bold: 'Manrope_700Bold',
} as const;

// Retained for the standalone promo artwork page.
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
  | 'bodyMedium'
  | 'bodySmall'
  | 'auxiliary'
  | 'caption'
  | 'eyebrow'
  | 'label'
  | 'button'
  | 'numeric',
  TextStyle
> = {
  greeting: { fontFamily: fonts.semibold, fontSize: 38, lineHeight: 48, letterSpacing: -1.1 },
  pageTitle: { fontFamily: fonts.semibold, fontSize: 33, lineHeight: 41, letterSpacing: -0.9 },
  pageTitleCompact: { fontFamily: fonts.semibold, fontSize: 27, lineHeight: 35, letterSpacing: -0.6 },
  heroTitle: { fontFamily: fonts.semibold, fontSize: 40, lineHeight: 48, letterSpacing: -1.2 },
  heroTitleCompact: { fontFamily: fonts.semibold, fontSize: 31, lineHeight: 39, letterSpacing: -0.8 },
  sectionTitle: { fontFamily: fonts.semibold, fontSize: 23, lineHeight: 30, letterSpacing: -0.4 },
  cardTitle: { fontFamily: fonts.semibold, fontSize: 19, lineHeight: 26, letterSpacing: -0.2 },
  body: { fontFamily: fonts.regular, fontSize: 14.5, lineHeight: 24 },
  bodyMedium: { fontFamily: fonts.medium, fontSize: 14.5, lineHeight: 24 },
  bodySmall: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 21 },
  auxiliary: { fontFamily: fonts.medium, fontSize: 11.5, lineHeight: 18 },
  caption: { fontFamily: fonts.medium, fontSize: 10.5, lineHeight: 16, letterSpacing: 0.2 },
  eyebrow: { fontFamily: fonts.bold, fontSize: 10, lineHeight: 16, letterSpacing: 2 },
  label: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18, letterSpacing: 0.1 },
  button: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20, letterSpacing: 0.15 },
  numeric: { fontFamily: fonts.semibold, fontSize: 34, lineHeight: 40, letterSpacing: 0.5, fontVariant: ['tabular-nums'] },
};

// ---------------------------------------------------------------------------
// Elevation — two quiet levels, enough to lift cards off the paper.
// ---------------------------------------------------------------------------
export const shadows = {
  card: {
    shadowColor: '#1F3A2D',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.06,
    shadowRadius: 24,
    elevation: 3,
  },
  soft: {
    shadowColor: '#1F3A2D',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },
} as const;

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
