'use client';

import React, { useState } from 'react';
import { useAuth } from '@/context/auth-context';
import { apiFetch } from '@/lib/api';
import { AuthUser } from '@/lib/types';

export function AuthModal() {
  const { isAuthModalOpen, closeAuthModal, setSession } = useAuth();
  const [step, setStep] = useState<'phone' | 'verify'>('phone');
  const [digits, setDigits] = useState('');
  const [otp, setOtp] = useState('');
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [isNewUser, setIsNewUser] = useState(false);
  const [fullName, setFullName] = useState('');
  const [dpdpConsent, setDpdpConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isAuthModalOpen) return null;

  const fullPhone = `+91${digits.replace(/\D/g, '').slice(0, 10)}`;

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await apiFetch<{ devOtp?: string }>('/auth/otp/request', {
        method: 'POST',
        body: JSON.stringify({ phone: fullPhone }),
      });
      setDevOtp(res.devOtp ?? null);
      setStep('verify');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send OTP');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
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
      setSession(res.accessToken, res.user);
      setStep('phone');
      setOtp('');
      setDevOtp(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Verification failed';
      if (msg.toLowerCase().includes('new users must provide')) {
        setIsNewUser(true);
        setError(
          'New account detected. Please enter your full name, accept DPDP consent, and click Resend OTP.',
        );
      } else {
        setError(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Sign in to Build Mart
            </h2>
            <p className="text-xs text-slate-500">
              Indian B2B Construction Supply • Phone OTP Auth
            </p>
          </div>
          <button
            type="button"
            onClick={closeAuthModal}
            className="rounded-md px-2 py-1 text-sm text-slate-500 hover:bg-slate-100"
          >
            ✕
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}

        {step === 'phone' ? (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Mobile Number (India)
              </label>
              <div className="flex overflow-hidden rounded-lg border border-slate-300 focus-within:border-amber-500 focus-within:ring-2 focus-within:ring-amber-500/20">
                <span className="bg-slate-100 px-3 py-2.5 text-sm font-semibold text-slate-600">
                  +91
                </span>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  placeholder="9876543210"
                  value={digits}
                  onChange={(e) => setDigits(e.target.value.replace(/\D/g, ''))}
                  className="w-full px-3 py-2.5 text-sm text-slate-900 outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={busy || digits.length !== 10}
              className="w-full rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-400 disabled:opacity-50"
            >
              {busy ? 'Sending OTP...' : 'Send 6-Digit OTP'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>OTP sent to {fullPhone}</span>
              <button
                type="button"
                onClick={() => {
                  setStep('phone');
                  setError(null);
                }}
                className="font-semibold text-amber-600 hover:underline"
              >
                Change / Resend
              </button>
            </div>

            {devOtp && (
              <div className="flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                <span>
                  Sandbox Dev OTP: <strong className="font-mono">{devOtp}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setOtp(devOtp)}
                  className="rounded bg-amber-500 px-2 py-0.5 font-semibold text-slate-950 hover:bg-amber-400"
                >
                  Auto-fill
                </button>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Enter 6-Digit OTP
              </label>
              <input
                type="text"
                required
                maxLength={6}
                placeholder="123456"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 font-mono text-sm tracking-widest text-slate-900 outline-none focus:border-amber-500"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={isNewUser}
                onChange={(e) => setIsNewUser(e.target.checked)}
                className="rounded border-slate-300"
              />
              First time on Build Mart? Register new account
            </label>

            {isNewUser && (
              <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Rajesh Sharma"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-amber-500"
                  />
                </div>

                <label className="flex items-start gap-2 text-xs text-slate-600">
                  <input
                    type="checkbox"
                    required
                    checked={dpdpConsent}
                    onChange={(e) => setDpdpConsent(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300"
                  />
                  <span>
                    I consent to Build Mart processing my phone, address, and GST
                    order records in compliance with the Indian DPDP Act.
                  </span>
                </label>
              </div>
            )}

            <button
              type="submit"
              disabled={busy || otp.length !== 6}
              className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
            >
              {busy ? 'Verifying...' : 'Verify & Continue'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}