import { useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { PageHeading, PasswordField } from '../components/StaffUI';
import { staffApi } from '../utils/staff';

export default function CreateRepresentative() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const email = String(values.get('email')).trim();
    const role = values.get('role');
    setError('');
    setSuccess('');
    setBusy(true);
    try {
      await axios.post(`${staffApi}/auth/register`, { email, password: values.get('password'), role });
      setSuccess(`${role === 'edustaja' ? 'Edustajan' : 'Suunnittelijan'} tunnus luotu: ${email}`);
      form.reset();
    } catch (err) {
      setError(axios.isAxiosError(err) && err.response?.data?.error === 'User already exists'
        ? 'Tällä sähköpostiosoitteella on jo käyttäjätunnus.' : 'Käyttäjän luominen epäonnistui. Yritä uudelleen.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeading title="Uusi käyttäjä" back={['/dashboard', 'Työpöytä']} />
      <div className="shell content narrow">
        <form className="panel staff-form" onSubmit={create}>
          <h2>Kirjautumistiedot</h2>
          <label className="field">Sähköposti<input type="email" name="email" required autoComplete="off" /></label>
          <PasswordField create />
          <fieldset className="role-options">
            <legend>Käyttäjärooli</legend>
            <label><input type="radio" name="role" value="edustaja" defaultChecked />
              <span>Edustaja<small>Hallinnoi omia asiakkaitaan ja näkee heidän vastauksensa.</small></span>
            </label>
            <label><input type="radio" name="role" value="suunnittelija" />
              <span>Suunnittelija<small>Näkee kaikkien asiakkaiden lähettämät vastaukset.</small></span>
            </label>
          </fieldset>
          {error && <p role="alert">{error}</p>}
          {success && <p className="success" role="status">{success}</p>}
          <div className="actions">
            <button className="button primary" disabled={busy}>{busy ? 'Luodaan…' : 'Luo käyttäjä'}</button>
            <Link className="text-link" to="/dashboard">Takaisin</Link>
          </div>
        </form>
      </div>
    </>
  );
}
