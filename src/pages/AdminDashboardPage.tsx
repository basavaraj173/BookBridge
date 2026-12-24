import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BookPlus,
  HeartHandshake,
  Inbox,
  Library,
  LogOut,
  Menu,
  Pencil,
  Repeat,
  Shield,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { DbStatusBanner } from '../components/DbStatusBanner.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useNotifications } from '../context/NotificationContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { api, ApiError } from '../services/api.ts';
import {
  BOOK_CATEGORIES,
  BOOK_CONDITIONS,
  type ActivityLog,
  type Book,
  type BookCondition,
  type BorrowRequest,
  type Donation,
  type ExchangeListing,
  type ExchangeRequest,
  type ReturnRequest,
  type User,
  type UserRole,
} from '../types/index.ts';

type AdminTab = 'overview' | 'requests' | 'donations' | 'books' | 'users' | 'exchanges';

function formatDate(iso?: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function AdminDashboardPage() {
  const { user, logout } = useAuth();
  const { refreshNotifications } = useNotifications();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const [metrics, setMetrics] = useState({
    totalUsers: 0,
    totalBooks: 0,
    totalCopies: 0,
    availableCopies: 0,
    totalDonations: 0,
    pendingDonations: 0,
    pendingBorrows: 0,
    pendingReturns: 0,
    activeBorrows: 0,
    overdueBooks: 0,
    returnedBooks: 0,
    openListings: 0,
    completedExchanges: 0,
  });
  const [categoryBreakdown, setCategoryBreakdown] = useState<
    { _id: string; titles: number; copies: number; available: number }[]
  >([]);
  const [monthlyActivity, setMonthlyActivity] = useState<
    { label: string; borrowings: number; donations: number }[]
  >([]);
  const [recentLogs, setRecentLogs] = useState<ActivityLog[]>([]);

  const [donations, setDonations] = useState<Donation[]>([]);
  const [borrows, setBorrows] = useState<BorrowRequest[]>([]);
  const [returns, setReturns] = useState<ReturnRequest[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [exListings, setExListings] = useState<ExchangeListing[]>([]);
  const [exRequests, setExRequests] = useState<ExchangeRequest[]>([]);

  // Book Modal (Create / Edit)
  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [bTitle, setBTitle] = useState('');
  const [bAuthor, setBAuthor] = useState('');
  const [bIsbn, setBIsbn] = useState('');
  const [bCategory, setBCategory] = useState<string>(BOOK_CATEGORIES[0]);
  const [bCondition, setBCondition] = useState<BookCondition>('Good');
  const [bCopies, setBCopies] = useState(1);
  const [bShelf, setBShelf] = useState('Main Reading Room');
  const [bPublisher, setBPublisher] = useState('Community Edition');
  const [bYear, setBYear] = useState('2024');
  const [bCover, setBCover] = useState('');
  const [bDesc, setBDesc] = useState('');
  const [bFeatured, setBFeatured] = useState(false);
  const [savingBook, setSavingBook] = useState(false);
  const [populating, setPopulating] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [overviewRes, donationsRes, borrowsRes, booksRes, usersRes, exRes] =
        await Promise.all([
          api.admin.overview(),
          api.donations.all(),
          api.borrows.all(),
          api.books.list({}),
          api.admin.users(),
          api.admin.exchanges(),
        ]);

      setMetrics(overviewRes.metrics);
      setCategoryBreakdown(overviewRes.categoryBreakdown);
      setMonthlyActivity(overviewRes.monthlyActivity);
      setRecentLogs(overviewRes.recentLogs);
      setDonations(donationsRes.donations);
      setBorrows(borrowsRes.borrows);
      setReturns(borrowsRes.returns);
      setBooks(booksRes.books);
      setUsers(usersRes.users);
      setExListings(exRes.listings);
      setExRequests(exRes.requests);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to load admin workspace.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const handlePopulateStarter = async () => {
    setPopulating(true);
    try {
      const res = await api.admin.populateStarter();
      showToast(res.message, 'success');
      void loadAll();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to populate starter books.', 'error');
    } finally {
      setPopulating(false);
    }
  };

  const handleReviewDonation = async (id: string, decision: 'approved' | 'rejected') => {
    try {
      await api.donations.review(
        id,
        decision,
        decision === 'approved' ? 'Verified and shelved.' : 'Condition/edition not accepted.'
      );
      showToast(`Donation ${decision}.`, 'success');
      await Promise.all([loadAll(), refreshNotifications()]);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Action failed.', 'error');
    }
  };

  const handleReviewBorrow = async (id: string, decision: 'approved' | 'rejected') => {
    try {
      await api.borrows.review(id, decision);
      showToast(`Borrow request ${decision}.`, 'success');
      await Promise.all([loadAll(), refreshNotifications()]);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Action failed.', 'error');
    }
  };

  const handleConfirmReturn = async (id: string, decision: 'confirmed' | 'rejected') => {
    try {
      await api.borrows.confirmReturn(id, decision);
      showToast(`Return ${decision}.`, 'success');
      await Promise.all([loadAll(), refreshNotifications()]);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Action failed.', 'error');
    }
  };

  const openCreateBook = () => {
    setEditingBook(null);
    setBTitle('');
    setBAuthor('');
    setBIsbn('');
    setBCategory(BOOK_CATEGORIES[0]);
    setBCondition('Good');
    setBCopies(2);
    setBShelf('Main Reading Room');
    setBPublisher('Community Edition');
    setBYear('2024');
    setBCover('');
    setBDesc('');
    setBFeatured(false);
    setBookModalOpen(true);
  };

  const openEditBook = (book: Book) => {
    setEditingBook(book);
    setBTitle(book.title);
    setBAuthor(book.author);
    setBIsbn(book.isbn);
    setBCategory(book.category);
    setBCondition(book.condition);
    setBCopies(book.totalCopies);
    setBShelf(book.shelfLocation || 'Main Reading Room');
    setBPublisher(book.publisher || 'Community Edition');
    setBYear(book.publicationYear || '');
    setBCover(book.coverImage || '');
    setBDesc(book.description);
    setBFeatured(Boolean(book.isFeatured));
    setBookModalOpen(true);
  };

  const handleSaveBook = async (e: FormEvent) => {
    e.preventDefault();
    setSavingBook(true);
    try {
      const payload: Partial<Book> = {
        title: bTitle,
        author: bAuthor,
        isbn: bIsbn,
        category: bCategory,
        condition: bCondition,
        totalCopies: bCopies,
        shelfLocation: bShelf,
        publisher: bPublisher,
        publicationYear: bYear,
        coverImage: bCover,
        description: bDesc,
        isFeatured: bFeatured,
      };
      if (editingBook) {
        await api.books.update(editingBook._id, payload);
        showToast('Book updated in catalogue.', 'success');
      } else {
        await api.books.create(payload);
        showToast('New book added to catalogue.', 'success');
      }
      setBookModalOpen(false);
      void loadAll();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to save book.', 'error');
    } finally {
      setSavingBook(false);
    }
  };

  const handleDeleteBook = async (id: string) => {
    try {
      await api.books.delete(id);
      showToast('Book deleted from catalogue.', 'info');
      void loadAll();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to delete book.', 'error');
    }
  };

  const handleUpdateUser = async (
    targetId: string,
    payload: { role?: UserRole; isActive?: boolean }
  ) => {
    try {
      await api.admin.updateUser(targetId, payload);
      showToast('Member updated.', 'success');
      void loadAll();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Only Admins can update member roles.', 'error');
    }
  };

  const handleExchangeRespond = async (
    id: string,
    action: 'accepted' | 'rejected' | 'completed'
  ) => {
    try {
      await api.exchanges.respondRequest(id, action);
      showToast(`Exchange marked ${action}.`, 'success');
      void loadAll();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to update exchange.', 'error');
    }
  };

  const navItems: { id: AdminTab; label: string; icon: typeof BarChart3; count?: number }[] = [
    { id: 'overview', label: 'Reports & Analytics', icon: BarChart3 },
    {
      id: 'requests',
      label: 'Manage Borrow Requests',
      icon: Inbox,
      count: metrics.pendingBorrows + metrics.pendingReturns,
    },
    {
      id: 'donations',
      label: 'Manage Donations',
      icon: HeartHandshake,
      count: metrics.pendingDonations,
    },
    { id: 'books', label: 'Manage Books', icon: Library },
    { id: 'users', label: 'Manage Users', icon: Users },
    { id: 'exchanges', label: 'Manage Exchanges', icon: Repeat },
  ];

  const maxMonthlyVal = Math.max(
    1,
    ...monthlyActivity.map((m) => Math.max(m.borrowings, m.donations))
  );

  const totalCatCopies = Math.max(
    1,
    categoryBreakdown.reduce((acc, c) => acc + c.copies, 0)
  );

  const pendingDonationsList = donations.filter((d) => d.status === 'pending');
  const pendingBorrowsList = borrows.filter((b) => b.status === 'pending');
  const pendingReturnsList = returns.filter((r) => r.status === 'pending');
  const totalPendingQueue =
    pendingDonationsList.length + pendingBorrowsList.length + pendingReturnsList.length;

  return (
    <div className="min-h-screen flex bg-light-surface text-light-on-surface font-body">
      {/* Stitch Dark Navy Admin Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-light-primary text-light-on-primary min-h-screen border-r border-light-primary-container sticky top-0 h-screen">
        <Link
          to="/"
          className="h-16 px-gutter-lg flex items-center gap-gutter-sm border-b border-light-primary-container shrink-0"
        >
          <span className="w-8 h-8 rounded-DEFAULT bg-light-secondary text-light-on-secondary flex items-center justify-center">
            <Shield className="w-4 h-4" aria-hidden="true" />
          </span>
          <span className="font-headline text-headline-sm">BookBridge Admin</span>
        </Link>

        <nav aria-label="Admin navigation" className="flex-1 p-gutter-md flex flex-col gap-gutter-xs">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center justify-between gap-gutter-sm px-gutter-md py-gutter-sm rounded-DEFAULT font-label text-label-lg text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-light-primary-container text-light-on-primary'
                    : 'text-light-on-primary-container hover:bg-light-primary-container hover:text-light-on-primary'
                }`}
              >
                <span className="flex items-center gap-gutter-sm">
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </span>
                {item.count !== undefined && item.count > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-light-secondary text-light-on-secondary font-label text-label-sm tabular-nums">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-gutter-md border-t border-light-primary-container flex flex-col gap-gutter-xs">
          <Link
            to="/dashboard"
            className="flex items-center justify-between px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-primary-container text-light-on-primary-container hover:text-light-on-primary font-label text-label-md"
          >
            <span>Member Dashboard</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="flex items-center justify-between px-gutter-md py-gutter-sm rounded-DEFAULT text-light-on-primary-container hover:bg-light-primary-container hover:text-light-on-primary font-label text-label-md cursor-pointer"
          >
            <span>Sign Out</span>
            <LogOut className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-md sm:px-gutter-lg flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden p-2 rounded-DEFAULT border border-light-outline-variant text-light-primary cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-title text-title-md text-light-primary truncate">
              Library Administration &amp; Analytics
            </h1>
          </div>

          <div className="flex items-center gap-gutter-sm shrink-0">
            <button
              type="button"
              disabled={populating}
              onClick={() => void handlePopulateStarter()}
              className="hidden sm:inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-DEFAULT border border-light-outline-variant text-light-primary font-label text-label-md hover:bg-light-surface-container-low disabled:opacity-60 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-light-secondary" aria-hidden="true" />
              <span>{populating ? 'Populating...' : 'Populate Starter Books'}</span>
            </button>
            <span className="px-gutter-sm py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm capitalize">
              {user?.role === 'admin' ? 'Admin Portal' : 'Staff Portal'}
            </span>
            <span className="hidden md:inline font-label text-label-md text-light-on-surface">
              {user?.name}
            </span>
          </div>
        </header>

        <DbStatusBanner />

        <main className="flex-1 p-gutter-md sm:p-gutter-lg max-w-7xl w-full mx-auto flex flex-col gap-gutter-xl">
          {/* 6 Admin KPI Cards */}
          <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-gutter-md items-stretch">
            <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md shadow-sm">
              <p className="font-label text-label-sm text-light-on-surface-variant">
                Registered Users
              </p>
              <p className="font-headline text-headline-md text-light-primary tabular-nums mt-gutter-xs">
                {metrics.totalUsers}
              </p>
            </article>
            <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md shadow-sm">
              <p className="font-label text-label-sm text-light-on-surface-variant">Total Books</p>
              <p className="font-headline text-headline-md text-light-primary tabular-nums mt-gutter-xs">
                {metrics.totalBooks}
              </p>
            </article>
            <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md shadow-sm">
              <p className="font-label text-label-sm text-light-on-surface-variant">
                Total Donations
              </p>
              <p className="font-headline text-headline-md text-light-secondary tabular-nums mt-gutter-xs">
                {metrics.totalDonations}
              </p>
            </article>
            <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md shadow-sm">
              <p className="font-label text-label-sm text-light-on-surface-variant">
                Borrowed Books
              </p>
              <p className="font-headline text-headline-md text-info tabular-nums mt-gutter-xs">
                {metrics.activeBorrows}
              </p>
            </article>
            <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md shadow-sm">
              <p className="font-label text-label-sm text-light-on-surface-variant">
                Overdue Books
              </p>
              <p className="font-headline text-headline-md text-light-error tabular-nums mt-gutter-xs">
                {metrics.overdueBooks}
              </p>
            </article>
            <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md shadow-sm">
              <p className="font-label text-label-sm text-light-on-surface-variant">
                Completed Exchanges
              </p>
              <p className="font-headline text-headline-md text-success tabular-nums mt-gutter-xs">
                {metrics.completedExchanges}
              </p>
            </article>
          </section>

          {loading ? (
            <div className="h-64 animate-pulse rounded-md bg-light-surface-container" />
          ) : (
            <>
              {/* OVERVIEW TAB */}
              {tab === 'overview' && (
                <>
                  {/* Charts Section */}
                  <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
                    <div className="lg:col-span-8 bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
                      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                        <h2 className="font-headline text-headline-sm text-light-primary">
                          Borrowing &amp; Donation Activity
                        </h2>
                        <div className="flex items-center gap-gutter-md font-label text-label-sm">
                          <span className="flex items-center gap-1.5">
                            <span className="w-3 h-3 rounded-sm bg-light-primary inline-block" />{' '}
                            Borrowings
                          </span>
                          <span className="flex items-center gap-1.5">
                            <span className="w-3 h-3 rounded-sm bg-light-secondary inline-block" />{' '}
                            Donations
                          </span>
                        </div>
                      </div>
                      <div className="h-48 flex items-end justify-between gap-gutter-sm pt-gutter-md border-t border-light-outline-variant">
                        {monthlyActivity.map((m) => {
                          const bPct = Math.max(8, Math.round((m.borrowings / maxMonthlyVal) * 100));
                          const dPct = Math.max(8, Math.round((m.donations / maxMonthlyVal) * 100));
                          return (
                            <div
                              key={m.label}
                              className="flex-1 flex flex-col items-center gap-gutter-xs h-full justify-end"
                            >
                              <div className="w-full flex items-end justify-center gap-1.5 h-36">
                                <div
                                  title={`${m.borrowings} borrowings`}
                                  style={{ height: `${bPct}%` }}
                                  className="w-3.5 sm:w-5 bg-light-primary rounded-t-sm transition-all"
                                />
                                <div
                                  title={`${m.donations} donations`}
                                  style={{ height: `${dPct}%` }}
                                  className="w-3.5 sm:w-5 bg-light-secondary rounded-t-sm transition-all"
                                />
                              </div>
                              <span className="font-label text-label-sm text-light-on-surface-variant">
                                {m.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="lg:col-span-4 bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
                      <h2 className="font-headline text-headline-sm text-light-primary">
                        Category Inventory Share
                      </h2>
                      {categoryBreakdown.length === 0 ? (
                        <p className="font-body text-body-sm text-light-on-surface-variant">
                          Add or populate books to view live category distribution.
                        </p>
                      ) : (
                        <div className="flex flex-col gap-gutter-md">
                          {categoryBreakdown.slice(0, 4).map((cat, idx) => {
                            const pct = Math.round((cat.copies / totalCatCopies) * 100);
                            const barColor =
                              idx === 0
                                ? 'bg-light-primary'
                                : idx === 1
                                  ? 'bg-light-secondary'
                                  : idx === 2
                                    ? 'bg-light-tertiary'
                                    : 'bg-info';
                            return (
                              <div key={cat._id}>
                                <div className="flex justify-between font-body text-body-sm mb-1">
                                  <span className="truncate pr-2">{cat._id}</span>
                                  <span className="tabular-nums font-label">{pct}%</span>
                                </div>
                                <div className="h-2 rounded-full bg-light-surface-container overflow-hidden">
                                  <div
                                    style={{ width: `${pct}%` }}
                                    className={`h-full ${barColor} rounded-full`}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </section>

                  {/* Pending Approvals Queue Table */}
                  <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden shadow-sm">
                    <div className="p-gutter-md border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
                      <h2 className="font-headline text-headline-sm text-light-primary">
                        Pending Approvals Queue (Donations, Borrows &amp; Returns)
                      </h2>
                      <span className="px-gutter-sm py-gutter-xs rounded-full bg-warning-container text-on-warning-container font-label text-label-sm">
                        {totalPendingQueue} Pending
                      </span>
                    </div>

                    {totalPendingQueue === 0 ? (
                      <p className="p-gutter-lg font-body text-body-md text-light-on-surface-variant">
                        No pending donations, borrow requests, or returns require staff action right
                        now.
                      </p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                            <tr>
                              <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                                Type
                              </th>
                              <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                                Member
                              </th>
                              <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                                Book / Item
                              </th>
                              <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                                Status
                              </th>
                              <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant text-right">
                                Action
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-light-outline-variant">
                            {pendingDonationsList.map((d) => {
                              const donorName =
                                typeof d.donor === 'string' ? 'Member' : d.donor?.name || 'Member';
                              return (
                                <tr key={`don-${d._id}`}>
                                  <td className="px-gutter-md py-gutter-md font-label text-label-sm text-light-secondary">
                                    Donation
                                  </td>
                                  <td className="px-gutter-md py-gutter-md font-body text-body-md text-light-on-surface">
                                    {donorName}
                                  </td>
                                  <td className="px-gutter-md py-gutter-md font-body text-body-md text-light-on-surface">
                                    {d.title} ({d.copies}x)
                                  </td>
                                  <td className="px-gutter-md py-gutter-md">
                                    <span className="px-gutter-sm py-gutter-xs rounded-full bg-warning-container text-on-warning-container font-label text-label-sm">
                                      Pending
                                    </span>
                                  </td>
                                  <td className="px-gutter-md py-gutter-md text-right space-x-2 whitespace-nowrap">
                                    <button
                                      type="button"
                                      onClick={() => void handleReviewDonation(d._id, 'approved')}
                                      className="px-gutter-sm py-gutter-xs rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container cursor-pointer"
                                    >
                                      Approve
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => void handleReviewDonation(d._id, 'rejected')}
                                      className="px-gutter-sm py-gutter-xs rounded-DEFAULT border border-light-outline-variant text-light-on-surface font-label text-label-sm cursor-pointer"
                                    >
                                      Reject
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                            {pendingBorrowsList.map((b) => (
                              <tr key={`bor-${b._id}`}>
                                <td className="px-gutter-md py-gutter-md font-label text-label-sm text-light-primary">
                                  Borrow Request
                                </td>
                                <td className="px-gutter-md py-gutter-md font-body text-body-md text-light-on-surface">
                                  {typeof b.borrower === 'object' ? b.borrower.name : 'Member'}
                                </td>
                                <td className="px-gutter-md py-gutter-md font-body text-body-md text-light-on-surface">
                                  {typeof b.book === 'object' ? b.book.title : 'Library Book'}
                                </td>
                                <td className="px-gutter-md py-gutter-md">
                                  <span className="px-gutter-sm py-gutter-xs rounded-full bg-warning-container text-on-warning-container font-label text-label-sm">
                                    Pending
                                  </span>
                                </td>
                                <td className="px-gutter-md py-gutter-md text-right space-x-2 whitespace-nowrap">
                                  <button
                                    type="button"
                                    onClick={() => void handleReviewBorrow(b._id, 'approved')}
                                    className="px-gutter-sm py-gutter-xs rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container cursor-pointer"
                                  >
                                    Approve
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void handleReviewBorrow(b._id, 'rejected')}
                                    className="px-gutter-sm py-gutter-xs rounded-DEFAULT border border-light-outline-variant text-light-on-surface font-label text-label-sm cursor-pointer"
                                  >
                                    Reject
                                  </button>
                                </td>
                              </tr>
                            ))}
                            {pendingReturnsList.map((r) => (
                              <tr key={`ret-${r._id}`}>
                                <td className="px-gutter-md py-gutter-md font-label text-label-sm text-info">
                                  Return Check-In
                                </td>
                                <td className="px-gutter-md py-gutter-md font-body text-body-md text-light-on-surface">
                                  {typeof r.borrower === 'object' ? r.borrower.name : 'Member'}
                                </td>
                                <td className="px-gutter-md py-gutter-md font-body text-body-md text-light-on-surface">
                                  {typeof r.book === 'object' ? r.book.title : 'Library Book'} (
                                  {r.conditionOnReturn})
                                </td>
                                <td className="px-gutter-md py-gutter-md">
                                  <span className="px-gutter-sm py-gutter-xs rounded-full bg-info-container text-on-info-container font-label text-label-sm">
                                    Return Pending
                                  </span>
                                </td>
                                <td className="px-gutter-md py-gutter-md text-right space-x-2 whitespace-nowrap">
                                  <button
                                    type="button"
                                    onClick={() => void handleConfirmReturn(r._id, 'confirmed')}
                                    className="px-gutter-sm py-gutter-xs rounded-DEFAULT bg-light-secondary text-light-on-secondary font-label text-label-sm cursor-pointer"
                                  >
                                    Confirm Return
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </section>

                  {/* Recent System Activity */}
                  {recentLogs.length > 0 && (
                    <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-sm">
                      <h2 className="font-headline text-headline-sm text-light-primary mb-gutter-md">
                        Recent Circulation Audit Log
                      </h2>
                      <ul className="divide-y divide-light-outline-variant">
                        {recentLogs.slice(0, 8).map((log) => (
                          <li
                            key={log._id}
                            className="py-gutter-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                          >
                            <span className="font-body text-body-md text-light-on-surface">
                              {log.summary}
                            </span>
                            <span className="font-body text-body-sm text-light-on-surface-variant shrink-0">
                              {typeof log.actor === 'object' ? log.actor.name : 'System'} ·{' '}
                              {formatDate(log.createdAt)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}
                </>
              )}

              {/* MANAGE BORROW & RETURN REQUESTS TAB */}
              {tab === 'requests' && (
                <div className="flex flex-col gap-gutter-lg">
                  <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden shadow-sm">
                    <div className="p-gutter-md border-b border-light-outline-variant">
                      <h2 className="font-headline text-headline-sm text-light-primary">
                        All Borrow Requests
                      </h2>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                          <tr>
                            <th className="px-gutter-md py-gutter-sm font-label text-label-md">
                              Book
                            </th>
                            <th className="px-gutter-md py-gutter-sm font-label text-label-md">
                              Borrower
                            </th>
                            <th className="px-gutter-md py-gutter-sm font-label text-label-md">
                              Due Date
                            </th>
                            <th className="px-gutter-md py-gutter-sm font-label text-label-md">
                              Status
                            </th>
                            <th className="px-gutter-md py-gutter-sm font-label text-label-md text-right">
                              Actions
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-light-outline-variant">
                          {borrows.map((b) => (
                            <tr key={b._id}>
                              <td className="px-gutter-md py-gutter-md font-title text-title-md">
                                {typeof b.book === 'object' ? b.book.title : 'Library Book'}
                              </td>
                              <td className="px-gutter-md py-gutter-md font-body text-body-md">
                                {typeof b.borrower === 'object' ? b.borrower.name : 'Member'}
                              </td>
                              <td className="px-gutter-md py-gutter-md font-body text-body-md tabular-nums">
                                {formatDate(b.dueDate)}
                              </td>
                              <td className="px-gutter-md py-gutter-md">
                                <span className="px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container font-label text-label-sm capitalize">
                                  {b.status.replace('_', ' ')}
                                </span>
                              </td>
                              <td className="px-gutter-md py-gutter-md text-right space-x-2 whitespace-nowrap">
                                {b.status === 'pending' && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => void handleReviewBorrow(b._id, 'approved')}
                                      className="px-gutter-sm py-gutter-xs rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-sm cursor-pointer"
                                    >
                                      Approve
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => void handleReviewBorrow(b._id, 'rejected')}
                                      className="px-gutter-sm py-gutter-xs rounded-DEFAULT border border-light-outline-variant font-label text-label-sm cursor-pointer"
                                    >
                                      Reject
                                    </button>
                                  </>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>

                  <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden shadow-sm">
                    <div className="p-gutter-md border-b border-light-outline-variant">
                      <h2 className="font-headline text-headline-sm text-light-primary">
                        Return Check-Ins
                      </h2>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                          <tr>
                            <th className="px-gutter-md py-gutter-sm font-label text-label-md">
                              Book
                            </th>
                            <th className="px-gutter-md py-gutter-sm font-label text-label-md">
                              Borrower
                            </th>
                            <th className="px-gutter-md py-gutter-sm font-label text-label-md">
                              Return Condition
                            </th>
                            <th className="px-gutter-md py-gutter-sm font-label text-label-md">
                              Status
                            </th>
                            <th className="px-gutter-md py-gutter-sm font-label text-label-md text-right">
                              Action
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-light-outline-variant">
                          {returns.map((r) => (
                            <tr key={r._id}>
                              <td className="px-gutter-md py-gutter-md font-title text-title-md">
                                {typeof r.book === 'object' ? r.book.title : 'Library Book'}
                              </td>
                              <td className="px-gutter-md py-gutter-md font-body text-body-md">
                                {typeof r.borrower === 'object' ? r.borrower.name : 'Member'}
                              </td>
                              <td className="px-gutter-md py-gutter-md font-body text-body-md">
                                {r.conditionOnReturn}
                              </td>
                              <td className="px-gutter-md py-gutter-md">
                                <span className="px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container font-label text-label-sm capitalize">
                                  {r.status}
                                </span>
                              </td>
                              <td className="px-gutter-md py-gutter-md text-right space-x-2 whitespace-nowrap">
                                {r.status === 'pending' && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => void handleConfirmReturn(r._id, 'confirmed')}
                                      className="px-gutter-sm py-gutter-xs rounded-DEFAULT bg-light-secondary text-light-on-secondary font-label text-label-sm cursor-pointer"
                                    >
                                      Confirm Check-In
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => void handleConfirmReturn(r._id, 'rejected')}
                                      className="px-gutter-sm py-gutter-xs rounded-DEFAULT border border-light-outline-variant font-label text-label-sm cursor-pointer"
                                    >
                                      Reject
                                    </button>
                                  </>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                </div>
              )}

              {/* MANAGE DONATIONS TAB */}
              {tab === 'donations' && (
                <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden shadow-sm">
                  <div className="p-gutter-md border-b border-light-outline-variant">
                    <h2 className="font-headline text-headline-sm text-light-primary">
                      Community Book Donations
                    </h2>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                        <tr>
                          <th className="px-gutter-md py-gutter-sm font-label text-label-md">
                            Title &amp; Author
                          </th>
                          <th className="px-gutter-md py-gutter-sm font-label text-label-md">
                            Donor
                          </th>
                          <th className="px-gutter-md py-gutter-sm font-label text-label-md">
                            Copies / Cond.
                          </th>
                          <th className="px-gutter-md py-gutter-sm font-label text-label-md">
                            Status
                          </th>
                          <th className="px-gutter-md py-gutter-sm font-label text-label-md text-right">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-light-outline-variant">
                        {donations.map((d) => {
                          const donorName =
                            typeof d.donor === 'string' ? 'Member' : d.donor?.name || 'Member';
                          return (
                            <tr key={d._id}>
                              <td className="px-gutter-md py-gutter-md">
                                <p className="font-title text-title-md">{d.title}</p>
                                <p className="font-body text-body-sm text-light-on-surface-variant">
                                  {d.author} · {d.isbn}
                                </p>
                              </td>
                              <td className="px-gutter-md py-gutter-md font-body text-body-md">
                                {donorName}
                              </td>
                              <td className="px-gutter-md py-gutter-md font-body text-body-md">
                                {d.copies} · {d.condition}
                              </td>
                              <td className="px-gutter-md py-gutter-md">
                                <span
                                  className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm capitalize ${
                                    d.status === 'approved'
                                      ? 'bg-success-container text-on-success-container'
                                      : d.status === 'rejected'
                                        ? 'bg-light-error-container text-light-on-error-container'
                                        : 'bg-warning-container text-on-warning-container'
                                  }`}
                                >
                                  {d.status}
                                </span>
                              </td>
                              <td className="px-gutter-md py-gutter-md text-right space-x-2 whitespace-nowrap">
                                {d.status === 'pending' && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => void handleReviewDonation(d._id, 'approved')}
                                      className="px-gutter-sm py-gutter-xs rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-sm cursor-pointer"
                                    >
                                      Approve &amp; Add to Catalogue
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => void handleReviewDonation(d._id, 'rejected')}
                                      className="px-gutter-sm py-gutter-xs rounded-DEFAULT border border-light-outline-variant font-label text-label-sm cursor-pointer"
                                    >
                                      Reject
                                    </button>
                                  </>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {/* MANAGE BOOKS TAB */}
              {tab === 'books' && (
                <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden shadow-sm">
                  <div className="p-gutter-md border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
                    <h2 className="font-headline text-headline-sm text-light-primary">
                      Library Catalogue Inventory ({books.length})
                    </h2>
                    <button
                      type="button"
                      onClick={openCreateBook}
                      className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container cursor-pointer"
                    >
                      <BookPlus className="w-4 h-4" aria-hidden="true" />
                      <span>Add Book</span>
                    </button>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                        <tr>
                          <th className="px-gutter-md py-gutter-sm font-label text-label-md">
                            Title &amp; Author
                          </th>
                          <th className="px-gutter-md py-gutter-sm font-label text-label-md">
                            Category
                          </th>
                          <th className="px-gutter-md py-gutter-sm font-label text-label-md">
                            Copies
                          </th>
                          <th className="px-gutter-md py-gutter-sm font-label text-label-md">
                            Shelf
                          </th>
                          <th className="px-gutter-md py-gutter-sm font-label text-label-md text-right">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-light-outline-variant">
                        {books.map((book) => (
                          <tr key={book._id}>
                            <td className="px-gutter-md py-gutter-md">
                              <p className="font-title text-title-md">{book.title}</p>
                              <p className="font-body text-body-sm text-light-on-surface-variant">
                                {book.author} · {book.isbn}
                              </p>
                            </td>
                            <td className="px-gutter-md py-gutter-md font-body text-body-md">
                              {book.category}
                            </td>
                            <td className="px-gutter-md py-gutter-md font-body text-body-md tabular-nums">
                              {book.availableCopies} / {book.totalCopies}
                            </td>
                            <td className="px-gutter-md py-gutter-md font-body text-body-md">
                              {book.shelfLocation}
                            </td>
                            <td className="px-gutter-md py-gutter-md text-right space-x-2 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => openEditBook(book)}
                                className="inline-flex items-center gap-1 px-gutter-sm py-gutter-xs rounded-DEFAULT border border-light-outline-variant font-label text-label-sm hover:bg-light-surface-container-low cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteBook(book._id)}
                                className="inline-flex items-center gap-1 px-gutter-sm py-gutter-xs rounded-DEFAULT border border-light-outline-variant text-light-error font-label text-label-sm hover:bg-light-error-container cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {/* MANAGE USERS TAB */}
              {tab === 'users' && (
                <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden shadow-sm">
                  <div className="p-gutter-md border-b border-light-outline-variant">
                    <h2 className="font-headline text-headline-sm text-light-primary">
                      Registered Members ({users.length})
                    </h2>
                    {user?.role !== 'admin' && (
                      <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                        Viewing directory in Staff mode. Role changes and account suspension require
                        the Admin role.
                      </p>
                    )}
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                        <tr>
                          <th className="px-gutter-md py-gutter-sm font-label text-label-md">
                            Member
                          </th>
                          <th className="px-gutter-md py-gutter-sm font-label text-label-md">
                            Institution
                          </th>
                          <th className="px-gutter-md py-gutter-sm font-label text-label-md">
                            Role
                          </th>
                          <th className="px-gutter-md py-gutter-sm font-label text-label-md">
                            Status
                          </th>
                          {user?.role === 'admin' && (
                            <th className="px-gutter-md py-gutter-sm font-label text-label-md text-right">
                              Actions
                            </th>
                          )}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-light-outline-variant">
                        {users.map((u) => (
                          <tr key={u._id}>
                            <td className="px-gutter-md py-gutter-md">
                              <p className="font-title text-title-md">{u.name}</p>
                              <p className="font-body text-body-sm text-light-on-surface-variant">
                                {u.email}
                              </p>
                            </td>
                            <td className="px-gutter-md py-gutter-md font-body text-body-md">
                              {u.institution || '—'}
                            </td>
                            <td className="px-gutter-md py-gutter-md">
                              {user?.role === 'admin' ? (
                                <select
                                  aria-label={`Role for ${u.name}`}
                                  value={u.role}
                                  onChange={(e) =>
                                    void handleUpdateUser(u._id, {
                                      role: e.target.value as UserRole,
                                    })
                                  }
                                  className="px-gutter-sm py-1 rounded-DEFAULT bg-light-surface border border-light-outline-variant font-label text-label-sm"
                                >
                                  <option value="student">Student</option>
                                  <option value="community">Community Member</option>
                                  <option value="staff">Library Staff</option>
                                  <option value="admin">Admin</option>
                                </select>
                              ) : (
                                <span className="font-label text-label-sm capitalize">{u.role}</span>
                              )}
                            </td>
                            <td className="px-gutter-md py-gutter-md">
                              <span
                                className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm ${
                                  u.isActive !== false
                                    ? 'bg-success-container text-on-success-container'
                                    : 'bg-light-error-container text-light-on-error-container'
                                }`}
                              >
                                {u.isActive !== false ? 'Active' : 'Suspended'}
                              </span>
                            </td>
                            {user?.role === 'admin' && (
                              <td className="px-gutter-md py-gutter-md text-right">
                                {u._id !== user._id && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleUpdateUser(u._id, {
                                        isActive: u.isActive === false,
                                      })
                                    }
                                    className="px-gutter-sm py-gutter-xs rounded-DEFAULT border border-light-outline-variant font-label text-label-sm hover:bg-light-surface-container-low cursor-pointer"
                                  >
                                    {u.isActive !== false ? 'Suspend' : 'Reactivate'}
                                  </button>
                                )}
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {/* MANAGE EXCHANGES TAB */}
              {tab === 'exchanges' && (
                <div className="flex flex-col gap-gutter-lg">
                  <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden shadow-sm">
                    <div className="p-gutter-md border-b border-light-outline-variant">
                      <h2 className="font-headline text-headline-sm text-light-primary">
                        Exchange Proposals ({exRequests.length})
                      </h2>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                          <tr>
                            <th className="px-gutter-md py-gutter-sm font-label text-label-md">
                              Swap Pair
                            </th>
                            <th className="px-gutter-md py-gutter-sm font-label text-label-md">
                              Members
                            </th>
                            <th className="px-gutter-md py-gutter-sm font-label text-label-md">
                              Status
                            </th>
                            <th className="px-gutter-md py-gutter-sm font-label text-label-md text-right">
                              Moderation
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-light-outline-variant">
                          {exRequests.map((req) => (
                            <tr key={req._id}>
                              <td className="px-gutter-md py-gutter-md font-title text-title-md">
                                {typeof req.listing === 'object'
                                  ? req.listing.offeredBookTitle
                                  : 'Book'}{' '}
                                ↔ {req.proposedBookTitle}
                              </td>
                              <td className="px-gutter-md py-gutter-md font-body text-body-md">
                                {typeof req.owner === 'object' ? req.owner.name : 'Owner'} ↔{' '}
                                {typeof req.requester === 'object' ? req.requester.name : 'Requester'}
                              </td>
                              <td className="px-gutter-md py-gutter-md">
                                <span className="px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container font-label text-label-sm capitalize">
                                  {req.status}
                                </span>
                              </td>
                              <td className="px-gutter-md py-gutter-md text-right space-x-2 whitespace-nowrap">
                                {(req.status === 'pending' || req.status === 'accepted') && (
                                  <button
                                    type="button"
                                    onClick={() => void handleExchangeRespond(req._id, 'completed')}
                                    className="px-gutter-sm py-gutter-xs rounded-DEFAULT bg-light-secondary text-light-on-secondary font-label text-label-sm cursor-pointer"
                                  >
                                    Mark Completed
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>

                  <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden shadow-sm">
                    <div className="p-gutter-md border-b border-light-outline-variant">
                      <h2 className="font-headline text-headline-sm text-light-primary">
                        Active Exchange Listings ({exListings.length})
                      </h2>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                          <tr>
                            <th className="px-gutter-md py-gutter-sm font-label text-label-md">
                              Book Offered
                            </th>
                            <th className="px-gutter-md py-gutter-sm font-label text-label-md">
                              Owner
                            </th>
                            <th className="px-gutter-md py-gutter-sm font-label text-label-md">
                              Looking For
                            </th>
                            <th className="px-gutter-md py-gutter-sm font-label text-label-md">
                              Status
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-light-outline-variant">
                          {exListings.map((l) => (
                            <tr key={l._id}>
                              <td className="px-gutter-md py-gutter-md font-title text-title-md">
                                {l.offeredBookTitle}
                              </td>
                              <td className="px-gutter-md py-gutter-md font-body text-body-md">
                                {typeof l.owner === 'object' ? l.owner.name : 'Member'}
                              </td>
                              <td className="px-gutter-md py-gutter-md font-body text-body-md">
                                {l.wantedBookTitle}
                              </td>
                              <td className="px-gutter-md py-gutter-md">
                                <span className="px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container font-label text-label-sm capitalize">
                                  {l.status.replace('_', ' ')}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Mobile Admin Sidebar Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="fixed inset-0 bg-light-primary/40" onClick={() => setDrawerOpen(false)} />
          <div className="relative w-64 bg-light-primary text-light-on-primary min-h-screen p-gutter-md flex flex-col gap-gutter-md z-10">
            <div className="flex items-center justify-between pb-gutter-sm border-b border-light-primary-container">
              <span className="font-headline text-headline-sm">BookBridge Admin</span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="p-1 text-light-on-primary cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 flex flex-col gap-gutter-xs">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setTab(item.id);
                      setDrawerOpen(false);
                    }}
                    className={`flex items-center justify-between px-gutter-md py-gutter-sm rounded-DEFAULT font-label text-label-lg text-left ${
                      tab === item.id
                        ? 'bg-light-primary-container text-light-on-primary'
                        : 'text-light-on-primary-container'
                    }`}
                  >
                    <span className="flex items-center gap-gutter-sm">
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </span>
                  </button>
                );
              })}
            </nav>
            <div className="pt-gutter-sm border-t border-light-primary-container flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  void handlePopulateStarter();
                }}
                className="px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-secondary text-light-on-secondary font-label text-label-md"
              >
                Populate Starter Books
              </button>
              <Link
                to="/dashboard"
                className="px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-primary-container text-light-on-primary font-label text-label-md text-center"
              >
                Member Dashboard
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Book Modal */}
      {bookModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-light-primary/40">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg shadow-lg flex flex-col gap-gutter-md"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-sm text-light-primary">
                {editingBook ? `Edit "${editingBook.title}"` : 'Add New Book to Catalogue'}
              </h2>
              <button
                type="button"
                onClick={() => setBookModalOpen(false)}
                className="p-1 text-light-on-surface-variant hover:text-light-primary cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSaveBook(e)} className="flex flex-col gap-gutter-md">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md">Title</span>
                  <input
                    type="text"
                    required
                    value={bTitle}
                    onChange={(e) => setBTitle(e.target.value)}
                    className="px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-surface border border-light-outline-variant font-body text-body-md"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md">Author</span>
                  <input
                    type="text"
                    required
                    value={bAuthor}
                    onChange={(e) => setBAuthor(e.target.value)}
                    className="px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-surface border border-light-outline-variant font-body text-body-md"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md">ISBN</span>
                  <input
                    type="text"
                    required
                    value={bIsbn}
                    onChange={(e) => setBIsbn(e.target.value)}
                    className="px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-surface border border-light-outline-variant font-mono text-mono-sm"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md">Category</span>
                  <select
                    value={bCategory}
                    onChange={(e) => setBCategory(e.target.value)}
                    className="px-gutter-sm py-gutter-sm rounded-DEFAULT bg-light-surface border border-light-outline-variant font-body text-body-md"
                  >
                    {BOOK_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md">Condition</span>
                  <select
                    value={bCondition}
                    onChange={(e) => setBCondition(e.target.value as BookCondition)}
                    className="px-gutter-sm py-gutter-sm rounded-DEFAULT bg-light-surface border border-light-outline-variant font-body text-body-md"
                  >
                    {BOOK_CONDITIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md">Copies</span>
                  <input
                    type="number"
                    min={1}
                    max={200}
                    required
                    value={bCopies}
                    onChange={(e) => setBCopies(Math.max(1, Number(e.target.value) || 1))}
                    className="px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-surface border border-light-outline-variant font-body text-body-md tabular-nums"
                  />
                </label>
                <label className="sm:col-span-2 flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md">Shelf / Branch</span>
                  <input
                    type="text"
                    value={bShelf}
                    onChange={(e) => setBShelf(e.target.value)}
                    className="px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-surface border border-light-outline-variant font-body text-body-md"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md">Year</span>
                  <input
                    type="text"
                    value={bYear}
                    onChange={(e) => setBYear(e.target.value)}
                    className="px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-surface border border-light-outline-variant font-body text-body-md"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md">Publisher</span>
                  <input
                    type="text"
                    value={bPublisher}
                    onChange={(e) => setBPublisher(e.target.value)}
                    className="px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-surface border border-light-outline-variant font-body text-body-md"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md">Cover Image URL (Optional)</span>
                  <input
                    type="url"
                    value={bCover}
                    onChange={(e) => setBCover(e.target.value)}
                    placeholder="https://..."
                    className="px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-surface border border-light-outline-variant font-body text-body-md"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md">Description</span>
                <textarea
                  rows={3}
                  required
                  value={bDesc}
                  onChange={(e) => setBDesc(e.target.value)}
                  className="px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-surface border border-light-outline-variant font-body text-body-md"
                />
              </label>

              <label className="flex items-center gap-gutter-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={bFeatured}
                  onChange={(e) => setBFeatured(e.target.checked)}
                  className="rounded-sm text-light-secondary"
                />
                <span className="font-label text-label-md">Feature on Landing Page</span>
              </label>

              <div className="flex justify-end gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => setBookModalOpen(false)}
                  className="px-gutter-md py-gutter-sm rounded-DEFAULT border border-light-outline-variant text-light-primary font-label text-label-md cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingBook}
                  className="px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-md disabled:opacity-60 cursor-pointer"
                >
                  {savingBook ? 'Saving...' : editingBook ? 'Save Changes' : 'Add Book'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
