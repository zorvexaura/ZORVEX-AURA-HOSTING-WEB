import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import Sidebar from '@/components/Sidebar';
import ToastNotification from '@/components/ToastNotification';
import { useAuth } from '@/context/AuthContext';
import { Spinner } from '@/components/Feedback';
import BrandLogo from '@/components/BrandLogo';

export default function DashboardLayout() {
  const { session, profile, isAdmin, banned, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!loading && !session) navigate('/login', { replace: true });
  }, [loading, session, navigate]);

  useEffect(() => {
    if (!loading && session && banned) navigate('/banned', { replace: true });
  }, [loading, session, banned, navigate]);

  useEffect(() => {
    if (!loading && session && location.pathname.startsWith('/admin') && !isAdmin) {
      navigate('/dashboard', { replace: true });
    }
  }, [loading, session, isAdmin, location.pathname, navigate]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner label="Loading your workspace..." />
      </div>
    );
  }

  if (!session) return null;

  return (
    <div className="min-h-screen">
      <Sidebar profile={profile} isAdmin={isAdmin} mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      <main className="lg:pl-72">
        <div className="sticky top-0 z-30 flex h-[4.5rem] items-center justify-between border-b border-white/[0.08] bg-charcoal-950/80 px-4 backdrop-blur-xl lg:hidden">
          <button
            className="rounded-xl border border-white/10 p-2 text-slate-300 hover:bg-white/[0.05]"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle workspace navigation"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <BrandLogo compact />
          <span className="h-9 w-9" />
        </div>
        <div className="mx-auto max-w-7xl p-4 sm:p-8">{<Outlet />}</div>
      </main>
      <ToastNotification />
      {banned && (
        <div className="fixed bottom-4 left-4 z-[95] flex items-center gap-2 rounded-xl border border-error/40 bg-error/10 px-4 py-3 text-sm text-error">
          <AlertTriangle className="h-4 w-4" />
          This account is banned. All operations are blocked.
        </div>
      )}
    </div>
  );
}
