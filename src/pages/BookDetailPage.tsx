import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BookOpen, CheckCircle2, Repeat, X } from 'lucide-react';
import { BookCover } from '../components/BookCover.tsx';
import { CopyButton } from '../components/CopyButton.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useNotifications } from '../context/NotificationContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { WorkspaceLayout } from '../layouts/WorkspaceLayout.tsx';
import { api, ApiError } from '../services/api.ts';
import type { Book } from '../types/index.ts';

export function BookDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { refreshNotifications } = useNotifications();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [book, setBook] = useState<Book | null>(null);
  const [userBorrowStatus, setUserBorrowStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [borrowOpen, setBorrowOpen] = useState(false);
  const [pickupNotes, setPickupNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [actionMessage, setActionMessage] = useState('');

  const loadBook = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.books.getById(id);
      setBook(res.book);
      setUserBorrowStatus(res.userBorrowStatus);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load book details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadBook();
  }, [loadBook]);

  const handleBorrowSubmit = async () => {
    if (!book) return;
    setSubmitting(true);
    try {
      await api.borrows.request(book._id, pickupNotes);
      setBorrowOpen(false);
      setPickupNotes('');
      setActionMessage(
        `Borrow request submitted for "${book.title}"! Library staff will notify you when it is ready at ${
          book.shelfLocation || 'the circulation desk'
        }.`
      );
      showToast('Borrow request submitted!', 'success');
      await Promise.all([loadBook(), refreshNotifications()]);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to submit request.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <WorkspaceLayout
        title="Book Details"
        backTo={{ label: 'Back to Explore Books', to: '/catalogue' }}
      >
        <div className="h-96 animate-pulse rounded-lg border border-light-outline-variant bg-light-surface-container-low" />
      </WorkspaceLayout>
    );
  }

  if (error || !book) {
    return (
      <WorkspaceLayout
        title="Book Details"
        backTo={{ label: 'Back to Explore Books', to: '/catalogue' }}
      >
        <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-xl text-center">
          <h2 className="font-headline text-headline-md text-light-primary">
            {error || 'Book not found'}
          </h2>
          <Link
            to="/catalogue"
            className="mt-gutter-md inline-flex items-center px-gutter-lg py-gutter-sm rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-md"
          >
            Browse Catalogue
          </Link>
        </div>
      </WorkspaceLayout>
    );
  }

  const isAvailable = book.availableCopies > 0;
  const bookUrl = `${window.location.origin}/books/${book._id}`;
  const formattedDetails = `${book.title} by ${book.author} | ISBN: ${book.isbn} | Category: ${book.category} | Condition: ${book.condition} | Available: ${book.availableCopies}/${book.totalCopies}`;

  return (
    <WorkspaceLayout
      title={book.title}
      backTo={{ label: 'Back to Explore Books', to: '/catalogue' }}
      headerRight={
        <div className="hidden md:flex items-center gap-gutter-xs">
          <span className="font-mono text-mono-sm text-light-on-surface-variant">
            ISBN {book.isbn}
          </span>
          <CopyButton
            text={book.isbn}
            label="ISBN"
            buttonText="Copy"
            copyKey={`detail-isbn-${book._id}`}
            variant="icon"
          />
        </div>
      }
    >
      <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg sm:p-gutter-xl shadow-sm grid grid-cols-1 md:grid-cols-12 gap-gutter-xl">
        {/* Left Cover */}
        <div className="md:col-span-4 flex flex-col gap-gutter-md">
          <div className="rounded-md overflow-hidden border border-light-outline-variant bg-light-surface-container-low aspect-[3/4]">
            <BookCover
              src={book.coverImage}
              title={book.title}
              author={book.author}
              category={book.category}
              className="w-full h-full"
            />
          </div>
          <div className="flex flex-wrap gap-gutter-xs">
            <CopyButton
              text={bookUrl}
              label="Book Link"
              buttonText="Copy Share URL"
              copyKey={`detail-url-${book._id}`}
              variant="subtle"
              className="flex-1"
            />
            <CopyButton
              text={formattedDetails}
              label="Book Details"
              buttonText="Copy Details"
              copyKey={`detail-summary-${book._id}`}
              variant="subtle"
              className="flex-1"
            />
          </div>
        </div>

        {/* Right Info */}
        <div className="md:col-span-8 flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <span className="px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container text-light-on-surface-variant font-label text-label-sm">
              {book.category}
            </span>
            <span
              className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm ${
                isAvailable
                  ? 'bg-success-container text-on-success-container'
                  : 'bg-info-container text-on-info-container'
              }`}
            >
              {isAvailable
                ? `Available Now (${book.availableCopies} of ${book.totalCopies})`
                : 'Currently Borrowed'}
            </span>
            {userBorrowStatus && (
              <span className="px-gutter-sm py-gutter-xs rounded-full bg-warning-container text-on-warning-container font-label text-label-sm capitalize">
                Your Status: {userBorrowStatus.replace('_', ' ')}
              </span>
            )}
          </div>

          <div>
            <h1 className="font-display text-display-md-mobile sm:text-display-md text-light-primary">
              {book.title}
            </h1>
            <p className="font-title text-title-md text-light-on-surface-variant mt-gutter-xs">
              by {book.author}
            </p>
          </div>

          <p className="font-body text-body-lg text-light-on-surface text-pretty">
            {book.description}
          </p>

          <dl className="grid grid-cols-2 sm:grid-cols-3 gap-gutter-md py-gutter-md border-y border-light-outline-variant">
            <div>
              <dt className="font-label text-label-sm text-light-on-surface-variant">Publisher</dt>
              <dd className="font-body text-body-md text-light-on-surface mt-0.5">
                {book.publisher || 'Community Edition'}
              </dd>
            </div>
            <div>
              <dt className="font-label text-label-sm text-light-on-surface-variant">
                Publication Year
              </dt>
              <dd className="font-body text-body-md text-light-on-surface tabular-nums mt-0.5">
                {book.publicationYear || 'Standard Edition'}
              </dd>
            </div>
            <div>
              <dt className="font-label text-label-sm text-light-on-surface-variant">
                Book Condition
              </dt>
              <dd className="font-body text-body-md text-light-on-surface mt-0.5">
                {book.condition}
              </dd>
            </div>
            <div>
              <dt className="font-label text-label-sm text-light-on-surface-variant">ISBN</dt>
              <dd className="font-mono text-mono-sm text-light-on-surface mt-0.5">{book.isbn}</dd>
            </div>
            <div className="col-span-2">
              <dt className="font-label text-label-sm text-light-on-surface-variant">
                Owner / Library Branch
              </dt>
              <dd className="font-body text-body-md text-light-on-surface mt-0.5">
                {book.shelfLocation || 'Main Reading Room'}
                {book.donatedBy ? ` (Donated by ${book.donatedBy.name})` : ''}
              </dd>
            </div>
          </dl>

          {actionMessage && (
            <div className="p-gutter-md rounded-DEFAULT bg-success-container text-on-success-container flex items-center gap-gutter-sm">
              <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span className="font-label text-label-md">{actionMessage}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
            <button
              type="button"
              disabled={!isAvailable || Boolean(userBorrowStatus)}
              onClick={() => {
                if (!user) {
                  navigate('/login', { state: { from: `/books/${book._id}` } });
                  return;
                }
                setBorrowOpen(true);
              }}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm min-h-12 rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change disabled:opacity-50 cursor-pointer"
            >
              <BookOpen className="w-4 h-4" aria-hidden="true" />
              <span>
                {userBorrowStatus
                  ? `Request ${userBorrowStatus.replace('_', ' ')}`
                  : isAvailable
                    ? 'Borrow Request'
                    : 'All Copies Borrowed'}
              </span>
            </button>

            <Link
              to="/exchange"
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm min-h-12 rounded-DEFAULT bg-light-secondary text-light-on-secondary font-label text-label-lg hover:opacity-95 transition-opacity duration-state-change"
            >
              <Repeat className="w-4 h-4" aria-hidden="true" />
              <span>Exchange Request</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Borrow Request Modal */}
      {borrowOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-light-primary/40">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg shadow-lg flex flex-col gap-gutter-md"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-sm text-light-primary">
                Confirm Borrow Request
              </h2>
              <button
                type="button"
                onClick={() => setBorrowOpen(false)}
                aria-label="Close dialog"
                className="p-1 text-light-on-surface-variant hover:text-light-primary cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Request to borrow <strong>{book.title}</strong> for 14 days from{' '}
              {book.shelfLocation || 'the library desk'}?
            </p>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">
                Pickup Notes (Optional)
              </span>
              <textarea
                rows={2}
                value={pickupNotes}
                onChange={(e) => setPickupNotes(e.target.value)}
                placeholder="Preferred pickup day or branch desk note..."
                className="w-full px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-surface border border-light-outline-variant font-body text-body-md focus:border-light-secondary focus:outline-none"
              />
            </label>
            <div className="flex justify-end gap-gutter-sm">
              <button
                type="button"
                onClick={() => setBorrowOpen(false)}
                className="px-gutter-md py-gutter-sm rounded-DEFAULT border border-light-outline-variant text-light-primary font-label text-label-md cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleBorrowSubmit()}
                className="px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Submitting...' : 'Confirm Borrow'}
              </button>
            </div>
          </div>
        </div>
      )}
    </WorkspaceLayout>
  );
}
