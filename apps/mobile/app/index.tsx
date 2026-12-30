import { MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, ONBOARDING_STORAGE_KEY } from '../constants/theme';
import { TOKEN_STORAGE_KEY } from '../context/auth-context';

export default function SplashScreen() {
  const router = useRouter();
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let active = true;

    Animated.timing(progress, {
      toValue: 1,
      duration: 1400,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start(async () => {
      if (!active) return;
      const [done, savedToken] = await Promise.all([
        AsyncStorage.getItem(ONBOARDING_STORAGE_KEY),
        AsyncStorage.getItem(TOKEN_STORAGE_KEY),
      ]);
      if (done !== 'true') {
        router.replace('/onboarding');
      } else if (savedToken) {
        router.replace('/(tabs)');
      } else {
        router.replace('/login');
      }
    });

    return () => {
      active = false;
    };
  }, [progress, router]);

  const progressWidth = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      <View style={styles.centerBlock}>
        <View style={styles.logoTile}>
          <MaterialCommunityIcons
            name="home-variant"
            size={48}
            color={Colors.brandOrange}
          />
        </View>
        <Text style={styles.brandTitle}>BUILD MART</Text>
      </View>

      <View style={styles.bottomBlock}>
        <Text style={styles.tagline}>
          {'Everything to Build,\nRenovate and Upgrade'}
        </Text>
        <View style={styles.progressTrack}>
          <Animated.View
            style={[styles.progressFill, { width: progressWidth }]}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.brandOrange,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 28,
    paddingBottom: 36,
  },
  centerBlock: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  logoTile: {
    width: 88,
    height: 88,
    borderRadius: 24,
    backgroundColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 6,
  },
  brandTitle: {
    marginTop: 20,
    fontSize: 30,
    fontWeight: '800',
    color: Colors.white,
    letterSpacing: 0.8,
  },
  bottomBlock: { width: '100%', alignItems: 'center', gap: 20 },
  tagline: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '600',
    color: Colors.white,
    textAlign: 'center',
  },
  progressTrack: {
    width: 152,
    height: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: Colors.white,
  },
});