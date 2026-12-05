import { useEffect, useRef } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth, isRouteUnlocked } from '../context/AuthContext';

export default function RequireAuth({ children }) {
  const { isLoggedIn, showToast } = useAuth();
  const location = useLocation();
  const notifiedRef = useRef('');

  const allowed = isLoggedIn || isRouteUnlocked(location.pathname);

  useEffect(() => {
    const key = location.pathname + location.search;
    if (!allowed && notifiedRef.current !== key) {
      notifiedRef.current = key;
      showToast(
        'lock',
        'Login Required',
        'This tool is locked. Please sign in or register first.'
      );
    }
  }, [allowed, location.pathname, location.search, showToast]);

  if (!allowed) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }

  return children;
}