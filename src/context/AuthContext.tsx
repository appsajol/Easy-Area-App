import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { auth, signInWithGoogle, logout as firebaseLogout } from '../lib/firebase';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  error: string | null;
  login: () => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const login = async () => {
    try {
      setError(null);
      await signInWithGoogle();
    } catch (err: any) {
      console.error(err);
      const code = err?.code || err?.message || '';
      if (
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request' ||
        code === 'auth/user-cancelled' ||
        code.includes('cancel') ||
        code.includes('canceled')
      ) {
        // User cancelled the sign-in flow; don't show an error.
        return;
      }

      let message = 'Login failed. Please try again.';
      if (code === 'auth/popup-blocked') {
        message = 'Popup blocked. Please allow popups for this site and try again.';
      } else if (code === 'auth/operation-not-allowed') {
        message = 'Google sign-in is not enabled in Firebase Console.';
      } else if (code === 'auth/unauthorized-domain') {
        message = 'This domain is not authorized in Firebase Console.';
      } else if (code === 'auth/network-request-failed') {
        message = 'Network error during sign-in. Check your internet connection and try again.';
      } else if (code === 'auth/invalid-credential' || code === 'auth/invalid-id-token') {
        message = 'Google sign-in credential was invalid. Check Firebase/Google Sign-In configuration.';
      } else if (typeof code === 'string' && code.startsWith('auth/')) {
        message = `Login failed (${code}). Please try again.`;
      }
      setError(message);
    }
  };

  const logout = async () => {
    await firebaseLogout();
  };

  const clearError = () => setError(null);

  return (
    <AuthContext.Provider value={{ user, loading, error, login, logout, clearError }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
