import { useState, type ReactNode } from 'react';
import { ArrowLeft, Eye, EyeOff, Search } from 'lucide-react';
import { Link } from 'react-router-dom';

export function PageHeading({ title, back, children, actions }: {
  title: string; back?: [string, string]; children?: ReactNode; actions?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div className="shell split">
        <div>
          {back && <Link className="text-link back" to={back[0]}><ArrowLeft size={16} />{back[1]}</Link>}
          <h1>{title}</h1>
          {children}
        </div>
        {actions && <div className="actions">{actions}</div>}
      </div>
    </div>
  );
}

export function DataState({ error, retry, empty }: { error?: string; retry: () => void; empty?: string }) {
  return (
    <div className="data-state" role={error ? 'alert' : 'status'}>
      {error || empty || 'Ladataan tietoja…'}
      {error && <button className="text-link" onClick={retry}>Yritä uudelleen</button>}
    </div>
  );
}

export function SearchBox({ value, onChange, label }: {
  value: string; onChange: (query: string) => void; label: string;
}) {
  return (
    <label className="search-box">
      <Search size={18} />
      <input type="search" aria-label={label} placeholder={label} value={value} onChange={e => onChange(e.target.value)} />
    </label>
  );
}

export function PasswordField({ create = false }: { create?: boolean }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="field">
      <label htmlFor="password">Salasana</label>
      <div className="password-box">
        <input id="password" name="password" type={visible ? 'text' : 'password'}
          autoComplete={create ? 'new-password' : 'current-password'} minLength={create ? 6 : undefined} required />
        <button type="button" className="icon-button" aria-label={visible ? 'Piilota salasana' : 'Näytä salasana'}
          onClick={() => setVisible(!visible)}>
          {visible ? <EyeOff size={19} /> : <Eye size={19} />}
        </button>
      </div>
      {create && <small>Vähintään 6 merkkiä</small>}
    </div>
  );
}

export function SubmissionStatus({ status }: { status: string }) {
  return status === 'submitted'
    ? <span className="pill">Lähetetty</span>
    : <span className="pill draft">Luonnos</span>;
}
