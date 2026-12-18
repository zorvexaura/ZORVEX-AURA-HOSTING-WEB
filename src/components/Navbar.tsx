import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { clsx } from 'clsx';
import BrandLogo from '@/components/BrandLogo';

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/features', label: 'Features' },
  { to: '/pricing', label: 'Free plan' },
  { to: '/docs', label: 'Docs' },
  { to: '/contact', label: 'Contact' },
];

export default function Navbar({ authenticated }: { authenticated: boolean }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
    window.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    <header className="fixed inset-x-0 top-0 z-40 px-3 pt-3 sm:px-5">
      <div
        className={clsx(
          'mx-auto max-w-6xl rounded-2xl border backdrop-blur-2xl transition-all duration-300',
          scrolled
            ? 'border-white/10 bg-charcoal-950/80 shadow-card'
            : 'border-transparent bg-charcoal-950/30'
        )}
      >
        <div className="flex h-16 items-center justify-between px-4 sm:px-5">
          <Link to="/" aria-label="ZORVEX HOST home">
            <BrandLogo />
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {links.map(({ to, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  clsx(
                    'rounded-lg px-3.5 py-2 text-[13px] font-medium transition-colors',
                    isActive ? 'bg-white/[0.07] text-white' : 'text-slate-400 hover:bg-white/[0.04] hover:text-white'
                  )
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            {authenticated ? (
              <Link to="/dashboard" className="btn-primary !px-4 !py-2">
                Open console <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="rounded-lg px-3.5 py-2 text-[13px] font-medium text-slate-300 transition-colors hover:text-white">
                  Sign in
                </Link>
                <Link to="/register" className="btn-primary !px-4 !py-2">
                  Get started <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </>
            )}
          </div>

          <button
            className="rounded-xl border border-white/10 p-2.5 text-slate-300 hover:bg-white/[0.06] md:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle menu"
            aria-expanded={open}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="mx-auto mt-2 max-w-6xl rounded-2xl border border-white/10 bg-charcoal-950/95 p-3 shadow-card backdrop-blur-xl md:hidden">
          {links.map(({ to, label }) => (
            <Link
              key={to}
              to={to}
              className="block rounded-xl px-3 py-3 text-sm text-slate-300 hover:bg-white/[0.05] hover:text-white"
            >
              {label}
            </Link>
          ))}
          <div className="mt-2 flex gap-2 border-t border-white/10 pt-3">
            {authenticated ? (
              <Link to="/dashboard" className="btn-primary flex-1">
                Open console
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-secondary flex-1">
                  Sign in
                </Link>
                <Link to="/register" className="btn-primary flex-1">
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
