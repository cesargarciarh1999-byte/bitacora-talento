import { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import BitacoraTalento from './BitacoraTalento.jsx';
import Login from './Login.jsx';

const GRADIENT_DARK = 'linear-gradient(160deg, #12232e 0%, #203647 100%)';

export default function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      setSession(currentSession);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      setSession(currentSession);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleSignOut = () => {
    supabase.auth.signOut();
  };

  if (loading) {
    return (
      <div className="min-h-screen" style={{ background: GRADIENT_DARK }} />
    );
  }

  if (!session) {
    return <Login />;
  }

  return <BitacoraTalento onSignOut={handleSignOut} />;
}
