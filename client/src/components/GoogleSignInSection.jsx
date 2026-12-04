import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import { useAuth } from '../context/AuthContext';
import { AlertCircle } from 'lucide-react';

/**
 * Renders the "Continue with Google" sign-in option when VITE_GOOGLE_CLIENT_ID
 * is configured, or a clear informational fallback when not yet configured.
 */
export default function GoogleSignInSection({ onLoggedIn, onCloseModal }) {
  const { loginWithGoogle, setError } = useAuth();
  const navigate = useNavigate();
  const [googleNotice, setGoogleNotice] = useState('');
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const googleClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();

  const handleGoogleSuccess = async (credentialResponse) => {
    setGoogleNotice('');
    setError(null);
    if (!credentialResponse?.credential) {
      setGoogleNotice('Google did not return a valid credential. Please try again.');
      return;
    }

    setIsGoogleLoading(true);
    try {
      const result = await loginWithGoogle(credentialResponse.credential);
      if (result.status === 'LOGGED_IN') {
        if (onLoggedIn) {
          onLoggedIn();
        } else {
          navigate('/dashboard');
        }
      } else if (result.status === 'NEEDS_REGISTRATION') {
        if (onCloseModal) onCloseModal();
        navigate('/register', {
          state: {
            googleProfile: result.googleProfile,
            googleSignupToken: result.googleSignupToken
          }
        });
      }
    } catch (err) {
      setGoogleNotice(err.message || 'Google Sign-In failed. Please try email and password.');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="mt-5">
      <div className="relative flex items-center justify-center mb-4">
        <div className="border-t border-slate-200 w-full" />
        <span className="bg-white px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 shrink-0">
          Or Continue With
        </span>
        <div className="border-t border-slate-200 w-full" />
      </div>

      {googleNotice && (
        <div className="mb-3 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
          <span>{googleNotice}</span>
        </div>
      )}

      {googleClientId ? (
        <div className={`flex justify-center ${isGoogleLoading ? 'opacity-60 pointer-events-none' : ''}`}>
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={() => setGoogleNotice('Google Sign-In was cancelled or blocked. Please try again.')}
            useOneTap={false}
            theme="outline"
            shape="pill"
            size="large"
            text="continue_with"
          />
        </div>
      ) : (
        <button
          type="button"
          onClick={() =>
            setGoogleNotice(
              'Google Sign-In activates once VITE_GOOGLE_CLIENT_ID and GOOGLE_CLIENT_ID are configured. Please sign in with email/password for now.'
            )
          }
          className="w-full py-2.5 px-4 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center justify-center gap-2.5 transition-all"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
          <span>Continue with Google</span>
        </button>
      )}
    </div>
  );
}
