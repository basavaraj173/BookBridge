import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
} from 'lucide-react';
import { DbStatusBanner } from '../components/DbStatusBanner.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { api, ApiError } from '../services/api.ts';
import type { UserRole } from '../types/index.ts';

type AuthMode = 'login' | 'signup' | 'forgot' | 'reset';

export function AuthPage({ defaultMode }: { defaultMode?: AuthMode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    user,
    passwordRecovery,
    login,
    register,
    requestPasswordReset,
    updatePassword,
    clearPasswordRecovery,
  } = useAuth();
  const { showToast } = useToast();

  const deriveMode = (): AuthMode => {
    if (passwordRecovery || location.pathname === '/reset-password') return 'reset';
    if (defaultMode) return defaultMode;
    if (location.pathname === '/signup') return 'signup';
    if (location.pathname === '/forgot-password') return 'forgot';
    return 'login';
  };

  const [mode, setMode] = useState<AuthMode>(deriveMode);
  const [hasAdmin, setHasAdmin] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [confirmationEmail, setConfirmationEmail] = useState('');

  // Login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPw, setShowLoginPw] = useState(false);
  const [rememberDevice, setRememberDevice] = useState(true);

  // Signup fields
  const [fullName, setFullName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<UserRole>('student');
  const [institution, setInstitution] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [showSignupPw, setShowSignupPw] = useState(false);

  // Forgot & Reset password fields
  const [forgotEmail, setForgotEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  useEffect(() => {
    setMode(deriveMode());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname, defaultMode, passwordRecovery]);

  useEffect(() => {
    let active = true;
    async function checkAdmin() {
      try {
        const res = await api.auth.status();
        if (active) setHasAdmin(res.hasAdmin);
      } catch {
        // Keep safe default
      }
    }
    void checkAdmin();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (user && mode !== 'reset' && !passwordRecovery) {
      const targetFrom = (location.state as { from?: string } | null)?.from;
      const defaultRoute =
        user.role === 'staff' || user.role === 'admin' ? '/admin' : '/dashboard';
      navigate(targetFrom || defaultRoute, { replace: true });
    }
  }, [user, mode, passwordRecovery, location.state, navigate]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const signedIn = await login(loginEmail, loginPassword);
      showToast(`Welcome back, ${signedIn.name}!`, 'success');
      const from = (location.state as { from?: string } | null)?.from;
      const target =
        from ||
        (signedIn.role === 'staff' || signedIn.role === 'admin' ? '/admin' : '/dashboard');
      navigate(target, { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignup = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setConfirmationEmail('');
    if (signupPassword.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await register({
        name: fullName,
        email: signupEmail,
        phone,
        role,
        institution,
        password: signupPassword,
      });
      if (res.needsEmailConfirmation) {
        setConfirmationEmail(signupEmail.trim());
        showToast('Account created! Please confirm your email address.', 'info');
      } else {
        showToast('BookBridge account created!', 'success');
        const target =
          res.user.role === 'staff' || res.user.role === 'admin' ? '/admin' : '/dashboard';
        navigate(target, { replace: true });
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to register account.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgot = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setResetSent(false);
    setSubmitting(true);
    try {
      await requestPasswordReset(forgotEmail);
      setResetSent(true);
      showToast('Password reset link sent!', 'success');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to send reset link.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await updatePassword(newPassword);
      clearPasswordRecovery();
      showToast('Password updated successfully!', 'success');
      navigate(
        user?.role === 'staff' || user?.role === 'admin' ? '/admin' : '/dashboard',
        { replace: true }
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to update password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface font-body">
      {/* Minimal Stitch Auth Header */}
      <header className="bg-light-surface-container-lowest border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-gutter-sm text-light-primary">
            <span className="w-9 h-9 rounded-DEFAULT bg-light-primary text-light-on-primary flex items-center justify-center">
              <BookOpen className="w-5 h-5" aria-hidden="true" />
            </span>
            <span className="font-headline text-headline-sm text-light-primary">BookBridge</span>
          </Link>

          {mode === 'forgot' || mode === 'reset' ? (
            <Link
              to="/login"
              className="font-label text-label-md text-light-secondary hover:underline"
            >
              Back to Login
            </Link>
          ) : mode === 'signup' ? (
            <div className="flex items-center gap-gutter-sm">
              <span className="hidden sm:inline font-body text-body-sm text-light-on-surface-variant">
                Already have an account?
              </span>
              <Link
                to="/login"
                className="font-label text-label-md text-light-secondary hover:underline"
              >
                Login
              </Link>
            </div>
          ) : (
            <Link
              to="/"
              className="inline-flex items-center gap-gutter-xs font-label text-label-md text-light-on-surface-variant hover:text-light-primary"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back to Home</span>
            </Link>
          )}
        </div>
      </header>

      <DbStatusBanner />

      <main className="flex-1 flex items-center justify-center px-gutter-md py-gutter-xl">
        {/* LOGIN CARD */}
        {mode === 'login' && (
          <div className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl shadow-sm">
            <div className="mb-gutter-lg">
              <h1 className="font-headline text-headline-lg text-light-primary">Welcome back</h1>
              <p className="font-body text-body-md text-light-on-surface-variant mt-gutter-xs">
                Sign in to borrow books, track due dates, and manage exchanges.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-gutter-md p-gutter-md rounded-DEFAULT bg-light-error-container text-light-on-error-container font-body text-body-sm"
              >
                {error}
              </div>
            )}

            <form onSubmit={(e) => void handleLogin(e)} className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface">
                  Email address
                </span>
                <div className="relative flex items-center">
                  <span
                    aria-hidden="true"
                    className="absolute left-gutter-md text-light-on-surface-variant pointer-events-none flex items-center"
                  >
                    <Mail className="w-4 h-4" />
                  </span>
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="you@school.edu"
                    className="w-full pl-10 pr-gutter-md py-gutter-sm rounded-DEFAULT bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-secondary focus:ring-2 focus:ring-light-secondary/20 focus:outline-none"
                  />
                </div>
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-md text-light-on-surface">Password</span>
                  <Link
                    to="/forgot-password"
                    className="font-label text-label-sm text-light-secondary hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative flex items-center">
                  <span
                    aria-hidden="true"
                    className="absolute left-gutter-md text-light-on-surface-variant pointer-events-none flex items-center"
                  >
                    <Lock className="w-4 h-4" />
                  </span>
                  <input
                    type={showLoginPw ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-10 py-gutter-sm rounded-DEFAULT bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-secondary focus:ring-2 focus:ring-light-secondary/20 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPw((v) => !v)}
                    aria-label="Toggle password visibility"
                    className="absolute right-gutter-sm p-1 text-light-on-surface-variant hover:text-light-primary cursor-pointer"
                  >
                    {showLoginPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </label>

              <label className="flex items-center gap-gutter-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberDevice}
                  onChange={(e) => setRememberDevice(e.target.checked)}
                  className="rounded-sm border-light-outline-variant text-light-secondary focus:ring-light-secondary"
                />
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Keep me signed in on this device
                </span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm min-h-11 rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change disabled:opacity-60 cursor-pointer"
              >
                <span>{submitting ? 'Signing in...' : 'Sign In to BookBridge'}</span>
              </button>
            </form>

            <div className="mt-gutter-lg pt-gutter-md border-t border-light-outline-variant flex flex-col gap-gutter-sm text-center">
              <p className="font-body text-body-sm text-light-on-surface-variant">
                New to BookBridge?{' '}
                <Link
                  to="/signup"
                  className="font-label text-label-md text-light-secondary hover:underline"
                >
                  Create an account
                </Link>
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Library staff?{' '}
                <Link
                  to="/admin"
                  className="font-label text-label-md text-light-primary hover:underline"
                >
                  Go to Staff Portal
                </Link>
              </p>
            </div>
          </div>
        )}

        {/* SIGN UP CARD */}
        {mode === 'signup' && (
          <div className="w-full max-w-lg bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl shadow-sm">
            <div className="mb-gutter-lg">
              <h1 className="font-headline text-headline-lg text-light-primary">
                Create your account
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant mt-gutter-xs">
                Join students, educators, and community readers sharing books across local branches.
              </p>
            </div>

            {confirmationEmail && (
              <div className="mb-gutter-md p-gutter-md rounded-DEFAULT bg-success-container text-on-success-container flex items-start gap-gutter-sm">
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-label text-label-md">Confirm your email to continue</p>
                  <p className="font-body text-body-sm mt-0.5">
                    We sent a verification link to <strong>{confirmationEmail}</strong>. Once
                    confirmed, return here to sign in.
                  </p>
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mb-gutter-md p-gutter-md rounded-DEFAULT bg-light-error-container text-light-on-error-container font-body text-body-sm"
              >
                {error}
              </div>
            )}

            <form onSubmit={(e) => void handleSignup(e)} className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface">Full Name</span>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g., Maya Lin"
                  className="w-full px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-secondary focus:ring-2 focus:ring-light-secondary/20 focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-light-on-surface">Email</span>
                  <input
                    type="email"
                    required
                    value={signupEmail}
                    onChange={(e) => setSignupEmail(e.target.value)}
                    placeholder="maya@lincolnhigh.edu"
                    className="w-full px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-secondary focus:ring-2 focus:ring-light-secondary/20 focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-light-on-surface">
                    Phone Number
                  </span>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="(503) 555-0148"
                    className="w-full px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-secondary focus:ring-2 focus:ring-light-secondary/20 focus:outline-none"
                  />
                </label>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface">User Type</span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
                  {(
                    [
                      { value: 'student', label: 'Student' },
                      { value: 'community', label: 'Community Member' },
                      { value: 'staff', label: 'Library Staff' },
                    ] as const
                  ).map((opt) => (
                    <label
                      key={opt.value}
                      className={`flex items-center gap-gutter-sm p-gutter-sm rounded-DEFAULT border cursor-pointer transition-colors ${
                        role === opt.value
                          ? 'border-light-secondary bg-light-secondary-container'
                          : 'border-light-outline-variant bg-light-surface-container-low'
                      }`}
                    >
                      <input
                        type="radio"
                        name="userType"
                        value={opt.value}
                        checked={role === opt.value}
                        onChange={() => setRole(opt.value)}
                        className="text-light-secondary focus:ring-light-secondary"
                      />
                      <span className="font-label text-label-md text-light-on-surface">
                        {opt.label}
                      </span>
                    </label>
                  ))}
                </div>
                {!hasAdmin && (
                  <label
                    className={`mt-1 flex items-center gap-gutter-sm p-gutter-sm rounded-DEFAULT border cursor-pointer transition-colors ${
                      role === 'admin'
                        ? 'border-light-secondary bg-light-secondary-container'
                        : 'border-light-outline-variant bg-light-surface-container-low'
                    }`}
                  >
                    <input
                      type="radio"
                      name="userType"
                      value="admin"
                      checked={role === 'admin'}
                      onChange={() => setRole('admin')}
                      className="text-light-secondary focus:ring-light-secondary"
                    />
                    <span className="font-label text-label-md text-light-on-surface">
                      System Administrator (First-Run Setup — no admin registered yet)
                    </span>
                  </label>
                )}
              </div>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface">
                  School, Branch, or Neighborhood (Optional)
                </span>
                <input
                  type="text"
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  placeholder="e.g., Lincoln High School / Oakridge Branch"
                  className="w-full px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-secondary focus:ring-2 focus:ring-light-secondary/20 focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface">Password</span>
                <div className="relative flex items-center">
                  <input
                    type={showSignupPw ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={signupPassword}
                    onChange={(e) => setSignupPassword(e.target.value)}
                    placeholder="Create a strong password (8+ characters)"
                    className="w-full px-gutter-md pr-10 py-gutter-sm rounded-DEFAULT bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-secondary focus:ring-2 focus:ring-light-secondary/20 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSignupPw((v) => !v)}
                    aria-label="Toggle password visibility"
                    className="absolute right-gutter-sm p-1 text-light-on-surface-variant hover:text-light-primary cursor-pointer"
                  >
                    {showSignupPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full mt-gutter-xs inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm min-h-11 rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change disabled:opacity-60 cursor-pointer"
              >
                <span>{submitting ? 'Creating account...' : 'Create BookBridge Account'}</span>
              </button>
            </form>
          </div>
        )}

        {/* FORGOT PASSWORD CARD */}
        {mode === 'forgot' && (
          <div className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl shadow-sm">
            <div className="w-11 h-11 rounded-DEFAULT bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center mb-gutter-md">
              <KeyRound className="w-5 h-5" aria-hidden="true" />
            </div>
            <h1 className="font-headline text-headline-lg text-light-primary">
              Reset your password
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant mt-gutter-xs mb-gutter-lg">
              Enter the email linked to your BookBridge account and we will send a password reset
              link.
            </p>

            {resetSent && (
              <div className="mb-gutter-md p-gutter-md rounded-DEFAULT bg-success-container text-on-success-container flex items-start gap-gutter-sm">
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-label text-label-md">Reset link sent</p>
                  <p className="font-body text-body-sm">
                    Check your inbox for instructions to choose a new password.
                  </p>
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mb-gutter-md p-gutter-md rounded-DEFAULT bg-light-error-container text-light-on-error-container font-body text-body-sm"
              >
                {error}
              </div>
            )}

            <form onSubmit={(e) => void handleForgot(e)} className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface">
                  Email address
                </span>
                <input
                  type="email"
                  required
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="maya.lin@lincolnhigh.edu"
                  className="w-full px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-secondary focus:ring-2 focus:ring-light-secondary/20 focus:outline-none"
                />
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center px-gutter-lg py-gutter-sm min-h-[44px] rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change disabled:opacity-60 cursor-pointer"
              >
                <span>{submitting ? 'Sending link...' : 'Send Reset Link'}</span>
              </button>
            </form>
          </div>
        )}

        {/* UPDATE PASSWORD CARD (FROM EMAIL RECOVERY LINK) */}
        {mode === 'reset' && (
          <div className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl shadow-sm">
            <div className="w-11 h-11 rounded-DEFAULT bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center mb-gutter-md">
              <KeyRound className="w-5 h-5" aria-hidden="true" />
            </div>
            <h1 className="font-headline text-headline-lg text-light-primary">
              Choose a new password
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant mt-gutter-xs mb-gutter-lg">
              Enter your new password below to finish securing your BookBridge account.
            </p>

            {error && (
              <div
                role="alert"
                className="mb-gutter-md p-gutter-md rounded-DEFAULT bg-light-error-container text-light-on-error-container font-body text-body-sm"
              >
                {error}
              </div>
            )}

            <form
              onSubmit={(e) => void handleResetPassword(e)}
              className="flex flex-col gap-gutter-md"
            >
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface">New Password</span>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="w-full px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-secondary focus:ring-2 focus:ring-light-secondary/20 focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface">
                  Confirm New Password
                </span>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Re-enter your new password"
                  className="w-full px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-secondary focus:ring-2 focus:ring-light-secondary/20 focus:outline-none"
                />
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center px-gutter-lg py-gutter-sm min-h-[44px] rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change disabled:opacity-60 cursor-pointer"
              >
                <span>{submitting ? 'Updating...' : 'Save New Password'}</span>
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
