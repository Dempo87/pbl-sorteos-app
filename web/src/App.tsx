import { Navigate, Route, RouterProvider, createBrowserRouter, createRoutesFromElements, useLocation, useRouteError, BrowserRouter, Routes } from 'react-router-dom';
import type { ReactNode } from 'react';
import { DialogHost } from './lib/dialog';
import { AalGate } from './components/TwoFactor';
import { isConfigured } from './lib/supabase';
import { SessionProvider, useSession } from './lib/session';
import { Card, Spinner } from './components/ui';
import Layout from './components/Shell';
import Home from './pages/Home';
import Login from './pages/Login';
import Panel from './pages/Panel';
import RaffleAdmin from './pages/RaffleAdmin';
import PublicScreen from './pages/PublicScreen';
import Verify from './pages/Verify';
import ActaPage from './pages/ActaPage';
import BuyTickets from './pages/BuyTickets';
import TicketPage from './pages/TicketPage';
import InstallPage from './pages/Install';
import RulesPage from './components/GameRules';
import { PrivacyPage, TermsPage } from './pages/Legal';

function RequireAuth({ children }: { children: ReactNode }) {
  const { session, loading } = useSession();
  const loc = useLocation();
  if (loading) return <Spinner />;
  return session ? <>{children}</> : <Navigate to={`/entrar?volver=${encodeURIComponent(loc.pathname + loc.search)}`} replace />;
}

function NotConfigured() {
  return (
    <main className="min-h-dvh flex items-center justify-center p-4">
      <Card className="max-w-md space-y-2">
        <h1 className="font-display text-3xl">Falta conectar el servidor</h1>
        <p className="text-sm text-white/70">Define <code>VITE_SUPABASE_URL</code> y <code>VITE_SUPABASE_ANON_KEY</code> (ver <code>web/.env.example</code>).</p>
      </Card>
    </main>
  );
}

function RouteError() {
  const err = useRouteError();
  const msg = err instanceof Error ? err.message : String((err as { statusText?: string })?.statusText ?? err ?? '');
  return (
    <main className="min-h-[100dvh] grid place-items-center p-6 text-center">
      <div className="space-y-3 max-w-sm">
        <p className="text-5xl">😵</p>
        <h1 className="font-display text-2xl">Algo ha fallado en esta pantalla</h1>
        <p className="text-sm text-white/60">Vuelve atrás o recarga.</p>
        <p className="text-[11px] text-white/35 break-words">{msg.slice(0, 160)}</p>
        <div className="flex gap-2 justify-center">
          <button onClick={() => history.back()} className="rounded-xl px-4 py-2 bg-white/10">← Atrás</button>
          <button onClick={() => location.reload()} className="rounded-xl px-4 py-2 bg-granate font-semibold">Recargar</button>
        </div>
      </div>
    </main>);
}

const router = isConfigured ? createBrowserRouter(createRoutesFromElements(
  <Route element={<Layout />} errorElement={<RouteError />}>
    <Route path="/" element={<Home />} />
    <Route path="/entrar" element={<Login />} />
    <Route path="/instalar" element={<InstallPage />} />
    <Route path="/reglas" element={<RulesPage />} />
    <Route path="/privacidad" element={<PrivacyPage />} />
    <Route path="/condiciones" element={<TermsPage />} />
    <Route path="/s/:id" element={<PublicScreen />} />
    <Route path="/s/:id/verificar" element={<Verify />} />
    <Route path="/s/:id/acta" element={<ActaPage />} />
    <Route path="/s/:id/comprar" element={<BuyTickets />} />
    <Route path="/s/:id/papeleta" element={<TicketPage />} />
    <Route path="/s/:id/papeleta/:code" element={<TicketPage />} />
    <Route path="/panel" element={<RequireAuth><Panel /></RequireAuth>} />
    <Route path="/panel/sorteo/:id" element={<RequireAuth><RaffleAdmin /></RequireAuth>} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Route>,
)) : null;

export default function App() {
  if (!isConfigured) return <BrowserRouter><Routes><Route path="*" element={<NotConfigured />} /></Routes></BrowserRouter>;
  return (
    <SessionProvider>
      <RouterProvider router={router!} />
      <DialogHost />
      <AalGate />
    </SessionProvider>
  );
}
