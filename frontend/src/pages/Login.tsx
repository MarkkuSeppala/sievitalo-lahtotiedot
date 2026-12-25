import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import axios from 'axios';
import { PasswordField } from '../components/StaffUI';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login, user, loading } = useAuth();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError('');
    setBusy(true);
    try {
      await login(String(form.get('email')).trim(), String(form.get('password')));
    } catch (err) {
      setError(axios.isAxiosError(err) && err.response?.status === 401
        ? 'Tarkista sähköpostiosoite ja salasana.' : 'Kirjautuminen epäonnistui. Yritä uudelleen.');
    } finally {
      setBusy(false);
    }
  }

  if (user) return <Navigate to="/dashboard" replace />;
  return (
    <main className="staff login">
      <div className="shell">
        <div className="login-brand">
          <img className="brand" src="/sievitalo-tunnus.png" alt="Sievitalo" />
          <h1>Suunnittelun lähtötiedot</h1>
          <img className="house" src="/talo.png" alt="" />
        </div>
        <form className="panel staff-form" onSubmit={handleSubmit}>
          <div><h2>Kirjaudu sisään</h2><p>Henkilökunnan työpöytä</p></div>
          <label className="field">Sähköposti
            <input type="email" name="email" autoComplete="username" required />
          </label>
          <PasswordField />
          {error && <p role="alert">{error}</p>}
          <button className="button primary" disabled={busy || loading}>
            {busy ? 'Kirjaudutaan…' : 'Kirjaudu sisään'} <ArrowRight size={18} />
          </button>
        </form>
      </div>
    </main>
  );
}
