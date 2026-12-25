import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy } from 'lucide-react';
import axios from 'axios';
import { PageHeading } from '../components/StaffUI';
import { staffApi } from '../utils/staff';

export default function CreateCustomer() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [formUrl, setFormUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const link = useRef<HTMLInputElement>(null);

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (key: string) => String(form.get(key) || '').trim();
    setError('');
    setBusy(true);
    try {
      const response = await axios.post(`${staffApi}/customers`, {
        name: value('name'), email: value('email'), name1: value('name1'), name2: value('name2'),
      });
      setFormUrl(response.data.formUrl);
    } catch {
      setError('Asiakastunnuksen luominen epäonnistui. Tarkista tiedot ja yritä uudelleen.');
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    setError('');
    try {
      await navigator.clipboard.writeText(formUrl);
      setCopied(true);
    } catch {
      link.current?.select();
      setError('Kopiointi ei onnistunut. Kopioi valittu linkki käsin.');
    }
  }

  return (
    <>
      <PageHeading title={formUrl ? 'Asiakastunnus luotu' : 'Uusi asiakas'} back={['/customers', 'Asiakkaat']} />
      <div className="shell content narrow">
        {formUrl ? (
          <section className="panel staff-form">
            <h2>Henkilökohtainen lomakelinkki</h2>
            <p>Lähetä linkki vain asiakkaalle. Hän voi palata täydentämään tietojaan samalla linkillä.</p>
            <input aria-label="Lomakelinkki" value={formUrl} ref={link} readOnly onClick={event => event.currentTarget.select()} />
            {error && <p role="alert">{error}</p>}
            <div className="actions">
              <button className="button primary" onClick={copy}>
                {copied ? <><Check size={17} />Kopioitu</> : <><Copy size={17} />Kopioi linkki</>}
              </button>
              <Link className="text-link" to="/customers">Siirry asiakkaisiin</Link>
            </div>
          </section>
        ) : (
          <form className="panel staff-form" onSubmit={create}>
            <h2>Yhteystiedot</h2>
            <label className="field">Asiakkaan nimi<input name="name" required pattern=".*\S.*" autoComplete="off" /></label>
            <label className="field">Sähköposti<input name="email" type="email" required autoComplete="off" /></label>
            <div className="divider"><h2>Rakentajat</h2><p>Nimet näkyvät valmiina asiakaslomakkeella.</p></div>
            <label className="field">Ensimmäisen rakentajan nimi<input name="name1" required pattern=".*\S.*" /></label>
            <label className="field">Toisen rakentajan nimi (valinnainen)<input name="name2" /></label>
            {error && <p role="alert">{error}</p>}
            <div className="actions">
              <button className="button primary" disabled={busy}>{busy ? 'Luodaan…' : 'Luo asiakastunnus'}</button>
              <Link to="/customers" className="text-link">Peruuta</Link>
            </div>
          </form>
        )}
      </div>
    </>
  );
}
