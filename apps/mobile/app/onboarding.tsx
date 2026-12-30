import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useRef, useState } from 'react';
import {
  FlatList,
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, ONBOARDING_STORAGE_KEY } from '../constants/theme';

type SlideKey = 'shop' | 'plan' | 'procure';

const SLIDES: { key: SlideKey }[] = [
  { key: 'shop' },
  { key: 'plan' },
  { key: 'procure' },
];

const QUOTES = [
  {
    id: 'hbh',
    vendor: 'Hyderabad Bath Hub',
    badge: 'Best Price • Selected',
    amount: '₹82,400',
  },
  {
    id: 'ps',
    vendor: 'Prime Sanitary',
    badge: null,
    amount: '₹85,900',
  },
  {
    id: 'bct',
    vendor: 'BuildCare Traders',
    badge: null,
    amount: '₹87,500',
  },
];

// Replace these URLs with local require('../assets/images/...') once you export your Figma photos
const HERO_IMAGES = {
  shop: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=900&q=80',
  plan: 'https://images.unsplash.com/photo-1620626011761-996317b8d101?auto=format&fit=crop&w=900&q=80',
  procure:
    'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=900&q=80',
};

export default function OnboardingScreen() {
  const router = useRouter();
  const { width: windowWidth } = useWindowDimensions();
  const slideWidth = Platform.OS === 'web' ? Math.min(windowWidth, 430) : windowWidth;

  const listRef = useRef<FlatList<{ key: SlideKey }>>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedQuoteId, setSelectedQuoteId] = useState('hbh');

  const completeOnboarding = async () => {
    await AsyncStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
    router.replace('/login');
  };

  const goToIndex = (index: number) => {
    const clamped = Math.max(0, Math.min(SLIDES.length - 1, index));
    listRef.current?.scrollToIndex({ index: clamped, animated: true });
    setActiveIndex(clamped);
  };

  const handleMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / slideWidth);
    if (idx >= 0 && idx < SLIDES.length) {
      setActiveIndex(idx);
    }
  };

  const renderSlide = ({ item }: { item: { key: SlideKey } }) => {
    if (item.key === 'shop') {
      return (
        <View style={[styles.slide, { width: slideWidth }]}>
          <View style={styles.textBlockTop}>
            <Text style={styles.title}>
              {'Build, Renovate and\nUpgrade with Confidence'}
            </Text>
            <Text style={styles.subtitle}>
              Shop electrical, plumbing, sanitaryware, tiles, hardware and
              construction materials – all in one place.
            </Text>
          </View>

          <View style={styles.shopImageWrap}>
            <Image
              source={{ uri: HERO_IMAGES.shop }}
              style={styles.heroImage}
              resizeMode="cover"
            />
          </View>
        </View>
      );
    }

    if (item.key === 'plan') {
      return (
        <View style={[styles.slide, { width: slideWidth }]}>
          <View style={styles.planVisualWrap}>
            <Image
              source={{ uri: HERO_IMAGES.plan }}
              style={styles.heroImage}
              resizeMode="cover"
            />

            {/* Top-left floating match badge */}
            <View style={styles.matchBadge}>
              <Ionicons
                name="checkmark-circle"
                size={22}
                color={Colors.success}
              />
              <View>
                <Text style={styles.matchTitle}>Vanity, Basin &amp; Faucet</Text>
                <Text style={styles.matchSub}>3 of 3 matched</Text>
              </View>
            </View>

            {/* Bottom-right floating BOQ badge */}
            <View style={styles.boqBadge}>
              <MaterialCommunityIcons
                name="receipt-text-outline"
                size={22}
                color={Colors.brandOrange}
              />
              <View>
                <Text style={styles.boqLabel}>Bathroom BOQ</Text>
                <Text style={styles.boqPrice}>₹64,500</Text>
              </View>
            </View>
          </View>

          <View style={styles.textBlockBottom}>
            <Text style={styles.title}>Plan Your Project</Text>
            <Text style={styles.subtitle}>
              Choose a project (bathroom, kitchen, etc.), get a material list,
              estimate your budget and shop everything in one place.
            </Text>
          </View>
        </View>
      );
    }

    return (
      <View style={[styles.slide, { width: slideWidth }]}>
        <View style={styles.procureVisualWrap}>
          <Image
            source={{ uri: HERO_IMAGES.procure }}
            style={styles.procureImage}
            resizeMode="cover"
          />

          {/* Overlapping Interactive Seller Quotations Card */}
          <View style={styles.quoteCard}>
            <View style={styles.quoteHeader}>
              <Text style={styles.quoteHeading}>Seller Quotations</Text>
              <Text style={styles.quoteCount}>3 verified</Text>
            </View>

            <View style={styles.quoteList}>
              {QUOTES.map((q) => {
                const selected = q.id === selectedQuoteId;
                return (
                  <Pressable
                    key={q.id}
                    onPress={() => setSelectedQuoteId(q.id)}
                    style={[
                      styles.quoteRow,
                      selected && styles.quoteRowSelected,
                    ]}
                  >
                    <View style={styles.quoteLeft}>
                      <View
                        style={[
                          styles.radioOuter,
                          selected && styles.radioOuterSelected,
                        ]}
                      >
                        {selected && <View style={styles.radioInner} />}
                      </View>
                      <View>
                        <Text style={styles.quoteVendor}>{q.vendor}</Text>
                        {selected && (
                          <Text style={styles.quoteBadge}>
                            {q.badge ?? 'Selected Quotation'}
                          </Text>
                        )}
                      </View>
                    </View>
                    <Text
                      style={[
                        styles.quoteAmount,
                        selected && styles.quoteAmountSelected,
                      ]}
                    >
                      {q.amount}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>

        <View style={styles.textBlockBottom}>
          <Text style={styles.title}>Procure Like a Pro</Text>
          <Text style={styles.subtitle}>
            Request quotations, compare prices from multiple sellers, manage
            bulk orders and track deliveries – ideal for contractors and
            professionals.
          </Text>
        </View>
      </View>
    );
  };

  const isFirst = activeIndex === 0;
  const isLast = activeIndex === SLIDES.length - 1;

  return (
    <SafeAreaView style={styles.outerShell}>
      <StatusBar style="dark" />

      <View style={[styles.frame, { width: slideWidth }]}>
        {/* Top Skip Row */}
        <View style={styles.topBar}>
          <Pressable
            onPress={completeOnboarding}
            hitSlop={12}
            style={styles.skipButton}
          >
            <Text style={styles.skipText}>Skip</Text>
          </Pressable>
        </View>

        {/* Swipeable 3-Slide Carousel */}
        <FlatList
          ref={listRef}
          data={SLIDES}
          keyExtractor={(item) => item.key}
          horizontal
          pagingEnabled
          bounces={false}
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={handleMomentumEnd}
          getItemLayout={(_, index) => ({
            length: slideWidth,
            offset: slideWidth * index,
            index,
          })}
          renderItem={renderSlide}
        />

        {/* Pagination Dots + Navigation Buttons */}
        <View style={styles.footer}>
          <View style={styles.dotsRow}>
            {SLIDES.map((s, idx) => (
              <View
                key={s.key}
                style={[styles.dot, idx === activeIndex && styles.dotActive]}
              />
            ))}
          </View>

          <View style={styles.ctaRow}>
            {!isFirst && (
              <Pressable
                onPress={() => goToIndex(activeIndex - 1)}
                style={({ pressed }) => [
                  styles.backButton,
                  pressed && { opacity: 0.7 },
                ]}
              >
                <Ionicons
                  name="arrow-back"
                  size={20}
                  color={Colors.inkPrimary}
                />
              </Pressable>
            )}

            <Pressable
              onPress={() => {
                if (isLast) {
                  completeOnboarding();
                } else {
                  goToIndex(activeIndex + 1);
                }
              }}
              style={({ pressed }) => [
                styles.primaryButton,
                pressed && { backgroundColor: Colors.brandOrangePressed },
              ]}
            >
              <Text style={styles.primaryButtonText}>
                {isLast ? 'Get Started' : 'Next'}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  outerShell: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
  },
  frame: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 8,
  },
  skipButton: {
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  skipText: {
    fontSize: 15,
    fontWeight: '500',
    color: Colors.inkSecondary,
  },
  slide: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
  },
  textBlockTop: {
    marginBottom: 28,
  },
  textBlockBottom: {
    marginTop: 28,
  },
  title: {
    fontSize: 28,
    lineHeight: 35,
    fontWeight: '800',
    color: Colors.inkPrimary,
    letterSpacing: -0.4,
  },
  subtitle: {
    marginTop: 12,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.inkSecondary,
  },
  shopImageWrap: {
    height: 290,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: Colors.surfaceMuted,
  },
  planVisualWrap: {
    height: 300,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: Colors.surfaceMuted,
    position: 'relative',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  matchBadge: {
    position: 'absolute',
    top: 14,
    left: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 4,
  },
  matchTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.inkPrimary,
  },
  matchSub: {
    fontSize: 11,
    color: Colors.inkSecondary,
    marginTop: 1,
  },
  boqBadge: {
    position: 'absolute',
    bottom: 14,
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.white,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 12,
    elevation: 5,
  },
  boqLabel: {
    fontSize: 11,
    color: Colors.inkSecondary,
  },
  boqPrice: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.inkPrimary,
    marginTop: 1,
  },
  procureVisualWrap: {
    position: 'relative',
    paddingBottom: 124,
  },
  procureImage: {
    width: '100%',
    height: 196,
    borderRadius: 22,
    backgroundColor: Colors.surfaceMuted,
  },
  quoteCard: {
    position: 'absolute',
    left: 10,
    right: 10,
    bottom: 0,
    backgroundColor: Colors.white,
    borderRadius: 18,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 8,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  quoteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  quoteHeading: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.inkPrimary,
  },
  quoteCount: {
    fontSize: 12,
    color: Colors.inkSecondary,
  },
  quoteList: {
    gap: 8,
  },
  quoteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: Colors.white,
  },
  quoteRowSelected: {
    borderColor: Colors.brandOrangeBorder,
    backgroundColor: Colors.brandOrangeSoft,
  },
  quoteLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  radioOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: Colors.inkSecondary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioOuterSelected: {
    borderColor: Colors.brandOrange,
  },
  radioInner: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: Colors.brandOrange,
  },
  quoteVendor: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.inkPrimary,
  },
  quoteBadge: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.brandOrange,
    marginTop: 1,
  },
  quoteAmount: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.inkSecondary,
  },
  quoteAmountSelected: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.inkPrimary,
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 24,
    gap: 20,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 999,
    backgroundColor: Colors.dotInactive,
  },
  dotActive: {
    width: 26,
    backgroundColor: Colors.brandOrange,
  },
  ctaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backButton: {
    width: 54,
    height: 54,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.white,
  },
  primaryButton: {
    flex: 1,
    height: 54,
    borderRadius: 14,
    backgroundColor: Colors.brandOrange,
    justifyContent: 'center',
    alignItems: 'center',
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.white,
  },
});