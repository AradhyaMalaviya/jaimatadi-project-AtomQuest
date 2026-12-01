import React, { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../services/api';

const Login: React.FC = () => {
  const { login, currentUser, mockUsers, ssoEnabled, isLoading } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [error, setError] = useState('');
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  const handleLogin = async (userId: string) => {
    setError('');
    setSelectedUserId(userId);
    try {
      await login(userId);
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setSelectedUserId(null);
    }
  };

  if (!isLoading && currentUser) return <Navigate to="/dashboard" replace />;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: '100px' }}>
      <h1>AtomQuest Goal Portal</h1>
      {ssoEnabled && <a href={api.ssoUrl}>Sign in with Microsoft</a>}
      {(error || params.has('signin')) && (
        <p role="alert" style={{ color: '#b91c1c' }}>{error || 'Microsoft sign-in could not be completed. Contact your AtomQuest administrator if it persists.'}</p>
      )}
      {mockUsers.length > 0 && <h2>Demo sign-in</h2>}
      {!isLoading && !ssoEnabled && mockUsers.length === 0 && <p>Sign-in is unavailable. Contact your AtomQuest administrator.</p>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '20px' }}>
        {mockUsers.map(user => (
          <button 
            key={user.id} 
            onClick={() => handleLogin(user.id)}
            disabled={isLoading || selectedUserId !== null}
            style={{ padding: '10px 20px', fontSize: '16px', cursor: isLoading || selectedUserId !== null ? 'wait' : 'pointer' }}
          >
            {selectedUserId === user.id ? 'Signing in...' : `Login as ${user.name} (${user.role})`}
          </button>
        ))}
      </div>
    </div>
  );
};

export default Login;
