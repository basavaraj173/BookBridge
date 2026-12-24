import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  BookPlus,
  CalendarClock,
  CheckCircle2,
  Clock,
  HeartHandshake,
  Repeat,
  Search,
} from 'lucide-react';
import { BookCover } from '../components/BookCover.tsx';
import { CopyButton } from '../components/CopyButton.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { WorkspaceLayout } from '../layouts/WorkspaceLayout.tsx';
import { api, getRecentlyViewedBooks } from '../services/api.ts';
import type {
  ActivityLog,
  Book,
  BorrowRequest,
  Donation,
  ExchangeListing,
  ExchangeRequest,
} from '../types/index.ts';

function formatShortDate(iso?: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function getDaysUntil(iso?: string | null) {
  if (!iso) return null;
  const diff = new Date(iso).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function DashboardPage() {
  const { user } = useAuth();
  const [allBorrows, setAllBorrows] = useState<BorrowRequest[]>([]);
  const [borrowedBooks, setBorrowedBooks] = useState<BorrowRequest[]>([]);
  const [pendingBorrows, setPendingBorrows] = useState<BorrowRequest[]>([]);
  const [donatedBooks, setDonatedBooks] = useState<Donation[]>([]);
  const [myListings, setMyListings] = useState<ExchangeListing[]>([]);
  const [incomingExchanges, setIncomingExchanges] = useState<ExchangeRequest[]>([]);
  const [outgoingExchanges, setOutgoingExchanges] = useState<ExchangeRequest[]>([]);
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [recommendedBooks, setRecommendedBooks] = useState<Book[]>([]);
  const [recentlyViewed] = useState(() => getRecentlyViewedBooks());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await api.stats.dashboard();
        if (!active) return;
        setAllBorrows(res.allBorrows);
        setBorrowedBooks(res.borrowedBooks);
        setPendingBorrows(res.pendingBorrowRequests);
        setDonatedBooks(res.donatedBooks);
        setMyListings(res.myListings);
        setIncomingExchanges(res.incomingExchangeRequests);
        setOutgoingExchanges(res.outgoingExchangeRequests);
        setActivities(res.recentActivities);
        setRecommendedBooks(res.recommendedBooks);
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const firstName = user?.name.split(' ')[0] || 'Reader';
  const totalBorrowedCount = allBorrows.filter(
    (b) => b.status === 'approved' || b.status === 'return_requested' || b.status === 'returned'
  ).length;
  const approvedDonationsCount = donatedBooks.filter((d) => d.status === 'approved').length;
  const pendingRequestsCount =
    pendingBorrows.length + incomingExchanges.length + outgoingExchanges.filter((e) => e.status === 'pending').length;

  const dueSoonBooks = borrowedBooks.filter((b) => {
    const days = getDaysUntil(b.dueDate);
    return days !== null && days <= 5;
  });
  const nextDue = borrowedBooks.find((b) => Boolean(b.dueDate));

  return (
    <WorkspaceLayout title="Member Dashboard">
      {loading ? (
        <div className="space-y-gutter-lg">
          <div className="h-28 animate-pulse rounded-md bg-light-surface-container" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-32 animate-pulse rounded-md bg-light-surface-container" />
            ))}
          </div>
        </div>
      ) : (
        <>
          {/* Welcome + Quick Actions */}
          <section className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-sm">
            <div>
              <h2 className="font-headline text-headline-lg text-light-primary">
                Welcome back, {firstName}
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant mt-gutter-xs">
                You have {borrowedBooks.length} active{' '}
                {borrowedBooks.length === 1 ? 'loan' : 'loans'}
                {dueSoonBooks.length > 0 ? ` (${dueSoonBooks.length} due soon)` : ''} and{' '}
                {incomingExchanges.length + outgoingExchanges.length} active exchange{' '}
                {incomingExchanges.length + outgoingExchanges.length === 1
                  ? 'proposal'
                  : 'proposals'}
                .
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <Link
                to="/catalogue"
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm min-h-[40px] rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors duration-state-change"
              >
                <Search className="w-4 h-4" aria-hidden="true" />
                <span>Browse Books</span>
              </Link>
              <Link
                to="/donate"
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm min-h-[40px] rounded-DEFAULT bg-light-secondary text-light-on-secondary font-label text-label-md hover:opacity-95 transition-opacity duration-state-change"
              >
                <BookPlus className="w-4 h-4" aria-hidden="true" />
                <span>Donate Book</span>
              </Link>
              <Link
                to="/exchange"
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm min-h-[40px] rounded-DEFAULT border border-light-outline-variant text-light-primary font-label text-label-md hover:bg-light-surface-container-low transition-colors duration-state-change"
              >
                <Repeat className="w-4 h-4" aria-hidden="true" />
                <span>Exchange Book</span>
              </Link>
            </div>
          </section>

          {/* 4 KPI Cards */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
            <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-sm">
              <header className="flex items-center justify-between mb-gutter-sm">
                <h3 className="font-label text-label-md text-light-on-surface-variant">
                  Total Books Borrowed
                </h3>
                <span className="w-9 h-9 rounded-DEFAULT bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center">
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                </span>
              </header>
              <p className="font-headline text-headline-lg text-light-primary tabular-nums">
                {totalBorrowedCount}
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant mt-gutter-xs">
                {borrowedBooks.length} currently checked out
              </p>
            </article>

            <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-sm">
              <header className="flex items-center justify-between mb-gutter-sm">
                <h3 className="font-label text-label-md text-light-on-surface-variant">
                  Books Donated
                </h3>
                <span className="w-9 h-9 rounded-DEFAULT bg-success-container text-on-success-container flex items-center justify-center">
                  <HeartHandshake className="w-4 h-4" aria-hidden="true" />
                </span>
              </header>
              <p className="font-headline text-headline-lg text-light-primary tabular-nums">
                {donatedBooks.length}
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant mt-gutter-xs">
                {approvedDonationsCount} approved for shelves
              </p>
            </article>

            <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-sm">
              <header className="flex items-center justify-between mb-gutter-sm">
                <h3 className="font-label text-label-md text-light-on-surface-variant">
                  Pending Requests
                </h3>
                <span className="w-9 h-9 rounded-DEFAULT bg-warning-container text-on-warning-container flex items-center justify-center">
                  <Clock className="w-4 h-4" aria-hidden="true" />
                </span>
              </header>
              <p className="font-headline text-headline-lg text-light-primary tabular-nums">
                {pendingRequestsCount}
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant mt-gutter-xs">
                {pendingBorrows.length} borrow · {incomingExchanges.length + outgoingExchanges.length} exchange
              </p>
            </article>

            <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-sm">
              <header className="flex items-center justify-between mb-gutter-sm">
                <h3 className="font-label text-label-md text-light-on-surface-variant">
                  Due for Return
                </h3>
                <span className="w-9 h-9 rounded-DEFAULT bg-info-container text-on-info-container flex items-center justify-center">
                  <CalendarClock className="w-4 h-4" aria-hidden="true" />
                </span>
              </header>
              <p className="font-headline text-headline-lg text-light-primary tabular-nums">
                {dueSoonBooks.length}
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant mt-gutter-xs">
                {nextDue?.dueDate
                  ? `Next due: ${formatShortDate(nextDue.dueDate)}`
                  : `${myListings.length} open exchange listings`}
              </p>
            </article>
          </section>

          {/* Main 12-Col Workspace Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
            {/* Left 8 cols */}
            <section className="lg:col-span-8 flex flex-col gap-gutter-lg">
              {/* Active Loans Summary */}
              {borrowedBooks.length > 0 && (
                <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-sm">
                  <div className="flex items-center justify-between mb-gutter-md">
                    <h2 className="font-headline text-headline-sm text-light-primary">
                      Active Borrowed Books
                    </h2>
                    <Link
                      to="/borrowings"
                      className="font-label text-label-md text-light-secondary hover:underline"
                    >
                      Manage in My Books
                    </Link>
                  </div>
                  <div className="divide-y divide-light-outline-variant">
                    {borrowedBooks.slice(0, 3).map((b) => {
                      const bookObj = typeof b.book === 'object' ? b.book : null;
                      const bookTitle = bookObj?.title || 'Library Book';
                      const bookAuthor = bookObj?.author || 'BookBridge Collection';
                      const bookId = bookObj?._id || (typeof b.book === 'string' ? b.book : '');
                      const days = getDaysUntil(b.dueDate);
                      const isOverdue = days !== null && days < 0;
                      const summaryText = `${bookTitle} by ${bookAuthor} | Due: ${formatShortDate(
                        b.dueDate
                      )} | Status: ${b.status}`;
                      return (
                        <div
                          key={b._id}
                          className="py-gutter-sm flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm"
                        >
                          <div>
                            <Link
                              to={`/books/${bookId}`}
                              className="font-title text-title-md text-light-on-surface hover:underline"
                            >
                              {bookTitle}
                            </Link>
                            <p className="font-body text-body-sm text-light-on-surface-variant">
                              {bookAuthor} · Due {formatShortDate(b.dueDate)}
                            </p>
                          </div>
                          <div className="flex items-center gap-gutter-sm">
                            <span
                              className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm ${
                                isOverdue
                                  ? 'bg-light-error-container text-light-on-error-container'
                                  : 'bg-info-container text-on-info-container'
                              }`}
                            >
                              {isOverdue
                                ? 'Overdue'
                                : b.status === 'return_requested'
                                  ? 'Return Pending'
                                  : 'Borrowed'}
                            </span>
                            <CopyButton
                              text={summaryText}
                              label="Loan Info"
                              buttonText="Copy Info"
                              copyKey={`dash-loan-${b._id}`}
                              variant="icon"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Recommended Books */}
              <div>
                <div className="flex items-center justify-between mb-gutter-md">
                  <h2 className="font-headline text-headline-md text-light-primary">
                    Recommended for You
                  </h2>
                  <Link
                    to="/catalogue"
                    className="font-label text-label-md text-light-secondary hover:underline"
                  >
                    View all
                  </Link>
                </div>
                {recommendedBooks.length === 0 ? (
                  <div className="p-gutter-lg rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-center">
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      No available recommendations yet. Explore the catalogue or donate a book to
                      grow the collection.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
                    {recommendedBooks.slice(0, 3).map((book) => (
                      <Link
                        key={book._id}
                        to={`/books/${book._id}`}
                        className="group bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden shadow-sm hover:-translate-y-0.5 transition-all duration-state-change flex flex-col"
                      >
                        <div className="h-44 w-full overflow-hidden">
                          <BookCover
                            src={book.coverImage}
                            title={book.title}
                            author={book.author}
                            category={book.category}
                            className="h-full w-full"
                          />
                        </div>
                        <div className="p-gutter-md flex flex-col gap-gutter-xs">
                          <span className="font-label text-label-sm text-light-secondary truncate">
                            {book.category}
                          </span>
                          <h3 className="font-title text-title-md text-light-on-surface line-clamp-1">
                            {book.title}
                          </h3>
                          <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                            {book.author}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {/* Recently Viewed Books */}
              {recentlyViewed.length > 0 && (
                <div>
                  <h2 className="font-headline text-headline-sm text-light-primary mb-gutter-sm">
                    Recently Viewed Books
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                    {recentlyViewed.map((book) => (
                      <Link
                        key={book._id}
                        to={`/books/${book._id}`}
                        className="flex items-center gap-gutter-md p-gutter-md bg-light-surface-container-lowest border border-light-outline-variant rounded-md hover:bg-light-surface-container-low transition-colors duration-state-change"
                      >
                        <div className="w-12 h-16 rounded-sm overflow-hidden shrink-0">
                          <BookCover
                            src={book.coverImage}
                            title={book.title}
                            author={book.author}
                            category={book.category}
                            className="w-full h-full"
                          />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-title text-title-md text-light-on-surface truncate">
                            {book.title}
                          </h3>
                          <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                            {book.author} · {book.availableCopies > 0 ? 'Available' : 'Checked Out'}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Right 4 cols: Recent Activity */}
            <section className="lg:col-span-4 bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
              <h2 className="font-headline text-headline-sm text-light-primary">Recent Activity</h2>
              {activities.length === 0 ? (
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Your recent borrows, donations, and exchanges will appear here.
                </p>
              ) : (
                <ul className="flex flex-col divide-y divide-light-outline-variant">
                  {activities.slice(0, 6).map((act) => {
                    const isExchange = act.entityType === 'exchange';
                    const isDonation = act.entityType === 'donation';
                    return (
                      <li key={act._id} className="py-gutter-sm flex items-start gap-gutter-sm">
                        <span
                          className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                            isDonation
                              ? 'bg-success-container text-on-success-container'
                              : isExchange
                                ? 'bg-warning-container text-on-warning-container'
                                : 'bg-info-container text-on-info-container'
                          }`}
                        >
                          {isDonation ? (
                            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                          ) : isExchange ? (
                            <Repeat className="w-4 h-4" aria-hidden="true" />
                          ) : (
                            <BookOpen className="w-4 h-4" aria-hidden="true" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="font-body text-body-md text-light-on-surface">
                            {act.summary}
                          </p>
                          <p className="font-body text-body-sm text-light-on-surface-variant">
                            {formatShortDate(act.createdAt)}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </WorkspaceLayout>
  );
}
