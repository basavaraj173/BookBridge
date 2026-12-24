import { useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  BookMarked,
  BookOpen,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  Menu,
  Repeat,
  Search,
  Shield,
  X,
} from 'lucide-react';
import { DbStatusBanner } from '../components/DbStatusBanner.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useNotifications } from '../context/NotificationContext.tsx';

interface WorkspaceLayoutProps {
  title: string;
  backTo?: { label: string; to: string };
  headerRight?: ReactNode;
  children: ReactNode;
}

function getInitials(name?: string) {
  if (!name) return 'BB';
  const parts = name.trim().split(/\s+/);
  return parts.length >= 2
    ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
    : name.slice(0, 2).toUpperCase();
}

export function WorkspaceLayout({
  title,
  backTo,
  headerRight,
  children,
}: WorkspaceLayoutProps) {
  const { user, logout } = useAuth();
  const { unreadCount } = useNotifications();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const isStaffOrAdmin = user?.role === 'staff' || user?.role === 'admin';

  const handleLogout = async () => {
    await logout();
    setDrawerOpen(false);
    navigate('/');
  };

  const navItems = [
    ...(user
      ? [{ to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard }]
      : []),
    { to: '/catalogue', label: 'Explore Books', icon: Search },
    ...(user
      ? [
          { to: '/borrowings', label: 'My Books', icon: BookMarked },
          { to: '/donate', label: 'Donate Books', icon: HeartHandshake },
        ]
      : [{ to: '/donate', label: 'Donate Books', icon: HeartHandshake }]),
    { to: '/exchange', label: 'Book Exchange', icon: Repeat },
    ...(user
      ? [{ to: '/notifications', label: 'Notifications', icon: Bell, badge: unreadCount }]
      : []),
  ];

  const sideLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center justify-between gap-gutter-sm px-gutter-md py-gutter-sm rounded-DEFAULT font-label text-label-lg transition-colors duration-state-change ${
      isActive
        ? 'bg-light-primary-container text-light-on-primary'
        : 'text-light-on-primary-container hover:bg-light-primary-container hover:text-light-on-primary'
    }`;

  return (
    <div className="min-h-screen flex bg-light-surface text-light-on-surface font-body">
      {/* Desktop Stitch Member Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-light-primary text-light-on-primary min-h-screen border-r border-light-primary-container sticky top-0 h-screen">
        <Link
          to="/"
          className="h-16 px-gutter-lg flex items-center gap-gutter-sm border-b border-light-primary-container shrink-0"
        >
          <span className="w-8 h-8 rounded-DEFAULT bg-light-secondary text-light-on-secondary flex items-center justify-center">
            <BookOpen className="w-4 h-4" aria-hidden="true" />
          </span>
          <span className="font-headline text-headline-sm text-light-on-primary">BookBridge</span>
        </Link>

        <nav aria-label="Member navigation" className="flex-1 p-gutter-md flex flex-col gap-gutter-xs overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink key={item.to} to={item.to} className={sideLinkClass}>
                <span className="flex items-center gap-gutter-sm">
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-light-secondary text-light-on-secondary font-label text-label-sm tabular-nums">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-gutter-md border-t border-light-primary-container flex flex-col gap-gutter-xs shrink-0">
          {isStaffOrAdmin && (
            <Link
              to="/admin"
              className="flex items-center justify-between px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-primary-container text-light-on-primary-container hover:text-light-on-primary font-label text-label-md transition-colors"
            >
              <span>Switch to Admin</span>
              <Shield className="w-4 h-4" aria-hidden="true" />
            </Link>
          )}
          {user ? (
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="flex items-center justify-between px-gutter-md py-gutter-sm rounded-DEFAULT text-light-on-primary-container hover:bg-light-primary-container hover:text-light-on-primary font-label text-label-md transition-colors cursor-pointer"
            >
              <span>Sign Out</span>
              <LogOut className="w-4 h-4" aria-hidden="true" />
            </button>
          ) : (
            <Link
              to="/login"
              className="flex items-center justify-center px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-secondary text-light-on-secondary font-label text-label-md hover:opacity-95 transition-opacity"
            >
              Sign In / Register
            </Link>
          )}
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky Top Header */}
        <header className="sticky top-0 z-20 h-16 bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-md sm:px-gutter-lg flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 rounded-DEFAULT border border-light-outline-variant text-light-primary hover:bg-light-surface-container-low cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            {backTo ? (
              <Link
                to={backTo.to}
                className="inline-flex items-center gap-gutter-xs font-label text-label-md text-light-primary hover:underline truncate"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{backTo.label}</span>
              </Link>
            ) : (
              <h1 className="font-title text-title-md text-light-primary truncate">{title}</h1>
            )}
          </div>

          <div className="flex items-center gap-gutter-sm sm:gap-gutter-md shrink-0">
            {headerRight}
            {user ? (
              <>
                <Link
                  to="/notifications"
                  aria-label="Notifications"
                  className="relative p-2 rounded-DEFAULT border border-light-outline-variant text-light-on-surface-variant hover:text-light-primary hover:bg-light-surface-container-low transition-colors"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span
                      className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-light-secondary"
                      aria-hidden="true"
                    />
                  )}
                </Link>
                <div className="flex items-center gap-gutter-sm">
                  <div className="w-9 h-9 rounded-full bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center font-label text-label-md">
                    {getInitials(user.name)}
                  </div>
                  <div className="hidden sm:block">
                    <p className="font-label text-label-md text-light-on-surface leading-tight">
                      {user.name}
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant capitalize">
                      {user.role === 'community' ? 'Community' : user.role}
                      {user.institution ? ` · ${user.institution}` : ''}
                    </p>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-gutter-sm">
                <Link
                  to="/login"
                  className="px-gutter-md py-gutter-xs min-h-[36px] inline-flex items-center rounded-DEFAULT border border-light-outline-variant font-label text-label-md text-light-primary hover:bg-light-surface-container-low"
                >
                  Login
                </Link>
                <Link
                  to="/signup"
                  className="px-gutter-md py-gutter-xs min-h-[36px] inline-flex items-center rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </header>

        <DbStatusBanner />

        <main className="flex-1 p-gutter-md sm:p-gutter-lg max-w-7xl w-full mx-auto flex flex-col gap-gutter-xl">
          {children}
        </main>
      </div>

      {/* Mobile Sidebar Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-light-primary/40"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="relative w-64 bg-light-primary text-light-on-primary min-h-screen p-gutter-md flex flex-col gap-gutter-md z-10">
            <div className="flex items-center justify-between pb-gutter-sm border-b border-light-primary-container">
              <Link
                to="/"
                onClick={() => setDrawerOpen(false)}
                className="flex items-center gap-gutter-sm"
              >
                <span className="w-8 h-8 rounded-DEFAULT bg-light-secondary text-light-on-secondary flex items-center justify-center">
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                </span>
                <span className="font-headline text-headline-sm">BookBridge</span>
              </Link>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
                className="p-1 text-light-on-primary cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 flex flex-col gap-gutter-xs">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setDrawerOpen(false)}
                    className={sideLinkClass}
                  >
                    <span className="flex items-center gap-gutter-sm">
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-light-secondary text-light-on-secondary font-label text-label-sm tabular-nums">
                        {item.badge}
                      </span>
                    )}
                  </NavLink>
                );
              })}
              {isStaffOrAdmin && (
                <NavLink
                  to="/admin"
                  onClick={() => setDrawerOpen(false)}
                  className={sideLinkClass}
                >
                  <span className="flex items-center gap-gutter-sm">
                    <Shield className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Admin Portal</span>
                  </span>
                </NavLink>
              )}
            </nav>

            <div className="pt-gutter-sm border-t border-light-primary-container">
              {user ? (
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="w-full flex items-center justify-between px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-primary-container text-light-on-primary font-label text-label-md cursor-pointer"
                >
                  <span>Sign Out</span>
                  <LogOut className="w-4 h-4" />
                </button>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setDrawerOpen(false)}
                  className="block text-center px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-secondary text-light-on-secondary font-label text-label-md"
                >
                  Sign In / Register
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
