import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '../constants/theme';
import { useAuth } from '../context/auth-context';
import { apiFetch } from '../lib/api';
import { AuthUser } from '../lib/types';

export default function LoginScreen() {
  const router = useRouter();
  const { setSession } = useAuth();

  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [digits, setDigits] = useState('9876543210');
  const [otp, setOtp] = useState('');
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [isNewUser, setIsNewUser] = useState(false);
  const [fullName, setFullName] = useState('');
  const [dpdpConsent, setDpdpConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fullPhone = `+91${digits.replace(/\D/g, '').slice(0, 10)}`;

  const handleRequestOtp = async () => {
    setError(null);
    if (digits.length !== 10) {
      setError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    setBusy(true);
    try {
      const res = await apiFetch<{ devOtp?: string }>('/auth/otp/request', {
        method: 'POST',
        body: JSON.stringify({ phone: fullPhone }),
      });
      setDevOtp(res.devOtp ?? null);
      setStep('otp');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send OTP');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async () => {
    setError(null);
    if (otp.length !== 6) {
      setError('Enter the 6-digit OTP.');
      return;
    }
    if (isNewUser && (!fullName.trim() || !dpdpConsent)) {
      setError('Provide your full name and accept DPDP consent to register.');
      return;
    }
    setBusy(true);
    try {
      const payload: Record<string, unknown> = { phone: fullPhone, otp };
      if (isNewUser) {
        payload.fullName = fullName.trim();
        payload.dpdpConsent = dpdpConsent;
      }
      const res = await apiFetch<{ accessToken: string; user: AuthUser }>(
        '/auth/otp/verify',
        {
          method: 'POST',
          body: JSON.stringify(payload),
        },
      );
      await setSession(res.accessToken, res.user);
      router.replace('/(tabs)');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Verification failed';
      if (msg.toLowerCase().includes('new users must provide')) {
        setIsNewUser(true);
        setError(
          'New account detected. Enter your name, tick DPDP consent, and request a fresh OTP.',
        );
      } else {
        setError(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.outer}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.frame}>
            <View style={styles.brandRow}>
              <View style={styles.logoTile}>
                <MaterialCommunityIcons
                  name="home-variant"
                  size={28}
                  color={Colors.white}
                />
              </View>
              <View>
                <Text style={styles.brandName}>BUILD MART</Text>
                <Text style={styles.brandSub}>B2B Construction Supply</Text>
              </View>
            </View>

            <View style={styles.headingBlock}>
              <Text style={styles.title}>
                {step === 'phone'
                  ? 'Sign in with Mobile'
                  : 'Verify 6-Digit OTP'}
              </Text>
              <Text style={styles.subtitle}>
                {step === 'phone'
                  ? 'Access GST-ready pricing, live site stock, and multi-seller quotations.'
                  : `We sent a one-time code to ${fullPhone}`}
              </Text>
            </View>

            {error && (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle" size={18} color="#DC2626" />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            {step === 'phone' ? (
              <View style={styles.form}>
                <Text style={styles.label}>Indian Mobile Number</Text>
                <View style={styles.phoneInputRow}>
                  <View style={styles.countryBadge}>
                    <Text style={styles.countryCode}>+91</Text>
                  </View>
                  <TextInput
                    style={styles.phoneInput}
                    value={digits}
                    onChangeText={(t) =>
                      setDigits(t.replace(/\D/g, '').slice(0, 10))
                    }
                    placeholder="9876543210"
                    placeholderTextColor={Colors.inkMuted}
                    keyboardType="number-pad"
                    maxLength={10}
                  />
                </View>

                <Pressable
                  onPress={handleRequestOtp}
                  disabled={busy || digits.length !== 10}
                  style={({ pressed }) => [
                    styles.primaryBtn,
                    (busy || digits.length !== 10) && styles.btnDisabled,
                    pressed && { backgroundColor: Colors.brandOrangePressed },
                  ]}
                >
                  {busy ? (
                    <ActivityIndicator color={Colors.white} />
                  ) : (
                    <Text style={styles.primaryBtnText}>Send OTP</Text>
                  )}
                </Pressable>
              </View>
            ) : (
              <View style={styles.form}>
                {devOtp && (
                  <View style={styles.devOtpBanner}>
                    <View>
                      <Text style={styles.devOtpLabel}>Sandbox Dev OTP</Text>
                      <Text style={styles.devOtpCode}>{devOtp}</Text>
                    </View>
                    <Pressable
                      onPress={() => setOtp(devOtp)}
                      style={styles.autoFillBtn}
                    >
                      <Text style={styles.autoFillText}>Auto-fill</Text>
                    </Pressable>
                  </View>
                )}

                <View style={styles.labelRow}>
                  <Text style={styles.label}>Enter OTP</Text>
                  <Pressable
                    onPress={() => {
                      setStep('phone');
                      setOtp('');
                      setError(null);
                    }}
                  >
                    <Text style={styles.linkText}>Change / Resend</Text>
                  </Pressable>
                </View>

                <TextInput
                  style={styles.otpInput}
                  value={otp}
                  onChangeText={(t) =>
                    setOtp(t.replace(/\D/g, '').slice(0, 6))
                  }
                  placeholder="• • • • • •"
                  placeholderTextColor={Colors.inkMuted}
                  keyboardType="number-pad"
                  maxLength={6}
                />

                <Pressable
                  onPress={() => setIsNewUser((v) => !v)}
                  style={styles.checkRow}
                >
                  <Ionicons
                    name={isNewUser ? 'checkbox' : 'square-outline'}
                    size={20}
                    color={
                      isNewUser ? Colors.brandOrange : Colors.inkSecondary
                    }
                  />
                  <Text style={styles.checkText}>
                    New to Build Mart? Create account
                  </Text>
                </Pressable>

                {isNewUser && (
                  <View style={styles.newUserCard}>
                    <Text style={styles.label}>Full Name</Text>
                    <TextInput
                      style={styles.textInput}
                      value={fullName}
                      onChangeText={setFullName}
                      placeholder="e.g., Rajesh Sharma"
                      placeholderTextColor={Colors.inkMuted}
                    />

                    <Pressable
                      onPress={() => setDpdpConsent((v) => !v)}
                      style={styles.checkRow}
                    >
                      <Ionicons
                        name={dpdpConsent ? 'checkbox' : 'square-outline'}
                        size={20}
                        color={
                          dpdpConsent
                            ? Colors.brandOrange
                            : Colors.inkSecondary
                        }
                      />
                      <Text style={styles.consentText}>
                        I consent to Build Mart processing my mobile number,
                        site address, and GST order records under the Indian
                        DPDP Act.
                      </Text>
                    </Pressable>
                  </View>
                )}

                <Pressable
                  onPress={handleVerifyOtp}
                  disabled={busy || otp.length !== 6}
                  style={({ pressed }) => [
                    styles.primaryBtn,
                    (busy || otp.length !== 6) && styles.btnDisabled,
                    pressed && { backgroundColor: Colors.brandOrangePressed },
                  ]}
                >
                  {busy ? (
                    <ActivityIndicator color={Colors.white} />
                  ) : (
                    <Text style={styles.primaryBtnText}>
                      Verify &amp; Continue
                    </Text>
                  )}
                </Pressable>
              </View>
            )}

            <Pressable
              onPress={() => router.replace('/(tabs)')}
              style={styles.guestBtn}
            >
              <Text style={styles.guestText}>Browse Catalog as Guest →</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  outer: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  frame: { width: '100%', maxWidth: 400 },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 28,
  },
  logoTile: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: Colors.brandOrange,
    justifyContent: 'center',
    alignItems: 'center',
  },
  brandName: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.inkPrimary,
    letterSpacing: 0.5,
  },
  brandSub: { fontSize: 12, color: Colors.inkSecondary },
  headingBlock: { marginBottom: 24 },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: Colors.inkPrimary,
    letterSpacing: -0.3,
  },
  subtitle: {
    marginTop: 6,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.inkSecondary,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  errorText: { flex: 1, fontSize: 13, color: '#B91C1C' },
  form: { gap: 14 },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: { fontSize: 13, fontWeight: '600', color: Colors.inkPrimary },
  linkText: { fontSize: 13, fontWeight: '600', color: Colors.brandOrange },
  phoneInputRow: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: Colors.white,
  },
  countryBadge: {
    paddingHorizontal: 14,
    justifyContent: 'center',
    backgroundColor: Colors.surfaceMuted,
    borderRightWidth: 1,
    borderRightColor: Colors.border,
  },
  countryCode: { fontSize: 15, fontWeight: '700', color: Colors.inkPrimary },
  phoneInput: {
    flex: 1,
    height: 52,
    paddingHorizontal: 14,
    fontSize: 16,
    fontWeight: '600',
    color: Colors.inkPrimary,
  },
  devOtpBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.brandOrangeSoft,
    borderWidth: 1,
    borderColor: Colors.brandOrangeBorder,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  devOtpLabel: { fontSize: 11, fontWeight: '600', color: Colors.brandOrange },
  devOtpCode: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.inkPrimary,
    letterSpacing: 3,
  },
  autoFillBtn: {
    backgroundColor: Colors.brandOrange,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  autoFillText: { fontSize: 12, fontWeight: '700', color: Colors.white },
  otpInput: {
    height: 54,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 14,
    paddingHorizontal: 16,
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: 6,
    textAlign: 'center',
    color: Colors.inkPrimary,
  },
  checkRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  checkText: { fontSize: 13, color: Colors.inkPrimary, flex: 1 },
  consentText: { fontSize: 12, lineHeight: 18, color: Colors.inkSecondary, flex: 1 },
  newUserCard: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 14,
    padding: 14,
    gap: 10,
  },
  textInput: {
    height: 46,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    backgroundColor: Colors.white,
    fontSize: 14,
    color: Colors.inkPrimary,
  },
  primaryBtn: {
    marginTop: 6,
    height: 54,
    borderRadius: 14,
    backgroundColor: Colors.brandOrange,
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnDisabled: { opacity: 0.45 },
  primaryBtnText: { fontSize: 16, fontWeight: '700', color: Colors.white },
  guestBtn: { marginTop: 22, alignItems: 'center', paddingVertical: 8 },
  guestText: { fontSize: 14, fontWeight: '600', color: Colors.inkSecondary },
});