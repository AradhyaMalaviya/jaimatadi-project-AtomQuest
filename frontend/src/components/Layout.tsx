import React, { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

const Layout: React.FC = () => {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  const handleLogout = async () => {
    setIsSigningOut(true);
    setLogoutError('');
    try {
      await logout();
      navigate('/');
    } catch {
      setLogoutError('Sign-out could not be confirmed. Try again.');
    } finally {
      setIsSigningOut(false);
    }
  };

  if (!currentUser) {
    return <div>Loading...</div>; // Should not happen since we protect routes, but good fallback
  }

  return (
    <div style={{ fontFamily: 'sans-serif' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 20px', backgroundColor: '#0056b3', color: 'white' }}>
        <div>
          <h2 style={{ margin: 0 }}>AtomQuest</h2>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <span>{currentUser.name} | Role: {currentUser.role}</span>
          <button onClick={handleLogout} disabled={isSigningOut} style={{ padding: '5px 10px' }}>
            {isSigningOut ? 'Signing out…' : 'Logout'}
          </button>
        </div>
      </header>
      <main style={{ padding: '20px' }}>
        {logoutError && <p role="alert">{logoutError}</p>}
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;
