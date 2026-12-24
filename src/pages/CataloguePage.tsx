import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LayoutGrid, List, Search, X } from 'lucide-react';
import { BookCover } from '../components/BookCover.tsx';
import { CopyButton } from '../components/CopyButton.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useNotifications } from '../context/NotificationContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { WorkspaceLayout } from '../layouts/WorkspaceLayout.tsx';
import { api, ApiError } from '../services/api.ts';
import { BOOK_CATEGORIES, type Book } from '../types/index.ts';

export function CataloguePage() {
  const { user } = useAuth();
  const { refreshNotifications } = useNotifications();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('All');
  const [availability, setAvailability] = useState('all');
  const [sort, setSort] = useState<'popular' | 'newest' | 'title'>('popular');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Borrow Confirmation Modal
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [pickupNotes, setPickupNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadBooks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.books.list({ q, category, availability, sort });
      setBooks(res.books);
    } catch {
      setBooks([]);
    } finally {
      setLoading(false);
    }
  }, [q, category, availability, sort]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadBooks();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [loadBooks]);

  const handleOpenBorrowModal = (book: Book) => {
    if (!user) {
      showToast('Please sign in to submit a borrow request.', 'info');
      navigate('/login', { state: { from: '/catalogue' } });
      return;
    }
    setSelectedBook(book);
    setPickupNotes('');
  };

  const handleConfirmBorrow = async () => {
    if (!selectedBook) return;
    setSubmitting(true);
    try {
      await api.borrows.request(selectedBook._id, pickupNotes);
      showToast(`Borrow request submitted for "${selectedBook.title}"!`, 'success');
      setSelectedBook(null);
      await refreshNotifications();
      void loadBooks();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to request book.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const resetFilters = () => {
    setQ('');
    setCategory('All');
    setAvailability('all');
    setSort('popular');
  };

  return (
    <WorkspaceLayout title="Explore Books Catalogue">
      {/* Stitch Search & Filter Bar */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md shadow-sm flex flex-col gap-gutter-md">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-md items-center">
          <div className="md:col-span-5 relative flex items-center">
            <span
              aria-hidden="true"
              className="absolute left-gutter-md text-light-on-surface-variant pointer-events-none flex items-center"
            >
              <Search className="w-4 h-4" />
            </span>
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by title, author, or ISBN..."
              className="w-full pl-10 pr-gutter-md py-gutter-sm rounded-DEFAULT bg-light-surface border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-secondary focus:ring-2 focus:ring-light-secondary/20 focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-gutter-sm py-gutter-sm rounded-DEFAULT bg-light-surface border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-secondary"
            >
              <option value="All">All Categories</option>
              {BOOK_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by availability"
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              className="w-full px-gutter-sm py-gutter-sm rounded-DEFAULT bg-light-surface border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-secondary"
            >
              <option value="all">All Availability</option>
              <option value="available">Available</option>
              <option value="unavailable">Borrowed</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Sort books"
              value={sort}
              onChange={(e) => setSort(e.target.value as 'popular' | 'newest' | 'title')}
              className="w-full px-gutter-sm py-gutter-sm rounded-DEFAULT bg-light-surface border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-secondary"
            >
              <option value="popular">Sort: Popularity</option>
              <option value="newest">Sort: Newest</option>
              <option value="title">Sort: Title A–Z</option>
            </select>
          </div>

          <div className="md:col-span-1 flex items-center justify-end gap-gutter-xs">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`p-2 rounded-DEFAULT cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-light-primary text-light-on-primary'
                  : 'border border-light-outline-variant text-light-on-surface-variant hover:text-light-primary'
              }`}
            >
              <LayoutGrid className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              className={`p-2 rounded-DEFAULT cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-light-primary text-light-on-primary'
                  : 'border border-light-outline-variant text-light-on-surface-variant hover:text-light-primary'
              }`}
            >
              <List className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* Results Count */}
      <div className="flex items-center justify-between">
        <p className="font-body text-body-md text-light-on-surface-variant">
          Showing {books.length} {books.length === 1 ? 'book' : 'books'}
        </p>
        {(q || category !== 'All' || availability !== 'all') && (
          <button
            type="button"
            onClick={resetFilters}
            className="font-label text-label-md text-light-secondary hover:underline cursor-pointer"
          >
            Reset Filters
          </button>
        )}
      </div>

      {/* Book Grid / List */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-lg">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-96 animate-pulse rounded-md border border-light-outline-variant bg-light-surface-container-low"
            />
          ))}
        </div>
      ) : books.length === 0 ? (
        <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-xl text-center">
          <h2 className="font-headline text-headline-sm text-light-primary">
            No matching books found
          </h2>
          <p className="mt-gutter-xs font-body text-body-md text-light-on-surface-variant">
            Try clearing your search terms or selecting another category.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-gutter-md px-gutter-lg py-gutter-sm rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container cursor-pointer"
          >
            Clear Filters
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
          {books.map((book) => {
            const isAvailable = book.availableCopies > 0;
            return (
              <article
                key={book._id}
                className="group bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden shadow-sm hover:-translate-y-0.5 hover:shadow-md transition-all duration-state-change flex flex-col h-full"
              >
                <Link
                  to={`/books/${book._id}`}
                  className="block h-56 bg-light-surface-container-low overflow-hidden"
                >
                  <BookCover
                    src={book.coverImage}
                    title={book.title}
                    author={book.author}
                    category={book.category}
                    className="w-full h-full"
                  />
                </Link>

                <div className="p-gutter-md flex-1 flex flex-col gap-gutter-sm">
                  <div className="flex items-center justify-between gap-gutter-xs">
                    <span className="font-label text-label-sm px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container text-light-on-surface-variant truncate max-w-[60%]">
                      {book.category}
                    </span>
                    <span
                      className={`font-label text-label-sm px-gutter-sm py-gutter-xs rounded-full whitespace-nowrap ${
                        isAvailable
                          ? 'bg-success-container text-on-success-container'
                          : 'bg-info-container text-on-info-container'
                      }`}
                    >
                      {isAvailable
                        ? `Available (${book.availableCopies}/${book.totalCopies})`
                        : 'Borrowed'}
                    </span>
                  </div>

                  <h2 className="font-title text-title-md text-light-on-surface line-clamp-2">
                    <Link to={`/books/${book._id}`} className="hover:underline">
                      {book.title}
                    </Link>
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                    {book.author} · {book.condition}
                  </p>

                  <div className="flex items-center justify-between gap-gutter-xs">
                    <span className="font-mono text-mono-sm text-light-on-surface-variant truncate">
                      ISBN {book.isbn}
                    </span>
                    <CopyButton
                      text={book.isbn}
                      label="ISBN"
                      buttonText="Copy"
                      copyKey={`cat-isbn-${book._id}`}
                      variant="icon"
                    />
                  </div>

                  <div className="pt-gutter-sm mt-auto grid grid-cols-2 gap-gutter-sm">
                    <Link
                      to={`/books/${book._id}`}
                      className="inline-flex items-center justify-center px-gutter-md py-gutter-sm rounded-DEFAULT border border-light-outline-variant text-light-primary font-label text-label-md hover:bg-light-surface-container-low transition-colors"
                    >
                      Details
                    </Link>
                    <button
                      type="button"
                      disabled={!isAvailable}
                      onClick={() => handleOpenBorrowModal(book)}
                      className={`inline-flex items-center justify-center px-gutter-md py-gutter-sm rounded-DEFAULT font-label text-label-md transition-colors cursor-pointer ${
                        isAvailable
                          ? 'bg-light-primary text-light-on-primary hover:bg-light-primary-container'
                          : 'bg-light-surface-container text-light-on-surface-variant cursor-not-allowed'
                      }`}
                    >
                      {isAvailable ? 'Request Borrow' : 'Unavailable'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      ) : (
        <section className="flex flex-col gap-gutter-md">
          {books.map((book) => {
            const isAvailable = book.availableCopies > 0;
            return (
              <article
                key={book._id}
                className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md"
              >
                <div className="flex items-center gap-gutter-md min-w-0">
                  <Link
                    to={`/books/${book._id}`}
                    className="w-16 h-22 rounded-sm overflow-hidden shrink-0"
                  >
                    <BookCover
                      src={book.coverImage}
                      title={book.title}
                      author={book.author}
                      category={book.category}
                      className="w-full h-full"
                    />
                  </Link>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-gutter-xs mb-1">
                      <span className="font-label text-label-sm px-gutter-sm py-0.5 rounded-full bg-light-surface-container text-light-on-surface-variant">
                        {book.category}
                      </span>
                      <span
                        className={`font-label text-label-sm px-gutter-sm py-0.5 rounded-full ${
                          isAvailable
                            ? 'bg-success-container text-on-success-container'
                            : 'bg-info-container text-on-info-container'
                        }`}
                      >
                        {isAvailable
                          ? `${book.availableCopies} of ${book.totalCopies} Available`
                          : 'All Copies Borrowed'}
                      </span>
                    </div>
                    <h2 className="font-title text-title-md text-light-on-surface truncate">
                      <Link to={`/books/${book._id}`} className="hover:underline">
                        {book.title}
                      </Link>
                    </h2>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {book.author} · {book.condition} · Shelf: {book.shelfLocation || 'Main Room'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-gutter-sm shrink-0">
                  <CopyButton
                    text={book.isbn}
                    label="ISBN"
                    buttonText="Copy ISBN"
                    copyKey={`cat-list-isbn-${book._id}`}
                    variant="subtle"
                  />
                  <Link
                    to={`/books/${book._id}`}
                    className="px-gutter-md py-gutter-sm rounded-DEFAULT border border-light-outline-variant font-label text-label-md text-light-primary hover:bg-light-surface-container-low"
                  >
                    Details
                  </Link>
                  <button
                    type="button"
                    disabled={!isAvailable}
                    onClick={() => handleOpenBorrowModal(book)}
                    className={`px-gutter-md py-gutter-sm rounded-DEFAULT font-label text-label-md cursor-pointer ${
                      isAvailable
                        ? 'bg-light-primary text-light-on-primary hover:bg-light-primary-container'
                        : 'bg-light-surface-container text-light-on-surface-variant cursor-not-allowed'
                    }`}
                  >
                    Request Borrow
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Stitch Borrow Confirmation Modal */}
      {selectedBook && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-light-primary/40">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="borrow-modal-title"
            className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg shadow-lg flex flex-col gap-gutter-md"
          >
            <div className="flex items-center justify-between">
              <h2 id="borrow-modal-title" className="font-headline text-headline-sm text-light-primary">
                Confirm Borrow Request
              </h2>
              <button
                type="button"
                onClick={() => setSelectedBook(null)}
                aria-label="Close dialog"
                className="p-1 text-light-on-surface-variant hover:text-light-primary cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Request to borrow <strong>{selectedBook.title}</strong> for 14 days from{' '}
              {selectedBook.shelfLocation || 'Oakridge Public Library'}?
            </p>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">
                Pickup Notes (Optional)
              </span>
              <textarea
                rows={2}
                value={pickupNotes}
                onChange={(e) => setPickupNotes(e.target.value)}
                placeholder="Preferred pickup time or branch desk note..."
                className="w-full px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-surface border border-light-outline-variant font-body text-body-md focus:border-light-secondary focus:outline-none"
              />
            </label>
            <div className="flex justify-end gap-gutter-sm pt-gutter-xs">
              <button
                type="button"
                onClick={() => setSelectedBook(null)}
                className="px-gutter-md py-gutter-sm rounded-DEFAULT border border-light-outline-variant text-light-primary font-label text-label-md cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleConfirmBorrow()}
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
