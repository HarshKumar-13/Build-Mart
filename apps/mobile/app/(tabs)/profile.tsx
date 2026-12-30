import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, ONBOARDING_STORAGE_KEY } from '../../constants/theme';
import { useAuth } from '../../context/auth-context';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();

  const handleSignOut = async () => {
    await logout();
    router.replace('/login');
  };

  const replayOnboarding = async () => {
    await AsyncStorage.removeItem(ONBOARDING_STORAGE_KEY);
    router.replace('/');
  };

  return (
    <SafeAreaView style={styles.outer} edges={['top']}>
      <View style={styles.frame}>
        <Text style={styles.heading}>Account</Text>

        {user ? (
          <View style={styles.card}>
            <Text style={styles.name}>{user.fullName}</Text>
            <Text style={styles.meta}>{user.phone}</Text>
            <Text style={styles.role}>{user.role}</Text>
            <Pressable onPress={handleSignOut} style={styles.logoutBtn}>
              <Text style={styles.logoutText}>Sign Out</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.card}>
            <Text style={styles.meta}>You are browsing as a guest.</Text>
            <Pressable
              onPress={() => router.push('/login')}
              style={styles.primaryBtn}
            >
              <Text style={styles.primaryText}>Sign In with Phone OTP</Text>
            </Pressable>
          </View>
        )}

        <Pressable onPress={replayOnboarding} style={styles.secondaryBtn}>
          <Text style={styles.secondaryText}>Replay Splash &amp; Onboarding</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  outer: { flex: 1, backgroundColor: '#F8FAFC', alignItems: 'center' },
  frame: {
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 460 : undefined,
    padding: 18,
    gap: 14,
  },
  heading: { fontSize: 22, fontWeight: '800', color: Colors.inkPrimary },
  card: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    gap: 6,
  },
  name: { fontSize: 18, fontWeight: '800', color: Colors.inkPrimary },
  meta: { fontSize: 13, color: Colors.inkSecondary },
  role: {
    alignSelf: 'flex-start',
    marginTop: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: Colors.brandOrangeSoft,
    color: Colors.brandOrange,
    fontSize: 11,
    fontWeight: '700',
  },
  primaryBtn: {
    marginTop: 8,
    backgroundColor: Colors.brandOrange,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryText: { fontSize: 14, fontWeight: '700', color: Colors.white },
  logoutBtn: {
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#FECACA',
    backgroundColor: '#FEF2F2',
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  logoutText: { fontSize: 13, fontWeight: '700', color: '#DC2626' },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.white,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  secondaryText: { fontSize: 13, fontWeight: '600', color: Colors.inkPrimary },
});