import { Navigate, useLocation } from 'react-router';
import { useAuth } from '../hooks/useAuth.js';
import Loading from './Loading.jsx';

export default function RequireAuth({ children }) {
  const { isLoggedIn, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Loading />;
  if (!isLoggedIn) {
    const redirect = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?redirect=${redirect}`} replace />;
  }
  return children;
}
