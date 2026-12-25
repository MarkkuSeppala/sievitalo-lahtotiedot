import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Plus, Trash2 } from 'lucide-react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { DataState, PageHeading, SearchBox } from '../components/StaffUI';
import { formatDate, staffApi, useStaffData } from '../utils/staff';

interface Customer {
  id: number;
  name: string;
  email: string;
  token: string;
  created_at: string;
  submission_count: number | string;
  last_submission: string | null;
  edustaja_email?: string | null;
}

export default function CustomerList() {
  const { user } = useAuth();
  const { data, error, retry } = useStaffData<{ customers: Customer[] }>('/customers');
  const [query, setQuery] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState<Customer>();
  const [busy, setBusy] = useState(false);
  const [deleteError, setDeleteError] = useState(false);
  const customers = data?.customers || [];
  const visible = customers.filter(item =>
    `${item.name} ${item.email} ${item.edustaja_email || ''}`.toLowerCase().includes(query.trim().toLowerCase()));

  async function remove() {
    if (!selected || busy) return;
    setBusy(true);
    setDeleteError(false);
    try {
      await axios.delete(`${staffApi}/customers/${selected.id}`);
      dialog.current?.close();
      retry();
    } catch {
      setDeleteError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeading title="Asiakkaat" actions={user?.role !== 'suunnittelija' &&
        <Link to="/customers/new" className="button primary"><Plus size={18} />Uusi asiakas</Link>} />
      <section className="shell content">
        <div className="split toolbar">
          <SearchBox label="Hae asiakasta tai edustajaa" value={query} onChange={setQuery} />
          {data && <span className="result-count" role="status">{visible.length} {visible.length === 1 ? 'asiakas' : 'asiakasta'}</span>}
        </div>
        <div className="panel">
          {!visible.length ? (
            <DataState error={error} retry={retry} empty={data && (customers.length ? 'Haulla ei löytynyt asiakkaita.' : 'Ei vielä asiakkaita.')} />
          ) : (
            <table aria-label="Asiakkaat">
              <thead><tr><th>Asiakas</th><th>Luotu</th><th>Edustaja</th><th>Vastaukset</th><th>Toiminnot</th></tr></thead>
              <tbody>
                {visible.map(item => (
                  <tr key={item.id}>
                    <td><strong>{item.name}</strong><small>{item.email}</small></td>
                    <td data-label="Luotu">{formatDate(item.created_at)}</td>
                    <td data-label="Edustaja">{item.edustaja_email || '–'}</td>
                    <td data-label="Vastaukset">
                      {Number(item.submission_count) > 0 ? (
                        <div>
                          <Link to={`/submissions?token=${encodeURIComponent(item.token)}`} className="text-link">
                            {item.submission_count} {Number(item.submission_count) === 1 ? 'vastaus' : 'vastausta'}
                          </Link>
                          <small>Viimeisin {formatDate(item.last_submission)}</small>
                        </div>
                      ) : 'Ei vielä vastauksia'}
                    </td>
                    <td>
                      <div className="actions">
                        <a className="text-link" href={`/form/${encodeURIComponent(item.token)}`} target="_blank" rel="noopener noreferrer">
                          Avaa lomake <ExternalLink size={15} />
                        </a>
                        {user?.role === 'admin' && (
                          <button className="icon-button remove" title="Poista asiakas" aria-label={`Poista asiakas: ${item.name}`}
                            onClick={() => { setSelected(item); setDeleteError(false); dialog.current?.showModal(); }}>
                            <Trash2 size={17} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
      {user?.role === 'admin' && (
        <dialog ref={dialog} aria-labelledby="delete-title" className="panel staff-form"
          onCancel={event => { if (busy) event.preventDefault(); }}>
          <h2 id="delete-title">Poistetaanko asiakas?</h2>
          <div><strong>{selected?.name}</strong><p>{selected?.email}</p></div>
          <p>Myös kaikki asiakkaan vastaukset ja liitteet poistetaan. Tätä ei voi perua.</p>
          {deleteError && <p role="alert">Asiakkaan poistaminen epäonnistui. Yritä uudelleen.</p>}
          <div className="actions">
            <button className="button" disabled={busy} onClick={() => dialog.current?.close()}>Peruuta</button>
            <button className="button danger" disabled={busy} onClick={remove}>{busy ? 'Poistetaan…' : 'Poista asiakas'}</button>
          </div>
        </dialog>
      )}
    </>
  );
}
