import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  PlusCircle,
  History,
  CalendarCheck,
  CalendarRange,
  CalendarClock,
  LogOut,
  X,
} from 'lucide-react';
import BrandLogo from '../common/BrandLogo';

const PRIMARY_NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/readings/new', label: 'Add Reading', icon: PlusCircle },
  { to: '/readings', label: 'Reading History', icon: History, end: true },
];

const REPORT_NAV = [
  { to: '/reports/daily', label: 'Daily Report', icon: CalendarCheck },
  { to: '/reports/month-to-date', label: 'Month-to-Date', icon: CalendarRange },
  { to: '/reports/previous-month', label: 'Previous Month', icon: CalendarClock },
];

const navItemClass = ({ isActive }) =>
  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13px] font-medium transition-all duration-150 ${
    isActive
      ? 'bg-[#17594a] text-white shadow-sm'
      : 'text-[#5a6270] hover:bg-[#f4f7f5] hover:text-[#141619]'
  }`;

const SidebarContent = ({ user, onLogout, onNavigate }) => (
  <div className="flex h-full flex-col bg-white">
    <div className="flex items-center justify-between border-b border-[#141619]/8 px-5 py-5">
      <BrandLogo />
      {onNavigate && (
        <button
          type="button"
          onClick={onNavigate}
          className="rounded-lg p-1.5 text-[#5a6270] hover:bg-[#f4f7f5] lg:hidden"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      )}
    </div>

    <nav className="flex-1 space-y-6 overflow-y-auto px-3.5 py-5" aria-label="Main navigation">
      <div>
        <p className="mb-2 px-3 font-mono text-[10px] font-medium uppercase tracking-widest text-[#5a6270]">
          Tracking
        </p>
        <div className="space-y-1">
          {PRIMARY_NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onNavigate}
              className={navItemClass}
            >
              <item.icon className="h-4 w-4 shrink-0" strokeWidth={2} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2 px-3 font-mono text-[10px] font-medium uppercase tracking-widest text-[#5a6270]">
          Reports
        </p>
        <div className="space-y-1">
          {REPORT_NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onNavigate}
              className={navItemClass}
            >
              <item.icon className="h-4 w-4 shrink-0" strokeWidth={2} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </div>
      </div>
    </nav>

    <div className="border-t border-[#141619]/8 p-4">
      <div className="mb-3 flex items-center gap-3 rounded-2xl border border-[#141619]/8 bg-[#f4f7f5] px-3 py-2.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#17594a]/12 font-display text-sm font-bold text-[#17594a]">
          {(user?.name || 'U').charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-[#141619]">{user?.name}</p>
          <p className="truncate font-mono text-[10px] text-[#5a6270]">{user?.email}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={onLogout}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#141619]/12 bg-white px-3.5 py-2 text-xs font-semibold text-[#141619] transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
      >
        <LogOut className="h-3.5 w-3.5" />
        <span>Log out</span>
      </button>
    </div>
  </div>
);

const Sidebar = ({ user, onLogout, isMobileOpen, onCloseMobile }) => (
  <>
    <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-[#141619]/10">
      <SidebarContent user={user} onLogout={onLogout} />
    </aside>

    {isMobileOpen && (
      <div className="fixed inset-0 z-50 lg:hidden">
        <div
          className="fixed inset-0 bg-[#141619]/35 backdrop-blur-[2px]"
          onClick={onCloseMobile}
        />
        <aside className="fixed inset-y-0 left-0 z-10 w-72 max-w-[82vw] border-r border-[#141619]/12 shadow-2xl">
          <SidebarContent user={user} onLogout={onLogout} onNavigate={onCloseMobile} />
        </aside>
      </div>
    )}
  </>
);

export default Sidebar;
