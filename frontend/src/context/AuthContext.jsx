import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { CheckCircle2, AlertTriangle, Info, Lock, X } from 'lucide-react';

const AuthContext = createContext(null);

// Only these tools work without signing in (all others are locked)
export const UNLOCKED_ROUTES = ['/merge', '/split'];

export function isRouteUnlocked(path) {
  const clean = String(path || '').split('?')[0].replace(/\/+$/, '') || '/';
  return UNLOCKED_ROUTES.includes(clean);
}

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem('user') || 'null');
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('token') || '');
  const [user, setUser] = useState(readStoredUser);
  const [toasts, setToasts] = useState([]);

  const isLoggedIn = Boolean(token);

  // Keep login and logout in sync across tabs
  useEffect(() => {
    const syncAuth = () => {
      setToken(localStorage.getItem('token') || '');
      setUser(readStoredUser());
    };
    window.addEventListener('storage', syncAuth);
    return () => window.removeEventListener('storage', syncAuth);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((type, title, message) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [{ id, type, title, message }, ...prev].slice(0, 3));
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const setSession = useCallback((newToken, newUser) => {
    if (newToken) {
      localStorage.setItem('token', newToken);
      setToken(newToken);
    }
    if (newUser) {
      localStorage.setItem('user', JSON.stringify(newUser));
      setUser(newUser);
    }
  }, []);

  const logout = useCallback(() => {
    const prevName = user?.name;
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken('');
    setUser(null);
    showToast(
      'info',
      'Logged out',
      prevName ? `See you soon, ${prevName}!` : 'You have been logged out successfully.'
    );
  }, [user, showToast]);

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        isLoggedIn,
        setSession,
        logout,
        showToast,
      }}
    >
      {children}

      {/* Message-Style Glassy Toastr Notifications (Top Center) */}
      {toasts.length > 0 && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[1100] flex flex-col gap-2.5 w-[380px] max-w-[calc(100vw-2rem)] pointer-events-none">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-2xl bg-neutral-950/85 backdrop-blur-2xl backdrop-saturate-150 text-white border shadow-[inset_0_1px_1px_rgba(255,255,255,0.28),0_18px_45px_rgba(0,0,0,0.55)] transition-all ${
                t.type === 'success'
                  ? 'border-emerald-400/60'
                  : t.type === 'lock'
                  ? 'border-amber-400/60'
                  : t.type === 'error'
                  ? 'border-red-500/70'
                  : 'border-white/25'
              }`}
            >
              <div
                className={`p-1.5 rounded-xl shrink-0 mt-0.5 ${
                  t.type === 'success'
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : t.type === 'lock'
                    ? 'bg-amber-500/20 text-amber-300'
                    : t.type === 'error'
                    ? 'bg-red-500/20 text-red-400'
                    : 'bg-white/15 text-sky-300'
                }`}
              >
                {t.type === 'success' && <CheckCircle2 size={16} />}
                {t.type === 'lock' && <Lock size={16} />}
                {t.type === 'error' && <AlertTriangle size={16} />}
                {t.type === 'info' && <Info size={16} />}
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-white leading-tight">{t.title}</p>
                {t.message && (
                  <p className="text-[11px] text-gray-300 mt-0.5 leading-snug">{t.message}</p>
                )}
              </div>

              <button
                type="button"
                aria-label="Close message"
                onClick={() => dismissToast(t.id)}
                className="text-white/50 hover:text-white shrink-0 mt-0.5"
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}