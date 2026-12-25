import { useState } from 'react';
import { ArrowRight, Plus, UsersRound, UserRoundPlus } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { SearchBox } from '../components/StaffUI';
import { SubmissionTable } from './SubmissionList';

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const designer = user?.role === 'suunnittelija';
  return (
    <>
      <div className="desk-intro">
        <div className="shell">
          <div>
            <h1>Suunnittelun lähtötiedot</h1>
            <div className="actions">
              {designer ? (
                <form className="desk-search" onSubmit={event => {
                  event.preventDefault();
                  navigate(`/submissions?${new URLSearchParams({ q: query.trim() })}`);
                }}>
                  <SearchBox value={query} onChange={setQuery} label="Hae asiakkaan vastauksia" />
                  <button className="button primary">Hae</button>
                </form>
              ) : (
                <>
                  <Link to="/customers/new" className="button primary"><Plus size={18} />Uusi asiakas</Link>
                  <Link to="/customers" className="button"><UsersRound size={18} />Asiakkaat</Link>
                  {user?.role === 'admin' && <Link to="/representatives/new" className="text-link"><UserRoundPlus size={17} />Luo käyttäjä</Link>}
                </>
              )}
            </div>
          </div>
          <img className="house" src="/talo.png" alt="" />
        </div>
      </div>
      <section className="shell content">
        <div className="split toolbar">
          <h2>Viimeisimmät vastaukset</h2>
          <Link to="/submissions" className="text-link">Näytä kaikki <ArrowRight size={16} /></Link>
        </div>
        <SubmissionTable recent />
      </section>
    </>
  );
}
