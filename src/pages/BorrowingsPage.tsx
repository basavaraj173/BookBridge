import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { BookCover } from '../components/BookCover.tsx';
import { CopyButton } from '../components/CopyButton.tsx';
import { useNotifications } from '../context/NotificationContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { WorkspaceLayout } from '../layouts/WorkspaceLayout.tsx';
import { api, ApiError } from '../services/api.ts';
import { BOOK_CONDITIONS, type BookCondition, type BorrowRequest, type ReturnRequest } from '../types/index.ts';

function formatDate(iso?: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function BorrowingsPage() {
  const { refreshNotifications } = useNotifications();
  const { showToast } = useToast();

  const [borrows, setBorrows] = useState<BorrowRequest[]>([]);
  const [returns, setReturns] = useState<ReturnRequest[]>([]);
  const [loading, setLoading] = useState(true);

  const [returnTarget, setReturnTarget] = useState<BorrowRequest | null>(null);
  const [returnCondition, setReturnCondition] = useState<BookCondition>('Good');
  const [returnNotes, setReturnNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.borrows.my();
      setBorrows(res.borrows);
      setReturns(res.returns);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleConfirmReturn = async () => {
    if (!returnTarget) return;
    setSubmitting(true);
    try {
      await api.borrows.requestReturn(returnTarget._id, returnCondition, returnNotes);
      showToast('Return request submitted! Drop off at the circulation desk.', 'success');
      setReturnTarget(null);
      setReturnNotes('');
      await Promise.all([loadData(), refreshNotifications()]);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to submit return.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const currentlyBorrowed = borrows.filter(
    (b) => b.status === 'approved' || b.status === 'return_requested'
  );
  const pendingRequests = borrows.filter((b) => b.status === 'pending');
  const history = borrows.filter((b) => b.status === 'returned' || b.status === 'rejected');

  return (
    <WorkspaceLayout title="My Books &amp; Borrowing History">
      {loading ? (
        <div className="space-y-gutter-lg">
          <div className="h-56 animate-pulse rounded-md bg-light-surface-container" />
          <div className="h-44 animate-pulse rounded-md bg-light-surface-container" />
        </div>
      ) : (
        <>
          {/* Section 1: Currently Borrowed */}
          <section className="flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-md text-light-primary">
              Currently Borrowed
            </h2>
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden shadow-sm">
              {currentlyBorrowed.length === 0 ? (
                <div className="p-gutter-xl text-center">
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    You do not have any books checked out right now.
                  </p>
                  <Link
                    to="/catalogue"
                    className="mt-gutter-md inline-flex items-center px-gutter-lg py-gutter-sm rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-md"
                  >
                    Explore Books
                  </Link>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                      <tr>
                        <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                          Book
                        </th>
                        <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                          Borrowing Date
                        </th>
                        <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                          Due Date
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
                      {currentlyBorrowed.map((item) => {
                        const bookObj = typeof item.book === 'object' ? item.book : null;
                        const bookId = bookObj?._id || (typeof item.book === 'string' ? item.book : '');
                        const bookTitle = bookObj?.title || 'Library Book';
                        const bookAuthor = bookObj?.author || '';
                        const isOverdue =
                          item.dueDate && new Date(item.dueDate).getTime() < Date.now();
                        const summaryText = `BookBridge Loan: ${bookTitle} (${bookAuthor}) | Borrowed: ${formatDate(
                          item.borrowedAt || item.createdAt
                        )} | Due: ${formatDate(item.dueDate)}`;
                        return (
                          <tr key={item._id}>
                            <td className="px-gutter-md py-gutter-md">
                              <Link
                                to={`/books/${bookId}`}
                                className="flex items-center gap-gutter-sm group"
                              >
                                <div className="w-10 h-14 rounded-sm overflow-hidden shrink-0">
                                  <BookCover
                                    src={bookObj?.coverImage}
                                    title={bookTitle}
                                    author={bookAuthor}
                                    category={bookObj?.category}
                                    className="w-full h-full"
                                  />
                                </div>
                                <span className="font-title text-title-md text-light-on-surface group-hover:underline">
                                  {bookTitle}
                                </span>
                              </Link>
                            </td>
                            <td className="px-gutter-md py-gutter-md font-body text-body-md text-light-on-surface-variant tabular-nums">
                              {formatDate(item.borrowedAt || item.createdAt)}
                            </td>
                            <td
                              className={`px-gutter-md py-gutter-md font-body text-body-md tabular-nums ${
                                isOverdue ? 'text-light-error font-semibold' : 'text-light-on-surface'
                              }`}
                            >
                              {formatDate(item.dueDate)}
                            </td>
                            <td className="px-gutter-md py-gutter-md">
                              <span
                                className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm whitespace-nowrap ${
                                  isOverdue
                                    ? 'bg-light-error-container text-light-on-error-container'
                                    : item.status === 'return_requested'
                                      ? 'bg-warning-container text-on-warning-container'
                                      : 'bg-info-container text-on-info-container'
                                }`}
                              >
                                {isOverdue
                                  ? 'Overdue'
                                  : item.status === 'return_requested'
                                    ? 'Return Pending'
                                    : 'Borrowed'}
                              </span>
                            </td>
                            <td className="px-gutter-md py-gutter-md text-right">
                              <div className="inline-flex items-center gap-gutter-xs">
                                <CopyButton
                                  text={summaryText}
                                  label="Borrowing Info"
                                  buttonText="Copy"
                                  copyKey={`loan-copy-${item._id}`}
                                  variant="icon"
                                />
                                {item.status === 'approved' ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setReturnTarget(item);
                                      setReturnCondition(bookObj?.condition || 'Good');
                                    }}
                                    className="px-gutter-md py-gutter-xs rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container cursor-pointer whitespace-nowrap"
                                  >
                                    Request Return
                                  </button>
                                ) : (
                                  <span className="font-label text-label-sm text-light-on-surface-variant">
                                    Awaiting Desk Check-in
                                  </span>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>

          {/* Section 2 & 3: Pending Requests & Return Requests */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
            <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
              <h2 className="font-headline text-headline-sm text-light-primary">
                Pending Requests
              </h2>
              {pendingRequests.length === 0 ? (
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  No pending borrow requests.
                </p>
              ) : (
                <div className="flex flex-col gap-gutter-sm">
                  {pendingRequests.map((req) => {
                    const bookObj = typeof req.book === 'object' ? req.book : null;
                    const bookTitle = bookObj?.title || 'Library Book';
                    return (
                      <div
                        key={req._id}
                        className="p-gutter-md rounded-DEFAULT bg-light-surface-container-low border border-light-outline-variant flex items-center justify-between gap-gutter-sm"
                      >
                        <div className="flex items-center gap-gutter-sm min-w-0">
                          <div className="w-10 h-14 rounded-sm overflow-hidden shrink-0">
                            <BookCover
                              src={bookObj?.coverImage}
                              title={bookTitle}
                              author={bookObj?.author || ''}
                              className="w-full h-full"
                            />
                          </div>
                          <div className="min-w-0">
                            <h3 className="font-title text-title-md text-light-on-surface truncate">
                              {bookTitle}
                            </h3>
                            <p className="font-body text-body-sm text-light-on-surface-variant">
                              Requested {formatDate(req.createdAt)}
                            </p>
                          </div>
                        </div>
                        <span className="px-gutter-sm py-gutter-xs rounded-full bg-warning-container text-on-warning-container font-label text-label-sm shrink-0">
                          Pending
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
              <h2 className="font-headline text-headline-sm text-light-primary">Return Requests</h2>
              {returns.length === 0 ? (
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  No return check-ins logged yet.
                </p>
              ) : (
                <div className="flex flex-col gap-gutter-sm">
                  {returns.map((ret) => {
                    const bookObj = typeof ret.book === 'object' ? ret.book : null;
                    const bookTitle = bookObj?.title || 'Library Book';
                    return (
                      <div
                        key={ret._id}
                        className="p-gutter-md rounded-DEFAULT bg-light-surface-container-low border border-light-outline-variant flex items-center justify-between gap-gutter-sm"
                      >
                        <div className="flex items-center gap-gutter-sm min-w-0">
                          <div className="w-10 h-14 rounded-sm overflow-hidden shrink-0">
                            <BookCover
                              src={bookObj?.coverImage}
                              title={bookTitle}
                              author={bookObj?.author || ''}
                              className="w-full h-full"
                            />
                          </div>
                          <div className="min-w-0">
                            <h3 className="font-title text-title-md text-light-on-surface truncate">
                              {bookTitle}
                            </h3>
                            <p className="font-body text-body-sm text-light-on-surface-variant">
                              Condition: {ret.conditionOnReturn} · {formatDate(ret.createdAt)}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm capitalize shrink-0 ${
                            ret.status === 'confirmed'
                              ? 'bg-success-container text-on-success-container'
                              : ret.status === 'rejected'
                                ? 'bg-light-error-container text-light-on-error-container'
                                : 'bg-light-secondary-container text-light-on-secondary-container'
                          }`}
                        >
                          {ret.status}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          {/* Section 4: Borrowing History */}
          <section className="flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-md text-light-primary">
              Borrowing History
            </h2>
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden shadow-sm">
              {history.length === 0 ? (
                <p className="p-gutter-lg font-body text-body-md text-light-on-surface-variant">
                  Completed loans will appear here after books are checked back in.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                      <tr>
                        <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                          Book
                        </th>
                        <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                          Borrowed
                        </th>
                        <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                          Returned
                        </th>
                        <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-light-outline-variant">
                      {history.map((h) => {
                        const bookTitle = typeof h.book === 'object' ? h.book.title : 'Library Book';
                        return (
                          <tr key={h._id}>
                            <td className="px-gutter-md py-gutter-md font-title text-title-md text-light-on-surface">
                              {bookTitle}
                            </td>
                            <td className="px-gutter-md py-gutter-md font-body text-body-md text-light-on-surface-variant tabular-nums">
                              {formatDate(h.borrowedAt || h.createdAt)}
                            </td>
                            <td className="px-gutter-md py-gutter-md font-body text-body-md text-light-on-surface-variant tabular-nums">
                              {formatDate(h.returnedAt)}
                            </td>
                            <td className="px-gutter-md py-gutter-md">
                              <span
                                className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm capitalize ${
                                  h.status === 'returned'
                                    ? 'bg-success-container text-on-success-container'
                                    : 'bg-light-error-container text-light-on-error-container'
                                }`}
                              >
                                {h.status}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        </>
      )}

      {/* Return Confirmation Modal */}
      {returnTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-light-primary/40">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg shadow-lg flex flex-col gap-gutter-md"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-sm text-light-primary">
                Request Book Return
              </h2>
              <button
                type="button"
                onClick={() => setReturnTarget(null)}
                className="p-1 text-light-on-surface-variant hover:text-light-primary cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Schedule return drop-off for{' '}
              <strong>
                {typeof returnTarget.book === 'object' ? returnTarget.book.title : 'this book'}
              </strong>{' '}
              at{' '}
              {(typeof returnTarget.book === 'object' && returnTarget.book.shelfLocation) ||
                'the circulation desk'}
              ?
            </p>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">
                Condition on Return
              </span>
              <select
                value={returnCondition}
                onChange={(e) => setReturnCondition(e.target.value as BookCondition)}
                className="px-gutter-sm py-gutter-sm rounded-DEFAULT bg-light-surface border border-light-outline-variant font-body text-body-md"
              >
                {BOOK_CONDITIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">
                Drop-off Notes (Optional)
              </span>
              <textarea
                rows={2}
                value={returnNotes}
                onChange={(e) => setReturnNotes(e.target.value)}
                placeholder="e.g., Dropping off at Oakridge Desk tomorrow afternoon"
                className="px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-surface border border-light-outline-variant font-body text-body-md"
              />
            </label>
            <div className="flex justify-end gap-gutter-sm">
              <button
                type="button"
                onClick={() => setReturnTarget(null)}
                className="px-gutter-md py-gutter-sm rounded-DEFAULT border border-light-outline-variant text-light-primary font-label text-label-md cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleConfirmReturn()}
                className="px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Submitting...' : 'Confirm Return'}
              </button>
            </div>
          </div>
        </div>
      )}
    </WorkspaceLayout>
  );
}
