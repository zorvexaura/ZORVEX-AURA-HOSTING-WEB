import {
  Activity,
  Ban,
  BarChart3,
  Database,
  FileText,
  FolderTree,
  HardDrive,
  LayoutDashboard,
  LogOut,
  Package,
  Server,
  Settings,
  Shield,
  Terminal,
  Upload,
  Users,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { clsx } from 'clsx';
import type { LucideIcon } from 'lucide-react';
import { db } from '@/lib/db';
import type { Profile } from '@/lib/types';
import BrandLogo from '@/components/BrandLogo';

interface SidebarProps {
  profile: Profile | null;
  isAdmin: boolean;
  mobileOpen: boolean;
  onClose: () => void;
}

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

const userNav: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/projects', label: 'My Projects', icon: FolderTree },
  { to: '/upload', label: 'Upload Project', icon: Upload },
  { to: '/deployments', label: 'Deployments', icon: Server },
  { to: '/console', label: 'Live Console', icon: Terminal },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/settings', label: 'Account Settings', icon: Settings },
];

const adminNav: NavItem[] = [
  { to: '/admin', label: 'Admin Overview', icon: Shield },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/projects', label: 'Projects', icon: Database },
  { to: '/admin/storage', label: 'Storage', icon: HardDrive },
  { to: '/admin/bans', label: 'Ban Management', icon: Ban },
  { to: '/admin/analytics', label: 'Website Analytics', icon: Activity },
  { to: '/admin/logs', label: 'Activity Logs', icon: FileText },
  { to: '/admin/settings', label: 'Platform Settings', icon: Package },
];

export default function Sidebar({ profile, isAdmin, mobileOpen, onClose }: SidebarProps) {
  const handleSignOut = async () => {
    await db.auth.signOut();
    window.location.href = '/';
  };

  const renderNav = (items: NavItem[], sectionLabel: string) => (
    <div>
      <p className="px-3 pb-2 pt-5 text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-600">
        {sectionLabel}
      </p>
      <nav className="space-y-1">
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onClose}
            className={({ isActive }) =>
              clsx(
                'group flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm transition-all',
                isActive
                  ? 'border-accent-500/20 bg-accent-500/10 text-accent-300 shadow-glow-sm'
                  : 'border-transparent text-slate-400 hover:border-white/[0.06] hover:bg-white/[0.04] hover:text-slate-100'
              )
            }
          >
            <Icon className="h-4 w-4 shrink-0 transition-transform group-hover:scale-110" />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  );

  return (
    <>
      {mobileOpen && <div className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden" onClick={onClose} />}
      <aside
        className={clsx(
          'fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-white/[0.08] bg-charcoal-950/95 backdrop-blur-2xl transition-transform duration-300 lg:translate-x-0',
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex h-[4.5rem] items-center justify-between border-b border-white/[0.08] px-5">
          <BrandLogo compact />
          <span className="rounded-full border border-success/20 bg-success/10 px-2 py-1 text-[9px] font-semibold uppercase tracking-widest text-success">
            Live
          </span>
        </div>

        <div className="flex-1 overflow-y-auto px-3 pb-4">
          {renderNav(userNav, 'Workspace')}
          {isAdmin && renderNav(adminNav, 'Control center')}
        </div>

        <div className="border-t border-white/[0.08] p-4">
          <div className="flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.03] p-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-accent-400/30 bg-accent-500/10 text-sm font-semibold text-accent-300">
              {(profile?.full_name?.[0] || profile?.email?.[0] || '?').toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-white">{profile?.full_name || 'Account'}</p>
              <p className="truncate text-xs text-slate-500">{profile?.email}</p>
            </div>
            <button
              onClick={handleSignOut}
              title="Sign out"
              className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-error/10 hover:text-error"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
