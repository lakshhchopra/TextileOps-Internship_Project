import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import {
  LayoutDashboard, BarChart3, Factory, ShoppingCart, Boxes, ShieldCheck, Wrench,
  AlertTriangle, Cpu, Zap, Wallet, Truck, Bell, Sparkles, FileText, Database,
  Upload, Settings as SettingsIcon, ShieldAlert, LogOut, Moon, Sun, Monitor, Menu, X,
} from 'lucide-react';
import { useAuthStore, hasAtLeastRole } from '@/store/authStore';
import { useThemeStore, applyTheme } from '@/store/themeStore';
import { cn } from '@/lib/utils';
import { LogoLockup } from './Logo';

interface NavItem { to: string; label: string; icon: typeof LayoutDashboard; end?: boolean }
interface NavSection { label: string; items: NavItem[] }

const NAV_SECTIONS: NavSection[] = [
  { label: 'Overview', items: [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  ] },
  { label: 'Operations', items: [
    { to: '/production', label: 'Production', icon: Factory },
    { to: '/quality', label: 'Quality', icon: ShieldCheck },
    { to: '/maintenance', label: 'Maintenance', icon: Wrench },
    { to: '/downtime', label: 'Downtime', icon: AlertTriangle },
    { to: '/machines', label: 'Machines', icon: Cpu },
    { to: '/energy', label: 'Energy', icon: Zap },
  ] },
  { label: 'Commercial', items: [
    { to: '/sales', label: 'Sales', icon: ShoppingCart },
    { to: '/inventory', label: 'Inventory', icon: Boxes },
    { to: '/costs', label: 'Costs', icon: Wallet },
    { to: '/supply-chain', label: 'Supply Chain', icon: Truck },
  ] },
  { label: 'Intelligence', items: [
    { to: '/alerts', label: 'Alerts', icon: Bell },
    { to: '/ai-insights', label: 'AI Insights', icon: Sparkles },
    { to: '/reports', label: 'Reports', icon: FileText },
    { to: '/data-quality', label: 'Data Quality', icon: Database },
    { to: '/data-import', label: 'Data Import', icon: Upload },
  ] },
];

const ADMIN_NAV: NavItem[] = [
  { to: '/admin', label: 'Admin Overview', icon: ShieldAlert, end: true },
  { to: '/admin/users', label: 'Users', icon: SettingsIcon },
  { to: '/admin/plants', label: 'Plants', icon: Factory },
  { to: '/admin/machines', label: 'Machines', icon: Cpu },
  { to: '/admin/data-sources', label: 'Data Sources', icon: Database },
  { to: '/admin/audit-logs', label: 'Audit Logs', icon: FileText },
];

function NavLinkItem({ item, onClick }: { item: NavItem; onClick: () => void }) {
  return (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={onClick}
      className={({ isActive }) => cn(
        'group relative flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium transition-all duration-150',
        isActive
          ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300'
          : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100',
      )}
    >
      {({ isActive }) => (
        <>
          <span className={cn(
            'absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-full bg-brand-600 transition-all duration-150',
            isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-30',
          )} />
          <item.icon className={cn('h-[17px] w-[17px] shrink-0 transition-transform', isActive && 'text-brand-600 dark:text-brand-400')} />
          {item.label}
        </>
      )}
    </NavLink>
  );
}

function initials(name?: string): string {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase();
}

export function Layout() {
  const { user, logout } = useAuthStore();
  const { theme, setTheme } = useThemeStore();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => { applyTheme(theme); }, [theme]);

  const isAdmin = hasAtLeastRole(user?.role, 'ADMIN');
  const closeMobile = () => setMobileOpen(false);

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-slate-950">
      {/* Sidebar */}
      <aside className={cn(
        'fixed inset-y-0 left-0 z-40 w-[260px] transform border-r border-slate-200/80 bg-white transition-transform duration-200 dark:border-slate-800/80 dark:bg-slate-900 lg:static lg:translate-x-0',
        mobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full',
      )}>
        <div className="flex h-16 items-center gap-2 border-b border-slate-200/80 px-5 dark:border-slate-800/80">
          <LogoLockup />
          <button className="ml-auto text-slate-400 lg:hidden" onClick={closeMobile}><X className="h-5 w-5" /></button>
        </div>
        <nav className="h-[calc(100%-4rem)] overflow-y-auto px-3 py-4">
          {NAV_SECTIONS.map((section) => (
            <div key={section.label} className="mb-4">
              <div className="mb-1 px-3 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400 dark:text-slate-600">{section.label}</div>
              <div className="space-y-0.5">
                {section.items.map((item) => <NavLinkItem key={item.to} item={item} onClick={closeMobile} />)}
              </div>
            </div>
          ))}

          {isAdmin && (
            <div className="mb-4">
              <div className="mb-1 px-3 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400 dark:text-slate-600">Admin</div>
              <div className="space-y-0.5">
                {ADMIN_NAV.map((item) => <NavLinkItem key={item.to} item={item} onClick={closeMobile} />)}
              </div>
            </div>
          )}

          <div className="mt-2 border-t border-slate-200/80 pt-2 dark:border-slate-800/80">
            <NavLinkItem item={{ to: '/settings', label: 'Settings', icon: SettingsIcon }} onClick={closeMobile} />
          </div>
        </nav>
      </aside>

      {mobileOpen && <div className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-[2px] lg:hidden" onClick={closeMobile} />}

      {/* Main */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-sm dark:border-slate-800/80 dark:bg-slate-900/90 sm:px-6">
          <button className="text-slate-500 lg:hidden" onClick={() => setMobileOpen(true)}><Menu className="h-5 w-5" /></button>
          <div className="hidden text-[13px] text-slate-400 dark:text-slate-500 lg:block">Synthetic Manufacturing Analytics Demonstration</div>
          <div className="flex items-center gap-2 sm:gap-4">
            <div className="flex rounded-lg border border-slate-200 bg-slate-50/50 p-0.5 dark:border-slate-800 dark:bg-slate-800/50">
              {([['light', Sun], ['dark', Moon], ['system', Monitor]] as const).map(([mode, Icon]) => (
                <button
                  key={mode}
                  onClick={() => setTheme(mode)}
                  className={cn('rounded-md p-1.5 transition-colors', theme === mode ? 'bg-white text-brand-600 shadow-sm dark:bg-slate-700 dark:text-brand-400' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300')}
                >
                  <Icon className="h-3.5 w-3.5" />
                </button>
              ))}
            </div>
            <div className="hidden items-center gap-2.5 sm:flex">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-brand-400 to-brand-700 text-[11px] font-bold text-white shadow-sm">
                {initials(user?.fullName)}
              </div>
              <div className="text-right">
                <div className="text-xs font-semibold leading-tight text-slate-700 dark:text-slate-200">{user?.fullName}</div>
                <div className="text-[10px] font-medium uppercase tracking-wide text-slate-400">{user?.role?.replace('_', ' ')}</div>
              </div>
            </div>
            <button onClick={() => { logout(); navigate('/login'); }} className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-900/20 dark:hover:text-rose-400" title="Log out">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-[1600px]">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
