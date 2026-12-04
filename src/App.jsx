import { useState, useEffect } from 'react';
import { supabase, tipoEnlaceInicial } from './supabaseClient';
import BitacoraTalento from './BitacoraTalento.jsx';
import Login from './Login.jsx';
import Responder from './Responder.jsx';
import CrearContrasena from './CrearContrasena.jsx';

const GRADIENT_DARK = 'linear-gradient(160deg, #12232e 0%, #203647 100%)';

export default function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  // Al llegar desde un correo de invitación o de recuperación, primero se crea la contraseña.
  const [necesitaContrasena, setNecesitaContrasena] = useState(['invite', 'recovery'].includes(tipoEnlaceInicial));

  const path = window.location.pathname;
  const responderMatch = path.match(/^\/responder\/(.+)$/);

  useEffect(() => {
    if (responderMatch) return;

    supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      setSession(currentSession);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, currentSession) => {
      if (event === 'PASSWORD_RECOVERY') setNecesitaContrasena(true);
      setSession(currentSession);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (responderMatch) {
    return <Responder token={responderMatch[1]} />;
  }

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

  if (necesitaContrasena) {
    return (
      <CrearContrasena
        tipoEnlace={tipoEnlaceInicial}
        onListo={() => {
          setNecesitaContrasena(false);
          window.history.replaceState(null, '', window.location.pathname);
        }}
      />
    );
  }

  return <BitacoraTalento onSignOut={handleSignOut} />;
}