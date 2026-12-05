import { useState } from 'react';
import { signInWithPopup, signOut, type User } from 'firebase/auth';
import { ArrowLeft, Lock, LogOut, ShieldAlert } from 'lucide-react';
import { auth, googleProvider } from '../../lib/firebase';

interface AdminLoginProps {
  user: User | null;
  isUnauthorized: boolean;
  onNavigateStorefront: () => void;
}

export function AdminLogin({
  user,
  isUnauthorized,
  onNavigateStorefront,
}: AdminLoginProps) {
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    setError(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user') {
        setError('Sign-in window was closed before completing login.');
      } else if (code === 'auth/popup-blocked') {
        setError('Browser blocked the sign-in popup. Please allow popups and try again.');
      } else {
        setError(err instanceof Error ? err.message : 'Unable to sign in right now.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  return (
    <div className="min-h-screen bg-[#0F172A] text-slate-100 flex flex-col justify-between p-6">
      <div>
        <button
          type="button"
          onClick={onNavigateStorefront}
          className="inline-flex items-center gap-2 text-xs font-medium text-slate-400 hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Return to Storefront
        </button>
      </div>

      <div className="w-full max-w-md mx-auto bg-slate-900 border border-slate-800 rounded-xl p-8">
        <div className="w-11 h-11 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-200 mb-6">
          {isUnauthorized ? (
            <ShieldAlert className="w-5 h-5 text-amber-400" aria-hidden="true" />
          ) : (
            <Lock className="w-5 h-5" aria-hidden="true" />
          )}
        </div>

        <p className="text-xs font-medium text-slate-400 mb-1.5">Kova Lounge Console</p>
        <h1 className="text-2xl font-semibold text-white tracking-tight">
          {isUnauthorized ? 'Administrator Access Required' : 'Private Admin Sign In'}
        </h1>

        {isUnauthorized && user ? (
          <div className="mt-4 space-y-5">
            <p className="text-sm text-slate-300 leading-relaxed">
              You are signed in as{' '}
              <span className="font-mono text-white">{user.email}</span>, which is not authorized to manage this product catalog.
            </p>
            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-950 bg-white hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                Sign Out and Switch Account
              </button>
              <button
                type="button"
                onClick={onNavigateStorefront}
                className="w-full px-4 py-2.5 text-sm font-medium text-slate-300 hover:text-white border border-slate-700 rounded-lg transition-colors cursor-pointer"
              >
                Go Back to Public Catalog
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-3 space-y-6">
            <p className="text-sm text-slate-400 leading-relaxed">
              Sign in with your authorized Google account to manage products, upload photography, and organize catalog categories.
            </p>

            {error && (
              <div className="p-3.5 rounded-lg bg-red-950/60 border border-red-800/80 text-xs text-red-200 leading-relaxed">
                {error}
              </div>
            )}

            <button
              type="button"
              disabled={signingIn}
              onClick={handleGoogleLogin}
              className="w-full inline-flex items-center justify-center gap-3 px-4 py-3 text-sm font-semibold text-slate-950 bg-white hover:bg-slate-100 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                />
                <path
                  fill="#34A853"
                  d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 0 0 0 10.76l3.98-3.09z"
                />
                <path
                  fill="#EA4335"
                  d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                />
              </svg>
              {signingIn ? 'Signing in...' : 'Continue with Google'}
            </button>
          </div>
        )}
      </div>

      <p className="text-center text-xs text-slate-500">
        Protected by Firebase Authentication &amp; Firestore Security Rules
      </p>
    </div>
  );
}
