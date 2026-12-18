import { Link } from 'react-router-dom';
import BrandLogo from '@/components/BrandLogo';

const columns = [
  {
    title: 'Product',
    items: [
      { to: '/features', label: 'Features' },
      { to: '/pricing', label: 'Pricing' },
      { to: '/docs', label: 'Documentation' },
    ],
  },
  {
    title: 'Platform',
    items: [
      { to: '/register', label: 'Create account' },
      { to: '/login', label: 'Sign in' },
      { to: '/config-status', label: 'System status' },
    ],
  },
  {
    title: 'Company',
    items: [{ to: '/contact', label: 'Contact' }],
  },
];

export default function Footer() {
  return (
    <footer className="mt-10 border-t border-white/[0.07] bg-charcoal-950/60">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <BrandLogo />
          <p className="mt-5 max-w-xs text-sm leading-6 text-slate-500">
            Your files. Your servers. Your control. A focused cloud control plane for Python and Node.js applications.
          </p>
        </div>
        {columns.map((col) => (
          <div key={col.title}>
            <h4 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500">{col.title}</h4>
            <ul className="mt-4 space-y-3">
              {col.items.map((item) => (
                <li key={item.to + item.label}>
                  <Link to={item.to} className="text-sm text-slate-400 transition-colors hover:text-white">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/[0.05]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-xs text-slate-600 sm:flex-row sm:px-6">
          <p>© {new Date().getFullYear()} ZORVEX HOST. All rights reserved.</p>
          <p className="font-mono tracking-wider">YOUR FILES · YOUR SERVERS · YOUR CONTROL</p>
        </div>
      </div>
    </footer>
  );
}
