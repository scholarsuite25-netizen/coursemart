import { useState, useEffect } from 'react';
import { ArrowLeft, KeyRound, Mail, RefreshCw, ShieldCheck, UserCheck } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { validateAuthForm } from '../../utils/commerce';
import { getClientDeviceFingerprint, isDisposableEmailDomain, sanitizePlainText } from '../../utils/sanitize';
import { getAccentTheme } from '../../utils/theme';
import { trackFunnelEvent } from '../../utils/funnelAnalytics';

interface LoginPageProps {
  mode: 'standard' | 'admin';
}

export function LoginPage({ mode }: LoginPageProps) {
  const {
    appearance,
    loginWithCredentials,
    loginAdminWithServer,
    requestPasswordReset,
    confirmPasswordReset,
    registerUser,
    navigate,
    quickLoginAsRole,
    setIsCartOpen,
  } = useStore();
  const accent = getAccentTheme(appearance.accentTheme);

  const [tab, setTab] = useState<'login' | 'register' | 'reset'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [newsletterOptIn, setNewsletterOptIn] = useState(true);
  const [registerRole, setRegisterRole] = useState<'customer' | 'instructor'>('customer');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [returnToPath, setReturnToPath] = useState<string | null>(null);

  // Password Reset States
  const [resetStep, setResetStep] = useState<'request' | 'confirm' | 'done'>('request');
  const [resetToken, setResetToken] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetPreviewHint, setResetPreviewHint] = useState<string | null>(null);

  // OTP Verification States for Registration
  const [otpStep, setOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [otpPreviewHint, setOtpPreviewHint] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const paramTab = params.get('tab');
    const paramReturnTo = params.get('returnTo');
    const paramResetToken = params.get('resetToken');
    const paramEmail = params.get('email');

    if (paramEmail) setEmail(paramEmail);
    if (paramResetToken) {
      setTab('reset');
      setResetStep('confirm');
      setResetToken(paramResetToken);
    } else if (paramTab === 'register') {
      setTab('register');
    }

    if (paramReturnTo && paramReturnTo.startsWith('/') && !paramReturnTo.startsWith('/login')) {
      setReturnToPath(paramReturnTo);
    }
  }, []);

  const redirectAfterAuth = (fallbackRoute: string) => {
    if (returnToPath) {
      navigate(returnToPath);
      try {
        if (window.sessionStorage.getItem('dwc_reopen_cart') === '1') {
          window.sessionStorage.removeItem('dwc_reopen_cart');
          setIsCartOpen(true);
        }
      } catch {
        // ignore storage errors
      }
      return;
    }
    navigate(fallbackRoute);
  };

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const timer = setInterval(() => {
      setOtpCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [otpCooldown]);

  const sendOtpCode = async (targetEmail: string, targetName: string) => {
    setIsSubmitting(true);
    setFormError(null);
    try {
      const resp = await fetch('/api/auth/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail, name: targetName }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        setFormError(data.error || 'Could not send verification code.');
        setIsSubmitting(false);
        return false;
      }
      if (data.previewCode) {
        setOtpPreviewHint(data.previewCode);
      }
      setOtpCooldown(30);
      setOtpStep(true);
      setIsSubmitting(false);
      return true;
    } catch {
      // Offline fallback: enable step directly
      setOtpStep(true);
      setOtpCooldown(30);
      setIsSubmitting(false);
      return true;
    }
  };

  const handleResendOtp = async () => {
    if (otpCooldown > 0 || isSubmitting) return;
    await sendOtpCode(email, name);
  };

  const isAdminMode = mode === 'admin';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setFormError(null);

    // If on OTP verification step of registration
    if (tab === 'register' && otpStep) {
      if (!otpCode.trim() || otpCode.trim().length !== 6) {
        setFormError('Please enter the 6-digit code sent to your email.');
        return;
      }

      setIsSubmitting(true);
      try {
        const verifyResp = await fetch('/api/auth/otp/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim().toLowerCase(), otp: otpCode.trim() }),
        });
        const verifyData = await verifyResp.json();
        if (!verifyResp.ok || !verifyData.ok) {
          setFormError(verifyData.error || 'Invalid or expired code.');
          setIsSubmitting(false);
          return;
        }
      } catch {
        // Offline / preview fallback
      }

      const cleanName = sanitizePlainText(name, 100);
      const res = await registerUser(cleanName, email, password, registerRole, newsletterOptIn);
      setIsSubmitting(false);
      if (!res.ok) {
        setFormError(res.error ?? 'Could not create account.');
        return;
      }
      trackFunnelEvent('signup_completed', { role: registerRole });
      try {
        const refCode =
          window.localStorage.getItem('dwc_user_referral_code') ||
          new URLSearchParams(window.location.search).get('uref');
        if (refCode) {
          fetch('/api/referrals/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              referrerCode: refCode,
              referredEmail: email.trim().toLowerCase(),
              referredName: cleanName,
            }),
          }).catch(() => {});
        }
      } catch {
        // Non-fatal
      }
      redirectAfterAuth(registerRole === 'instructor' ? '/instructor' : '/library');
      return;
    }

    if (tab === 'reset') {
      setFormSuccess(null);
      if (resetStep === 'request') {
        setIsSubmitting(true);
        const resetRes = await requestPasswordReset(email);
        setIsSubmitting(false);
        if (!resetRes.ok) {
          setFormError(resetRes.error || resetRes.message);
          return;
        }
        setFormSuccess(resetRes.message);
        if (resetRes.previewCode) setResetPreviewHint(resetRes.previewCode);
        setResetStep('confirm');
        return;
      }
      if (resetStep === 'confirm') {
        setIsSubmitting(true);
        const confirmRes = await confirmPasswordReset(email, resetToken, resetNewPassword);
        setIsSubmitting(false);
        if (!confirmRes.ok) {
          setFormError(confirmRes.error || 'Could not update password.');
          return;
        }
        setFormSuccess(confirmRes.message || 'Your password has been updated.');
        setResetStep('done');
        return;
      }
      setTab('login');
      setResetStep('request');
      setFormSuccess(null);
      return;
    }

    const check = validateAuthForm(
      email,
      password,
      name,
      !isAdminMode && tab === 'register'
    );
    setFieldErrors(check.errors);
    if (!check.valid) return;

    if (isAdminMode) {
      setIsSubmitting(true);
      const adminRes = await loginAdminWithServer(email, password);
      setIsSubmitting(false);
      if (!adminRes.ok) {
        setFormError(adminRes.error ?? 'Administrator authentication failed.');
        return;
      }
      navigate('/admin');
      return;
    }

    if (tab === 'register') {
      if (isDisposableEmailDomain(email)) {
        setFormError('Disposable or temporary email domains are not allowed. Please use a permanent email address.');
        return;
      }
      try {
        const guardResp = await fetch('/api/auth/signup-guard', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: email.trim().toLowerCase(),
            deviceFingerprint: getClientDeviceFingerprint(),
          }),
        });
        if (!guardResp.ok) {
          const guardErr = (await guardResp.json().catch(() => ({}))) as { error?: string };
          setFormError(guardErr.error || 'Too many signup attempts from this device or IP. Please try again later.');
          return;
        }
      } catch {
        // Offline fallback
      }
      trackFunnelEvent('signup_started', { role: registerRole });
      // Trigger OTP verification before finalizing registration
      await sendOtpCode(email, name);
      return;
    }

    const res = await loginWithCredentials(email, password);
    if (!res.ok || !res.user) {
      setFormError(res.error ?? 'Authentication failed.');
      return;
    }

    if (res.user.role === 'admin') {
      const serverAdmin = await loginAdminWithServer(email, password);
      if (!serverAdmin.ok) {
        setFormError(
          serverAdmin.error ?? 'Administrator authentication required via the operations portal.'
        );
        return;
      }
      navigate('/admin');
    } else if (res.user.role === 'instructor') {
      redirectAfterAuth('/instructor');
    } else {
      redirectAfterAuth('/library');
    }
  };

  const handleGoogleSignIn = async () => {
    setFormError(null);
    setFormSuccess(null);
    setIsSubmitting(true);
    try {
      const resp = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = (await resp.json()) as { error?: string };
      setFormError(
        data.error ||
          'Google sign-in is not configured on this deployment. Please use email sign-up or Demo Student below.'
      );
    } catch {
      setFormError('Could not reach Google sign-in endpoint right now.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAutofillDemo = (role: 'customer' | 'instructor') => {
    setFieldErrors({});
    setFormError(null);
    if (role === 'instructor') {
      setTab('login');
      setEmail('instructor@coursemart.io');
      setPassword('demo1234');
    } else {
      setTab('login');
      setEmail('student@coursemart.io');
      setPassword('demo1234');
    }
  };

  const handleInstantLogin = (role: 'customer' | 'instructor') => {
    const user = quickLoginAsRole(role);
    if (!user) return;
    if (role === 'instructor') redirectAfterAuth('/instructor');
    else redirectAfterAuth('/library');
  };

  if (isAdminMode) {
    return (
      <main className="min-h-screen bg-[#f0f0f1] flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-[380px]">
          <div className="text-center mb-6">
            <div className="w-14 h-14 rounded-full bg-[#1d2327] text-white mx-auto flex items-center justify-center mb-3 shadow-sm">
              <ShieldCheck className="w-7 h-7 text-[#72aee6]" />
            </div>
            <h1 className="font-display text-xl font-bold text-[#1d2327]">
              {appearance.brandName} Admin
            </h1>
            <p className="text-xs text-slate-600 mt-1">
              Marketplace & LMS Operations Console
            </p>
          </div>

          <div className="bg-white border border-[#c3c4c7] shadow-sm p-6 rounded-sm space-y-5">
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label
                  htmlFor="admin-email"
                  className="block text-sm font-medium text-[#1d2327] mb-1"
                >
                  Administrator Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ops@company.com"
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? 'admin-email-error' : undefined}
                  className="w-full h-10 px-3 text-sm bg-white text-slate-900 placeholder:text-slate-400 caret-slate-900 border border-[#8c8f94] rounded-sm focus:outline-none focus:border-[#2271b1] focus:ring-1 focus:ring-[#2271b1]"
                />
                {fieldErrors.email && (
                  <p id="admin-email-error" role="alert" className="text-xs text-rose-700 mt-1">{fieldErrors.email}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-sm font-medium text-[#1d2327] mb-1"
                >
                  Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? 'admin-password-error' : undefined}
                  className="w-full h-10 px-3 text-sm bg-white text-slate-900 placeholder:text-slate-400 caret-slate-900 border border-[#8c8f94] rounded-sm focus:outline-none focus:border-[#2271b1] focus:ring-1 focus:ring-[#2271b1]"
                />
                {fieldErrors.password && (
                  <p id="admin-password-error" role="alert" className="text-xs text-rose-700 mt-1">{fieldErrors.password}</p>
                )}
              </div>

              {formError && (
                <div role="alert" className="p-3 bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800 rounded-sm">
                  {formError}
                </div>
              )}

              <div className="flex items-center justify-between pt-1">
                <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="accent-[#2271b1]"
                  />
                  <span>Remember Me</span>
                </label>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#2271b1] hover:bg-[#135e96] disabled:opacity-60 rounded-sm cursor-pointer"
                >
                  {isSubmitting ? 'Verifying...' : 'Sign In'}
                </button>
              </div>
            </form>

            <div className="pt-3 border-t border-slate-200 text-[11px] text-slate-500 leading-relaxed">
              Protected by server-verified HMAC HttpOnly session authentication (<code className="font-mono">ADMIN_EMAIL</code> / <code className="font-mono">ADMIN_PASSWORD</code>).
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between text-xs text-slate-600 px-1">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-1 hover:text-[#2271b1] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Go to {appearance.brandName}</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="hover:text-[#2271b1] cursor-pointer"
            >
              Student / Instructor Login
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-[calc(100vh-120px)] bg-slate-50 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-sm p-7 sm:p-8 space-y-6">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            {tab === 'login'
              ? `Sign in to ${appearance.brandName}`
              : tab === 'reset'
                ? 'Reset your password'
                : 'Create your account'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Access purchased courses, DRM-free eBooks, and software license keys.
          </p>
        </div>

        {/* Auth Mode Tabs */}
        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => {
              setTab('login');
              setFieldErrors({});
              setFormError(null);
              setFormSuccess(null);
            }}
            className={`py-2 text-xs font-bold rounded-md cursor-pointer ${
              tab === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Log In
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('register');
              setFieldErrors({});
              setFormError(null);
              setFormSuccess(null);
            }}
            className={`py-2 text-xs font-bold rounded-md cursor-pointer ${
              tab === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Lower-friction Social Login Evaluation for Mobile */}
        {tab !== 'reset' && (
          <div className="space-y-3">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleGoogleSignIn}
              className="w-full py-2.5 px-4 text-xs font-bold text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50 inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <span className="font-extrabold text-[#4285F4]">G</span>
              <span>Continue with Google</span>
            </button>
            <div className="relative flex items-center justify-center">
              <span className="border-t border-slate-200 w-full" />
              <span className="bg-white px-2 text-[11px] text-slate-400 uppercase tracking-wider">
                or with email
              </span>
              <span className="border-t border-slate-200 w-full" />
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {tab === 'reset' ? (
            <div className="space-y-4">
              {resetStep === 'request' && (
                <>
                  <p className="text-xs text-slate-600">
                    Enter your registered email address and we will send a 6-digit reset code and link.
                  </p>
                  <div>
                    <label htmlFor="reset-email" className="block text-xs font-bold text-slate-700 mb-1">
                      Registered Email Address
                    </label>
                    <input
                      id="reset-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="member@digitalwealthcreators.ng"
                      className="w-full h-10 px-3 text-sm bg-white text-slate-900 border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
                    />
                  </div>
                </>
              )}

              {resetStep === 'confirm' && (
                <>
                  {resetPreviewHint && (
                    <p className="font-mono text-[11px] text-amber-800 bg-amber-50 border border-amber-200 p-2 rounded">
                      Reset Code: <strong>{resetPreviewHint}</strong>
                    </p>
                  )}
                  <div>
                    <label htmlFor="reset-token" className="block text-xs font-bold text-slate-700 mb-1">
                      6-Digit Reset Code
                    </label>
                    <input
                      id="reset-token"
                      type="text"
                      value={resetToken}
                      onChange={(e) => setResetToken(e.target.value)}
                      placeholder="123456"
                      className="w-full h-10 px-3 text-sm font-mono bg-white text-slate-900 border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
                    />
                  </div>
                  <div>
                    <label htmlFor="reset-new-password" className="block text-xs font-bold text-slate-700 mb-1">
                      New Strong Password
                    </label>
                    <input
                      id="reset-new-password"
                      type="password"
                      value={resetNewPassword}
                      onChange={(e) => setResetNewPassword(e.target.value)}
                      placeholder="At least 8 chars with letters & numbers"
                      className="w-full h-10 px-3 text-sm bg-white text-slate-900 border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
                    />
                  </div>
                </>
              )}

              {formSuccess && (
                <div role="status" className="p-3 bg-emerald-50 border border-emerald-200 rounded-md text-xs font-medium text-emerald-800">
                  {formSuccess}
                </div>
              )}
              {formError && (
                <div role="alert" className="p-3 bg-rose-50 border border-rose-200 rounded-md text-xs font-medium text-rose-800">
                  {formError}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className={`w-full py-3 px-4 text-sm font-bold text-white ${accent.primaryBg} ${accent.primaryHoverBg} rounded-md transition-colors cursor-pointer`}
              >
                {isSubmitting
                  ? 'Processing...'
                  : resetStep === 'request'
                    ? 'Send Password Reset Code'
                    : resetStep === 'confirm'
                      ? 'Confirm New Password'
                      : 'Back to Sign In'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setTab('login');
                  setResetStep('request');
                  setFormError(null);
                  setFormSuccess(null);
                }}
                className="text-xs text-slate-600 hover:text-slate-900 underline cursor-pointer"
              >
                ← Back to Sign In
              </button>
            </div>
          ) : tab === 'register' && otpStep ? (
            <div className="space-y-4">
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg text-slate-800 text-xs space-y-2">
                <div className="flex items-center gap-2 font-bold text-amber-900">
                  <Mail className="w-4 h-4 text-[#d4af37]" />
                  <span>Verification Code Sent</span>
                </div>
                <p>
                  We sent a 6-digit verification code to <strong>{email}</strong> to verify your account and protect against spam.
                </p>
                {otpPreviewHint && (
                  <p className="font-mono text-[11px] text-amber-800 bg-amber-100 p-1.5 rounded">
                    Verification Code: <strong>{otpPreviewHint}</strong>
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="auth-otp" className="block text-xs font-bold text-slate-700 mb-1">
                  Enter 6-Digit Code
                </label>
                <input
                  id="auth-otp"
                  type="text"
                  maxLength={6}
                  autoFocus
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                  className="w-full h-12 px-3 text-center text-2xl font-mono tracking-widest font-bold bg-white text-slate-900 placeholder:text-slate-400 caret-slate-900 border border-slate-300 rounded-md focus:outline-none focus:border-[#d4af37]"
                />
              </div>

              <div className="flex items-center justify-between text-xs text-slate-600">
                <button
                  type="button"
                  onClick={() => {
                    setOtpStep(false);
                    setOtpCode('');
                    setFormError(null);
                  }}
                  className="text-slate-500 hover:text-slate-900 underline cursor-pointer"
                >
                  ← Edit details
                </button>

                <button
                  type="button"
                  disabled={otpCooldown > 0 || isSubmitting}
                  onClick={handleResendOtp}
                  className={`flex items-center gap-1 font-semibold ${
                    otpCooldown > 0 ? 'text-slate-400 cursor-not-allowed' : 'text-[#d4af37] hover:underline cursor-pointer'
                  }`}
                >
                  <RefreshCw className={`w-3 h-3 ${isSubmitting ? 'animate-spin' : ''}`} />
                  <span>{otpCooldown > 0 ? `Resend in ${otpCooldown}s` : 'Resend code'}</span>
                </button>
              </div>

              {formError && (
                <div role="alert" className="p-3 bg-rose-50 border border-rose-200 rounded-md text-xs font-medium text-rose-800">
                  {formError}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className={`w-full py-3 px-4 text-sm font-bold text-white ${accent.primaryBg} ${accent.primaryHoverBg} rounded-md transition-colors cursor-pointer flex items-center justify-center gap-2`}
              >
                {isSubmitting ? (
                  <span>Verifying...</span>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>Verify & Complete Registration</span>
                  </>
                )}
              </button>
            </div>
          ) : (
            <>
              {tab === 'register' && (
                <>
                  <div>
                    <label htmlFor="auth-name" className="block text-xs font-bold text-slate-700 mb-1">
                      Full Name
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Jordan Takahashi"
                      aria-invalid={Boolean(fieldErrors.name)}
                      aria-describedby={fieldErrors.name ? 'auth-name-error' : undefined}
                      className="w-full h-10 px-3 text-sm bg-white text-slate-900 placeholder:text-slate-400 caret-slate-900 border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
                    />
                    {fieldErrors.name && (
                      <p id="auth-name-error" role="alert" className="text-xs text-rose-700 mt-1">{fieldErrors.name}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Account Type
                    </label>
                    <div className="grid grid-cols-2 gap-2" role="group" aria-label="Account Type">
                      <button
                        type="button"
                        aria-pressed={registerRole === 'customer'}
                        onClick={() => setRegisterRole('customer')}
                        className={`py-2 px-3 text-xs font-semibold border rounded-md cursor-pointer ${
                          registerRole === 'customer'
                            ? 'border-slate-900 bg-slate-900 text-white'
                            : 'border-slate-300 text-slate-700'
                        }`}
                      >
                        Student / Buyer
                      </button>
                      <button
                        type="button"
                        aria-pressed={registerRole === 'instructor'}
                        onClick={() => setRegisterRole('instructor')}
                        className={`py-2 px-3 text-xs font-semibold border rounded-md cursor-pointer ${
                          registerRole === 'instructor'
                            ? 'border-slate-900 bg-slate-900 text-white'
                            : 'border-slate-300 text-slate-700'
                        }`}
                      >
                        Instructor / Vendor
                      </button>
                    </div>
                  </div>
                </>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-bold text-slate-700 mb-1">
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="member@digitalwealthcreators.ng"
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? 'auth-email-error' : undefined}
                  className="w-full h-10 px-3 text-sm bg-white text-slate-900 placeholder:text-slate-400 caret-slate-900 border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
                />
                {fieldErrors.email && (
                  <p id="auth-email-error" role="alert" className="text-xs text-rose-700 mt-1">{fieldErrors.email}</p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="auth-password" className="block text-xs font-bold text-slate-700">
                    Password
                  </label>
                  {tab === 'login' && (
                    <button
                      type="button"
                      onClick={() => {
                        setTab('reset');
                        setResetStep('request');
                        setFormError(null);
                        setFormSuccess(null);
                      }}
                      className="text-xs font-semibold text-[#0a192f] hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <input
                  id="auth-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    tab === 'register'
                      ? 'At least 8 chars with letters & numbers'
                      : 'Enter your password'
                  }
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? 'auth-password-error' : undefined}
                  className="w-full h-10 px-3 text-sm bg-white text-slate-900 placeholder:text-slate-400 caret-slate-900 border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
                />
                {fieldErrors.password && (
                  <p id="auth-password-error" role="alert" className="text-xs text-rose-700 mt-1">{fieldErrors.password}</p>
                )}
              </div>

              <div className="space-y-2.5">
                <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="accent-[#0a192f]"
                  />
                  <span>Remember me on this device</span>
                </label>

                {tab === 'register' && (
                  <label className="flex items-start gap-2.5 p-3 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newsletterOptIn}
                      onChange={(e) => setNewsletterOptIn(e.target.checked)}
                      className="mt-0.5 accent-[#0a192f]"
                    />
                    <span>
                      <strong className="text-slate-900">Subscribe to Newsletter & Event Releases</strong>
                      <span className="block text-[11px] text-slate-500 mt-0.5">
                        Receive weekly digests, free Vibe Coding articles, and seminar invites via email. Unsubscribe anytime in My Library.
                      </span>
                    </span>
                  </label>
                )}
              </div>

              {formError && (
                <div role="alert" className="p-3 bg-rose-50 border border-rose-200 rounded-md text-xs font-medium text-rose-800">
                  {formError}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className={`w-full py-3 px-4 text-sm font-bold text-white ${accent.primaryBg} ${accent.primaryHoverBg} rounded-md transition-colors cursor-pointer flex items-center justify-center gap-2`}
              >
                {isSubmitting ? (
                  <span>Sending code...</span>
                ) : tab === 'login' ? (
                  'Sign In'
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>Continue & Send Verification Code</span>
                  </>
                )}
              </button>
            </>
          )}
        </form>

        {/* Instant Demo Role Switcher (non-production only) */}
        {!import.meta.env.PROD && (
          <div className="pt-5 border-t border-slate-200 space-y-3">
            <p className="text-xs font-bold text-slate-700">Instant Demo Role Switcher</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleInstantLogin('customer')}
                className="flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold border border-slate-300 rounded-md text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                <UserCheck className="w-3.5 h-3.5 text-emerald-700" />
                <span>Demo Student</span>
              </button>
              <button
                type="button"
                onClick={() => handleInstantLogin('instructor')}
                className="flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold border border-slate-300 rounded-md text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5 text-indigo-700" />
                <span>Demo Instructor</span>
              </button>
            </div>
            <div className="flex items-center justify-between pt-1 text-xs text-slate-500">
              <button
                type="button"
                onClick={() => handleAutofillDemo('customer')}
                className="hover:text-slate-900 underline cursor-pointer"
              >
                Autofill preview student
              </button>
              <span className="text-[11px] text-slate-400">Preview role switcher</span>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
