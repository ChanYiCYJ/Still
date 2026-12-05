import { Image } from 'expo-image';
import Head from 'expo-router/head';
import { router } from 'expo-router';
import { ArrowRight, CalendarDays, Music2, Wind } from 'lucide-react-native';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandMark } from '../components/BrandMark';
import { palette, radius, serif } from '../constants/theme';
import { useViewportHeight, useViewportWidth } from '../hooks/useViewport';

const features = [
  {
    title: '自然之声',
    subtitle: 'SOUNDS OF NATURE',
    description: '雨声、海浪、森林与轻柔音乐，为每个当下铺一层柔和背景。',
    icon: Music2,
    backgroundColor: palette.softGreen,
  },
  {
    title: '自在节奏',
    subtitle: 'YOUR OWN PACE',
    description: '选择 3、5 或 10 分钟，从一口呼吸开始，让注意力慢慢回到自己。',
    icon: Wind,
    backgroundColor: palette.sand,
  },
  {
    title: '静心记录',
    subtitle: 'A QUIET JOURNEY',
    description: '收藏喜欢的声音，留下每一次练习，看见属于自己的安静轨迹。',
    icon: CalendarDays,
    backgroundColor: palette.lavender,
  },
];

export default function PromoScreen() {
  const viewportWidth = useViewportWidth();
  const viewportHeight = useViewportHeight();
  const wide = viewportWidth >= 980;
  const compact = viewportWidth === 0 || viewportWidth < 560;
  const gutter = compact ? 20 : 32;

  const enterApp = () => router.push('/');
  const exploreSounds = () => router.push('/music');

  return (
    <SafeAreaView
      style={[
        styles.safe,
        Platform.OS === 'web' ? styles.safeWeb : null,
        Platform.OS === 'web' && viewportHeight > 0 ? { height: viewportHeight } : null,
      ]}
      edges={['top', 'bottom']}
    >
      <Head>
        <title>Still — 留一点时间，让自己慢下来</title>
        <meta name="description" content="Still 是一款安静、柔和的冥想应用。用自然声音、呼吸节奏与静心记录，在忙碌之间为自己留一处安静。" />
        <meta property="og:title" content="Still — 给自己一处安静" />
        <meta property="og:description" content="留一点时间，让自己慢下来。和 Still 一起，从一口呼吸开始。" />
      </Head>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.page, { paddingHorizontal: gutter }]}>
          <View style={styles.header}>
            <View style={styles.brandRow} accessibilityLabel="Still">
              <BrandMark size={28} color={palette.forest} />
              <Text style={styles.brand}>Still</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="进入 Still 应用"
              onPress={enterApp}
              style={({ pressed }) => [styles.headerButton, pressed && styles.pressed]}
            >
              <Text style={styles.headerButtonLabel}>进入应用</Text>
              <ArrowRight size={16} strokeWidth={1.6} color={palette.background} />
            </Pressable>
          </View>

          <View style={[styles.hero, wide ? styles.heroWide : styles.heroStacked]}>
            <View style={[styles.heroCopy, wide ? styles.heroCopyWide : styles.heroCopyStacked]}>
              <Text style={styles.eyebrow}>声音 · 呼吸 · 静心</Text>
              <Text style={[styles.heroTitle, compact && styles.heroTitleCompact]}>
                在忙碌之间，{'\n'}留一处安静。
              </Text>
              <Text style={[styles.heroDescription, compact && styles.heroDescriptionCompact]}>
                不必赶往别处，也不必成为更好的自己。{'\n'}和 Still 一起，从一口呼吸开始，回到此刻。
              </Text>
              <View style={[styles.heroActions, compact && styles.heroActionsCompact]}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="开始我的安静时刻"
                  onPress={enterApp}
                  style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
                >
                  <Text style={styles.primaryButtonLabel}>开始我的安静时刻</Text>
                  <ArrowRight size={18} strokeWidth={1.6} color={palette.background} />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="探索自然声音"
                  onPress={exploreSounds}
                  style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}
                >
                  <Text style={styles.secondaryButtonLabel}>探索自然声音</Text>
                </Pressable>
              </View>
              <View style={styles.durationRow}>
                {[3, 5, 10].map((minutes) => (
                  <View key={minutes} style={styles.durationPill}>
                    <Text style={styles.durationLabel}>{minutes} 分钟</Text>
                  </View>
                ))}
                <Text style={styles.durationNote}>一段刚刚好的停顿</Text>
              </View>
            </View>

            <View style={[styles.artworkColumn, wide ? styles.artworkColumnWide : styles.artworkColumnStacked]}>
              <View style={styles.artworkFrame}>
                <Image
                  source={require('../../assets/images/still-promo.png')}
                  style={styles.artwork}
                  contentFit="contain"
                  accessibilityLabel="Still 宣传图：留一点时间，让自己慢下来。画面包含雾湖背景与 Still 手机应用界面。"
                />
              </View>
              <Text style={styles.artworkCaption}>STILL · A LITTLE SPACE TO SLOW DOWN</Text>
            </View>
          </View>

          <View style={styles.featuresSection}>
            <View style={[styles.sectionHeading, wide && styles.sectionHeadingWide]}>
              <View style={styles.sectionHeadingCopy}>
                <Text style={styles.eyebrow}>DESIGN LESS. FEEL MORE.</Text>
                <Text style={styles.sectionTitle}>少一点纷扰，{compact ? '\n' : null}多一点感受。</Text>
              </View>
              <Text style={styles.sectionDescription}>
                没有复杂的目标，只有刚刚好的陪伴。{'\n'}让每一次停下，都成为轻松自然的事。
              </Text>
            </View>

            <View style={[styles.featureGrid, !wide && styles.featureGridStacked]}>
              {features.map((feature) => {
                const Icon = feature.icon;
                return (
                  <View
                    key={feature.title}
                    style={[styles.featureCard, wide && styles.featureCardWide, { backgroundColor: feature.backgroundColor }]}
                  >
                    <View style={styles.featureIcon}>
                      <Icon size={22} strokeWidth={1.4} color={palette.forest} />
                    </View>
                    <Text style={styles.featureSubtitle}>{feature.subtitle}</Text>
                    <Text style={styles.featureTitle}>{feature.title}</Text>
                    <Text style={styles.featureDescription}>{feature.description}</Text>
                  </View>
                );
              })}
            </View>
          </View>

          <View style={[styles.closingCard, !wide && styles.closingCardStacked]}>
            <View style={styles.closingCopy}>
              <Text style={styles.closingEyebrow}>YOUR QUIET MOMENT</Text>
              <Text style={[styles.closingTitle, compact && styles.closingTitleCompact]}>
                现在，给自己十分钟。
              </Text>
              <Text style={styles.closingDescription}>无需准备，从此刻开始。</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="进入 Still 开始冥想"
              onPress={enterApp}
              style={({ pressed }) => [styles.closingButton, pressed && styles.pressed]}
            >
              <Text style={styles.closingButtonLabel}>进入 Still</Text>
              <ArrowRight size={18} strokeWidth={1.6} color={palette.forest} />
            </Pressable>
          </View>

          <View style={styles.footer}>
            <View style={styles.footerBrand}>
              <BrandMark size={17} color={palette.secondaryText} />
              <Text style={styles.footerBrandLabel}>Still</Text>
            </View>
            <Text style={styles.footerText}>留一点时间，让自己慢下来。</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.background },
  safeWeb: { height: '100%', flexGrow: 0, flexShrink: 0, flexBasis: 'auto' },
  scroll: { flex: 1, minHeight: 0 },
  scrollContent: { flexGrow: 1 },
  page: { width: '100%', maxWidth: 1240, alignSelf: 'center' },
  header: {
    minHeight: 88,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.divider,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brand: { fontFamily: serif, fontSize: 30, lineHeight: 38, letterSpacing: -0.8, color: palette.forest },
  headerButton: {
    minHeight: 42,
    paddingHorizontal: 18,
    borderRadius: radius.pill,
    backgroundColor: palette.forest,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  headerButtonLabel: { color: palette.background, fontSize: 13, lineHeight: 20, fontWeight: '500' },
  pressed: { opacity: 0.68 },
  hero: { gap: 48, paddingTop: 56, paddingBottom: 72 },
  heroWide: { flexDirection: 'row', alignItems: 'center' },
  heroStacked: { flexDirection: 'column', gap: 40, paddingTop: 42, paddingBottom: 56 },
  heroCopy: { minWidth: 0 },
  heroCopyWide: { flex: 0.86 },
  heroCopyStacked: { width: '100%' },
  eyebrow: { color: palette.sageDeep, fontSize: 10, lineHeight: 18, letterSpacing: 2.4, fontWeight: '600' },
  heroTitle: {
    marginTop: 18,
    color: palette.forest,
    fontFamily: serif,
    fontSize: 48,
    lineHeight: 61,
    letterSpacing: -1.5,
  },
  heroTitleCompact: { fontSize: 38, lineHeight: 50, letterSpacing: -1 },
  heroDescription: { marginTop: 22, maxWidth: 420, color: palette.secondaryText, fontSize: 15, lineHeight: 28 },
  heroDescriptionCompact: { fontSize: 14, lineHeight: 26 },
  heroActions: { marginTop: 30, flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 12 },
  heroActionsCompact: { alignItems: 'flex-start' },
  primaryButton: {
    minHeight: 52,
    paddingHorizontal: 23,
    borderRadius: radius.pill,
    backgroundColor: palette.forest,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  primaryButtonLabel: { color: palette.background, fontSize: 14, lineHeight: 20, fontWeight: '500' },
  secondaryButton: {
    minHeight: 52,
    paddingHorizontal: 20,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: palette.divider,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonLabel: { color: palette.forest, fontSize: 14, lineHeight: 20 },
  durationRow: { marginTop: 28, flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 7 },
  durationPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: palette.warmCard,
  },
  durationLabel: { color: palette.sageDeep, fontSize: 10, lineHeight: 16 },
  durationNote: { marginLeft: 4, color: palette.secondaryText, fontFamily: serif, fontSize: 12, lineHeight: 18, fontStyle: 'italic' },
  artworkColumn: { minWidth: 0 },
  artworkColumnWide: { flex: 1.25 },
  artworkColumnStacked: { width: '100%' },
  artworkFrame: {
    width: '100%',
    aspectRatio: 16 / 9,
    overflow: 'hidden',
    borderRadius: radius.hero,
    borderWidth: 1,
    borderColor: palette.divider,
    backgroundColor: palette.warmCard,
    shadowColor: palette.forest,
    shadowOpacity: 0.08,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 3,
  },
  artwork: { width: '100%', aspectRatio: 16 / 9 },
  artworkCaption: { marginTop: 14, textAlign: 'right', color: palette.secondaryText, fontSize: 8, lineHeight: 14, letterSpacing: 1.7 },
  featuresSection: { paddingVertical: 72, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.divider },
  sectionHeading: { gap: 20, marginBottom: 34 },
  sectionHeadingWide: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  sectionHeadingCopy: { flexShrink: 1 },
  sectionTitle: { marginTop: 12, color: palette.forest, fontFamily: serif, fontSize: 32, lineHeight: 42, letterSpacing: -0.7 },
  sectionDescription: { color: palette.secondaryText, fontSize: 13, lineHeight: 24 },
  featureGrid: { flexDirection: 'row', gap: 16 },
  featureGridStacked: { flexDirection: 'column' },
  featureCard: { minHeight: 250, padding: 26, borderRadius: radius.card },
  featureCardWide: { flex: 1 },
  featureIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(247, 246, 242, 0.68)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 30,
  },
  featureSubtitle: { color: palette.sageDeep, fontSize: 8, lineHeight: 14, letterSpacing: 1.7, fontWeight: '600' },
  featureTitle: { marginTop: 7, color: palette.forest, fontFamily: serif, fontSize: 24, lineHeight: 32 },
  featureDescription: { marginTop: 12, color: palette.secondaryText, fontSize: 13, lineHeight: 23 },
  closingCard: {
    marginBottom: 56,
    padding: 42,
    borderRadius: radius.hero,
    backgroundColor: palette.forest,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 28,
  },
  closingCardStacked: { padding: 30, flexDirection: 'column', alignItems: 'flex-start' },
  closingCopy: { flexShrink: 1 },
  closingEyebrow: { color: 'rgba(247, 246, 242, 0.58)', fontSize: 9, lineHeight: 16, letterSpacing: 2, fontWeight: '600' },
  closingTitle: { marginTop: 10, color: palette.background, fontFamily: serif, fontSize: 34, lineHeight: 44, letterSpacing: -0.7 },
  closingTitleCompact: { fontSize: 29, lineHeight: 39 },
  closingDescription: { marginTop: 8, color: 'rgba(247, 246, 242, 0.64)', fontSize: 13, lineHeight: 22 },
  closingButton: {
    minHeight: 52,
    paddingHorizontal: 24,
    borderRadius: radius.pill,
    backgroundColor: palette.background,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  closingButtonLabel: { color: palette.forest, fontSize: 14, lineHeight: 20, fontWeight: '500' },
  footer: {
    minHeight: 84,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: palette.divider,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
  },
  footerBrand: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  footerBrandLabel: { color: palette.secondaryText, fontFamily: serif, fontSize: 17, lineHeight: 24 },
  footerText: { color: palette.secondaryText, fontSize: 11, lineHeight: 18 },
});
