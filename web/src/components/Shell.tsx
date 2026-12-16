import { Link, NavLink, Outlet } from 'react-router-dom';
import { useSession } from '../lib/session';
import Intro from './Intro';
import BackGuard from './BackGuard';

/** Marco común: cabecera con el escudo y enlaces. Las pantallas del sorteo en directo van a pantalla completa. */
export default function Shell() {
  const { session } = useSession();
  const item = ({ isActive }: { isActive: boolean }) => `rounded-xl px-3 py-2 text-sm font-semibold ${isActive ? 'bg-granate' : 'bg-white/5'}`;
  return (
    <>
      <Intro />
      <BackGuard />
      <header className="sticky top-0 z-40 bg-noche/95 backdrop-blur border-b border-borde">
        <div className="mx-auto max-w-3xl flex items-center gap-2 px-3 py-2">
          <Link to="/" className="flex items-center gap-2 mr-auto min-w-0">
            <img src="/escudo.png" alt="" className="h-9 w-auto" />
            <span className="font-display text-xl truncate"><span className="text-dorado">PBL</span> Sorteos</span>
          </Link>
          <NavLink to="/reglas" className={item}>📜 Normas</NavLink>
          <NavLink to={session ? '/panel' : '/entrar'} className={item}>{session ? '⚙️ Panel' : '🔑'}</NavLink>
        </div>
      </header>
      <Outlet />
    </>
  );
}
