import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Bell, BookOpen, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useNotifications } from '../context/NotificationContext.tsx';

export function Navbar() {
  const { user, logout } = useAuth();
  const { unreadCount } = useNotifications();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isStaffOrAdmin = user?.role === 'staff' || user?.role === 'admin';

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `font-label text-label-lg whitespace-nowrap shrink-0 transition-colors duration-state-change py-1 ${
      isActive
        ? 'text-light-primary border-b-2 border-light-secondary'
        : 'text-light-on-surface-variant hover:text-light-primary'
    }`;

  return (
    <header className="sticky top-0 z-30 bg-light-surface-container-lowest border-b border-light-outline-variant">
      <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg h-16 flex items-center justify-between gap-gutter-md">
        {/* Brand */}
        <Link
          to="/"
          className="flex items-center gap-gutter-sm text-light-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-secondary rounded-DEFAULT shrink-0"
        >
          <span className="w-9 h-9 rounded-DEFAULT bg-light-primary text-light-on-primary flex items-center justify-center">
            <BookOpen className="w-5 h-5" aria-hidden="true" />
          </span>
          <span className="font-headline text-headline-sm text-light-primary">BookBridge</span>
        </Link>

        {/* Primary Nav */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-gutter-lg">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/catalogue" className={navLinkClass}>
            Explore Books
          </NavLink>
          <NavLink to="/donate" className={navLinkClass}>
            Donate Books
          </NavLink>
          <NavLink to="/exchange" className={navLinkClass}>
            Exchange
          </NavLink>
          {!user && (
            <a
              href="/#about"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change whitespace-nowrap shrink-0 py-1"
            >
              About
            </a>
          )}
          {user && (
            <NavLink to="/dashboard" className={navLinkClass}>
              Dashboard
            </NavLink>
          )}
          {isStaffOrAdmin && (
            <NavLink to="/admin" className={navLinkClass}>
              Admin Portal
            </NavLink>
          )}
        </nav>

        {/* Right Action Zone */}
        <div className="flex items-center gap-gutter-sm shrink-0">
          {user ? (
            <div className="hidden sm:flex items-center gap-gutter-sm">
              <Link
                to="/notifications"
                aria-label="Notifications"
                className="relative inline-flex items-center justify-center w-10 h-10 rounded-DEFAULT border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-primary transition-colors"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-light-secondary text-light-on-secondary font-label text-[10px] flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </Link>
              <Link
                to={isStaffOrAdmin ? '/admin' : '/dashboard'}
                className="inline-flex items-center justify-center px-gutter-md py-gutter-sm min-h-[40px] rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change whitespace-nowrap"
              >
                {isStaffOrAdmin ? 'Staff Portal' : 'My Dashboard'}
              </Link>
              <button
                type="button"
                onClick={() => void handleLogout()}
                title="Sign Out"
                aria-label="Sign Out"
                className="inline-flex items-center justify-center w-10 h-10 rounded-DEFAULT border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-primary transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <>
              <Link
                to="/login"
                className="hidden sm:inline-flex items-center justify-center px-gutter-md py-gutter-sm min-h-[40px] rounded-DEFAULT bg-light-surface-container-lowest text-light-primary border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container-low transition-colors duration-state-change whitespace-nowrap"
              >
                Login
              </Link>
              <Link
                to="/signup"
                className="inline-flex items-center justify-center px-gutter-md py-gutter-sm min-h-[40px] rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change whitespace-nowrap"
              >
                Sign Up
              </Link>
            </>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-DEFAULT border border-light-outline-variant text-light-primary hover:bg-light-surface-container-low cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-md">
          <nav className="flex flex-col gap-gutter-sm" aria-label="Mobile navigation">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="px-gutter-sm py-gutter-sm rounded-DEFAULT text-light-on-surface hover:bg-light-surface-container-low font-label text-label-lg"
            >
              Home
            </Link>
            <Link
              to="/catalogue"
              onClick={() => setMobileOpen(false)}
              className="px-gutter-sm py-gutter-sm rounded-DEFAULT text-light-on-surface hover:bg-light-surface-container-low font-label text-label-lg"
            >
              Explore Books
            </Link>
            <Link
              to="/donate"
              onClick={() => setMobileOpen(false)}
              className="px-gutter-sm py-gutter-sm rounded-DEFAULT text-light-on-surface hover:bg-light-surface-container-low font-label text-label-lg"
            >
              Donate Books
            </Link>
            <Link
              to="/exchange"
              onClick={() => setMobileOpen(false)}
              className="px-gutter-sm py-gutter-sm rounded-DEFAULT text-light-on-surface hover:bg-light-surface-container-low font-label text-label-lg"
            >
              Book Exchange
            </Link>
            {user && (
              <>
                <Link
                  to="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="px-gutter-sm py-gutter-sm rounded-DEFAULT text-light-on-surface hover:bg-light-surface-container-low font-label text-label-lg"
                >
                  Dashboard
                </Link>
                <Link
                  to="/borrowings"
                  onClick={() => setMobileOpen(false)}
                  className="px-gutter-sm py-gutter-sm rounded-DEFAULT text-light-on-surface hover:bg-light-surface-container-low font-label text-label-lg"
                >
                  My Books
                </Link>
                <Link
                  to="/notifications"
                  onClick={() => setMobileOpen(false)}
                  className="px-gutter-sm py-gutter-sm rounded-DEFAULT text-light-on-surface hover:bg-light-surface-container-low font-label text-label-lg"
                >
                  Notifications {unreadCount > 0 ? `(${unreadCount})` : ''}
                </Link>
              </>
            )}
            {isStaffOrAdmin && (
              <Link
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className="px-gutter-sm py-gutter-sm rounded-DEFAULT bg-light-secondary-container text-light-on-secondary-container font-label text-label-lg"
              >
                Admin Portal
              </Link>
            )}
            <div className="pt-gutter-sm border-t border-light-outline-variant flex flex-col gap-gutter-sm">
              {user ? (
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="w-full px-gutter-md py-gutter-sm rounded-DEFAULT border border-light-outline-variant font-label text-label-lg text-light-primary hover:bg-light-surface-container-low cursor-pointer"
                >
                  Sign Out ({user.name})
                </button>
              ) : (
                <div className="grid grid-cols-2 gap-gutter-sm">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="text-center px-gutter-md py-gutter-sm rounded-DEFAULT border border-light-outline-variant font-label text-label-lg text-light-primary"
                  >
                    Login
                  </Link>
                  <Link
                    to="/signup"
                    onClick={() => setMobileOpen(false)}
                    className="text-center px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-lg"
                  >
                    Sign Up
                  </Link>
                </div>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
