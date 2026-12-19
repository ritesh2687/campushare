import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Loader from '../components/ui/Loader';
import { useAuth } from '../context/AuthContext';

export default function OAuthCallbackPage() {
  const { refreshUser } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;

    async function finalizeOAuth() {
      const user = await refreshUser();
      if (!active) return;

      if (!user) {
        navigate('/login?error=oauth_failed', { replace: true });
        return;
      }

      navigate(user.role === 'admin' ? '/admin' : '/student', {
        replace: true,
      });
    }

    finalizeOAuth();
    return () => {
      active = false;
    };
  }, [refreshUser, navigate]);

  return <Loader fullPage label="Completing Google sign-in..." />;
}
