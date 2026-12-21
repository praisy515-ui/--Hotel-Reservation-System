import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  BedDouble,
  CalendarCheck,
  KeyRound,
  ReceiptText,
  BarChart3,
  Menu,
  X,
  Hotel,
} from 'lucide-react';
import { api } from '../api/client';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/hotels', label: 'Hotels', icon: Building2 },
  { to: '/rooms', label: 'Rooms', icon: BedDouble },
  { to: '/reservations', label: 'Reservations', icon: CalendarCheck },
  { to: '/stays', label: 'Check-In / Check-Out', icon: KeyRound },
  { to: '/bills', label: 'Bills', icon: ReceiptText },
  { to: '/reports', label: 'Occupancy Reports', icon: BarChart3 },
];

const ROUTE_TITLES = {
  '/': 'Dashboard',
  '/hotels': 'Hotels Management',
  '/rooms': 'Rooms Inventory',
  '/reservations': 'Reservations',
  '/stays': 'Check-In / Check-Out',
  '/bills': 'Bills & Invoices',
  '/reports': 'Occupancy Reports',
};

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [apiStatus, setApiStatus] = useState('checking');
  const location = useLocation();

  useEffect(() => {
    let active = true;
    api
      .getHotels()
      .then(() => {
        if (active) setApiStatus('online');
      })
      .catch(() => {
        if (active) setApiStatus('offline');
      });
    return () => {
      active = false;
    };
  }, []);

  const currentTitle = ROUTE_TITLES[location.pathname] || 'Hotel Management';
  const formattedDate = new Date().toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <div className="app-shell">
      <div
        className={`sidebar-overlay ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
        aria-hidden="true"
      />

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-identity">
            <div className="brand-icon">
              <Hotel size={22} />
            </div>
            <div>
              <div className="brand-title">GrandStay</div>
              <div className="brand-subtitle">Hotel Management</div>
            </div>
          </div>
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Primary Navigation">
          <div className="sidebar-section-label">Operations</div>
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={() => setSidebarOpen(false)}
            >
              <Icon size={19} className="nav-icon" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="api-status-pill">
            <span
              className={`status-dot ${
                apiStatus === 'online' ? 'online' : apiStatus === 'offline' ? 'offline' : ''
              }`}
            />
            <span>
              {apiStatus === 'online'
                ? 'Backend API Connected'
                : apiStatus === 'offline'
                  ? 'Backend API Offline'
                  : 'Checking API...'}
            </span>
          </div>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="menu-toggle-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={20} />
            </button>
            <h1 className="topbar-title">{currentTitle}</h1>
          </div>
          <div className="topbar-right">
            <span className="topbar-date">{formattedDate}</span>
          </div>
        </header>

        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
