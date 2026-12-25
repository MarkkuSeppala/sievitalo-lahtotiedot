import { ChevronRight } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { DataState, PageHeading, SearchBox, SubmissionStatus } from '../components/StaffUI';
import { formatDate, useStaffData, type Submission } from '../utils/staff';

export function SubmissionTable({ recent, token }: { recent?: boolean; token?: string | null }) {
  const [params, setParams] = useSearchParams();
  const query = token || recent ? '' : params.get('q') || '';
  const setQuery = (q: string) => setParams(q ? { q } : {}, { replace: true });
  const from = recent ? '/dashboard' : `/submissions${params.size ? `?${params}` : ''}`;
  const path = token ? `/customers/${encodeURIComponent(token)}/submissions` : '/submissions';
  const { data, error, retry } = useStaffData<{ submissions: Submission[] }>(path);
  const rows = data?.submissions || [];
  const visible = recent ? rows.slice(0, 5) : rows.filter(item =>
    `${item.customer_name} ${item.customer_email}`.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <>
      {!recent && <div className="split toolbar">
        {token ? <h2>{rows[0]?.customer_name || 'Asiakkaan vastaukset'}</h2>
          : <SearchBox value={query} onChange={setQuery} label="Hae nimellä tai sähköpostilla" />}
        {data && <span className="result-count" role="status">{visible.length} {visible.length === 1 ? 'vastaus' : 'vastausta'}</span>}
      </div>}
      <div className="panel">
        {!visible.length ? (
          <DataState error={error} retry={retry} empty={data && (rows.length ? 'Haulla ei löytynyt vastauksia.' : 'Ei vielä lähetettyjä vastauksia.')} />
        ) : (
          <table aria-label={recent ? 'Viimeisimmät vastaukset' : 'Vastaukset'}>
            <thead><tr><th>Asiakas</th><th>Lähetysaika</th><th>Versio</th><th>Tila</th><th aria-label="Avaa vastaus" /></tr></thead>
            <tbody>
              {visible.map(item => (
                <tr key={item.id}>
                  <td><strong>{item.customer_name}</strong><small>{item.customer_email}</small></td>
                  <td data-label="Lähetysaika">{formatDate(item.submitted_at, true)}</td>
                  <td data-label="Versio">{item.version ?? '–'}</td>
                  <td data-label="Tila"><SubmissionStatus status={item.status} /></td>
                  <td>
                    <Link className="text-link" aria-label={`Avaa vastaus: ${item.customer_name}, versio ${item.version ?? '–'}`}
                      to={`/submissions/${item.id}`} state={{ from }}>
                      Avaa <ChevronRight size={17} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}

export default function SubmissionList() {
  const [params] = useSearchParams();
  const token = params.get('token');
  return (
    <>
      <PageHeading title="Vastaukset" back={token ? ['/customers', 'Asiakkaat'] : undefined} />
      <section className="shell content">
        <SubmissionTable key={token} token={token} />
      </section>
    </>
  );
}
