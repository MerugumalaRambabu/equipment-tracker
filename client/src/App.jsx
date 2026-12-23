import { useCallback, useState } from 'react';
import Login from './components/Login.jsx';
import Dashboard from './components/Dashboard.jsx';

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem('token'));

  const signIn = useCallback((value) => {
    localStorage.setItem('token', value);
    setToken(value);
  }, []);
  const signOut = useCallback(() => {
    localStorage.removeItem('token');
    setToken(null);
  }, []);

  return token
    ? <Dashboard token={token} onSignOut={signOut} />
    : <Login onSignedIn={signIn} />;
}
