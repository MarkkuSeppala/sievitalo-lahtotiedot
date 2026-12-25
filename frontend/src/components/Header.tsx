import { LogOut } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const roles = { admin: 'Ylläpitäjä', edustaja: 'Edustaja', suunnittelija: 'Suunnittelija' };

export default function Header() {
  const { user, logout } = useAuth();
  if (!user) return null;
  return (
    <header className="staff-header">
      <div className="shell">
        <Link to="/dashboard"><img className="brand" src="/sievitalo-tunnus.png" alt="Sievitalo" /></Link>
        <nav aria-label="Päävalikko">
          <NavLink to="/dashboard">Työpöytä</NavLink>
          {user.role !== 'suunnittelija' && <NavLink to="/customers">Asiakkaat</NavLink>}
          <NavLink to="/submissions">Vastaukset</NavLink>
          {user.role === 'admin' && <NavLink to="/representatives/new">Luo käyttäjä</NavLink>}
        </nav>
        <div className="identity">
          <strong>{roles[user.role]}</strong>
          <span title={user.email}>{user.email}</span>
        </div>
        <button className="icon-button" onClick={logout} aria-label="Kirjaudu ulos" title="Kirjaudu ulos">
          <LogOut size={19} />
        </button>
      </div>
    </header>
  );
}
