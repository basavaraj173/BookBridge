import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Trash2, X } from 'lucide-react';
import { BookCover } from '../components/BookCover.tsx';
import { CopyButton } from '../components/CopyButton.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useNotifications } from '../context/NotificationContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { WorkspaceLayout } from '../layouts/WorkspaceLayout.tsx';
import { api, ApiError } from '../services/api.ts';
import {
  BOOK_CATEGORIES,
  BOOK_CONDITIONS,
  type BookCondition,
  type ExchangeListing,
  type ExchangeRequest,
} from '../types/index.ts';

export function ExchangePage() {
  const { user } = useAuth();
  const { refreshNotifications } = useNotifications();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [listings, setListings] = useState<ExchangeListing[]>([]);
  const [myListings, setMyListings] = useState<ExchangeListing[]>([]);
  const [incoming, setIncoming] = useState<ExchangeRequest[]>([]);
  const [outgoing, setOutgoing] = useState<ExchangeRequest[]>([]);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState('');
  const [category, setCategory] = useState('All');

  // New Listing Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [offeredTitle, setOfferedTitle] = useState('');
  const [offeredAuthor, setOfferedAuthor] = useState('');
  const [offeredIsbn, setOfferedIsbn] = useState('');
  const [offeredCategory, setOfferedCategory] = useState<string>(BOOK_CATEGORIES[0]);
  const [offeredCondition, setOfferedCondition] = useState<BookCondition>('Good');
  const [offeredDescription, setOfferedDescription] = useState('');
  const [wantedBookTitle, setWantedBookTitle] = useState('');
  const [locationNote, setLocationNote] = useState('Central Library Exchange Desk');
  const [creating, setCreating] = useState(false);

  // Propose Swap Modal
  const [proposeListing, setProposeListing] = useState<ExchangeListing | null>(null);
  const [proposedTitle, setProposedTitle] = useState('');
  const [proposedAuthor, setProposedAuthor] = useState('');
  const [proposedIsbn, setProposedIsbn] = useState('');
  const [proposedCondition, setProposedCondition] = useState<BookCondition>('Good');
  const [proposedNotes, setProposedNotes] = useState('');
  const [proposing, setProposing] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const pubRes = await api.exchanges.listings({ q, category });
      setListings(pubRes.listings);
      if (user) {
        const myRes = await api.exchanges.my();
        setMyListings(myRes.myListings);
        setIncoming(myRes.incomingRequests);
        setOutgoing(myRes.outgoingRequests);
      } else {
        setMyListings([]);
        setIncoming([]);
        setOutgoing([]);
      }
    } catch {
      setListings([]);
    } finally {
      setLoading(false);
    }
  }, [q, category, user]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadData();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  const handleCreateListing = async (e: FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await api.exchanges.createListing({
        offeredBookTitle: offeredTitle,
        offeredAuthor,
        offeredIsbn,
        offeredCategory,
        offeredCondition,
        offeredDescription,
        wantedBookTitle: wantedBookTitle || 'Open to any equivalent title',
        location: locationNote,
      });
      setCreateOpen(false);
      setOfferedTitle('');
      setOfferedAuthor('');
      setOfferedIsbn('');
      setOfferedDescription('');
      setWantedBookTitle('');
      showToast('Exchange listing published!', 'success');
      await Promise.all([loadData(), refreshNotifications()]);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to create listing.', 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleRemoveListing = async (id: string) => {
    try {
      await api.exchanges.removeListing(id);
      showToast('Exchange listing removed.', 'info');
      void loadData();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to remove listing.', 'error');
    }
  };

  const handleOpenPropose = (listing: ExchangeListing) => {
    if (!user) {
      showToast('Please sign in to propose a book exchange.', 'info');
      navigate('/login', { state: { from: '/exchange' } });
      return;
    }
    setProposeListing(listing);
    setProposedTitle('');
    setProposedAuthor('');
    setProposedIsbn('');
    setProposedNotes('');
  };

  const handleSubmitProposal = async (e: FormEvent) => {
    e.preventDefault();
    if (!proposeListing) return;
    setProposing(true);
    try {
      await api.exchanges.createRequest({
        listingId: proposeListing._id,
        proposedBookTitle: proposedTitle,
        proposedAuthor,
        proposedIsbn,
        proposedCondition,
        proposedNotes,
      });
      setProposeListing(null);
      showToast('Exchange proposal sent!', 'success');
      await Promise.all([loadData(), refreshNotifications()]);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to send proposal.', 'error');
    } finally {
      setProposing(false);
    }
  };

  const handleRespond = async (id: string, action: 'accepted' | 'rejected' | 'completed') => {
    try {
      await api.exchanges.respondRequest(id, action);
      showToast(`Exchange proposal ${action}.`, 'success');
      await Promise.all([loadData(), refreshNotifications()]);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to update exchange.', 'error');
    }
  };

  const allProposals = [
    ...incoming.map((r) => ({ ...r, direction: 'incoming' as const })),
    ...outgoing.map((r) => ({ ...r, direction: 'outgoing' as const })),
  ];

  return (
    <WorkspaceLayout
      title="Book Exchange Marketplace"
      headerRight={
        <button
          type="button"
          onClick={() => {
            if (!user) {
              navigate('/login', { state: { from: '/exchange' } });
              return;
            }
            setCreateOpen(true);
          }}
          className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm min-h-[40px] rounded-DEFAULT bg-light-secondary text-light-on-secondary font-label text-label-md hover:opacity-95 cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>New Exchange Listing</span>
        </button>
      }
    >
      {/* Filters */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md shadow-sm grid grid-cols-1 md:grid-cols-12 gap-gutter-md items-center">
        <div className="md:col-span-8 relative flex items-center">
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
            placeholder="Search offered or wanted books..."
            className="w-full pl-10 pr-gutter-md py-gutter-sm rounded-DEFAULT bg-light-surface border border-light-outline-variant font-body text-body-md focus:border-light-secondary focus:outline-none"
          />
        </div>
        <div className="md:col-span-4">
          <select
            aria-label="Filter exchange category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full px-gutter-sm py-gutter-sm rounded-DEFAULT bg-light-surface border border-light-outline-variant font-body text-body-md focus:border-light-secondary"
          >
            <option value="All">All Categories</option>
            {BOOK_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Books Available for Exchange */}
      <section className="flex flex-col gap-gutter-md">
        <div>
          <h2 className="font-headline text-headline-md text-light-primary">
            Books Available for Exchange
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Swap directly with verified students and local readers.
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-80 animate-pulse rounded-md border border-light-outline-variant bg-light-surface-container-low"
              />
            ))}
          </div>
        ) : listings.length === 0 ? (
          <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-xl text-center">
            <h3 className="font-headline text-headline-sm text-light-primary">
              No exchange listings match your filter
            </h3>
            <p className="mt-gutter-xs font-body text-body-md text-light-on-surface-variant">
              Be the first to offer a book to swap with community readers.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
            {listings.map((listing) => {
              const ownerObj = typeof listing.owner === 'object' ? listing.owner : null;
              const ownerId = ownerObj?._id || (typeof listing.owner === 'string' ? listing.owner : '');
              const ownerName = ownerObj?.name || 'Member';
              const isOwn = Boolean(user && ownerId === user._id);
              const statusBadge =
                listing.status === 'available'
                  ? 'bg-success-container text-on-success-container'
                  : listing.status === 'pending_swap'
                    ? 'bg-warning-container text-on-warning-container'
                    : 'bg-info-container text-on-info-container';
              const statusText =
                listing.status === 'available'
                  ? 'Open to Swap'
                  : listing.status === 'pending_swap'
                    ? 'Pending Swap'
                    : 'Completed';

              return (
                <article
                  key={listing._id}
                  className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden shadow-sm flex flex-col"
                >
                  <div className="h-44 w-full overflow-hidden">
                    <BookCover
                      src={listing.offeredCoverImage}
                      title={listing.offeredBookTitle}
                      author={listing.offeredAuthor}
                      category={listing.offeredCategory}
                      className="w-full h-full"
                    />
                  </div>
                  <div className="p-gutter-md flex-1 flex flex-col gap-gutter-sm">
                    <div className="flex items-center justify-between gap-gutter-xs">
                      <span className="font-label text-label-sm text-light-on-surface-variant truncate">
                        Owner: {ownerName}
                      </span>
                      <span
                        className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm whitespace-nowrap ${statusBadge}`}
                      >
                        {statusText}
                      </span>
                    </div>
                    <h3 className="font-title text-title-md text-light-on-surface">
                      {listing.offeredBookTitle}
                    </h3>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {listing.offeredAuthor} · {listing.offeredCondition}
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      <strong>Looking for:</strong> {listing.wantedBookTitle}
                    </p>

                    <div className="pt-gutter-sm mt-auto flex items-center gap-gutter-sm">
                      <CopyButton
                        text={`Exchange: ${listing.offeredBookTitle} (${listing.offeredCondition}) | Seeking: ${listing.wantedBookTitle} | Location: ${listing.location}`}
                        label="Exchange Info"
                        buttonText="Copy"
                        copyKey={`ex-${listing._id}`}
                        variant="subtle"
                      />
                      {isOwn ? (
                        <span className="flex-1 text-center px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-surface-container text-light-on-surface-variant font-label text-label-md">
                          Your Listing
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={listing.status !== 'available'}
                          onClick={() => handleOpenPropose(listing)}
                          className="flex-1 px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-secondary text-light-on-secondary font-label text-label-md hover:opacity-95 disabled:opacity-50 cursor-pointer"
                        >
                          Request Exchange
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* My Exchange Listings + Pending & Completed Exchanges */}
      {user && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-sm text-light-primary">
              My Exchange Listings
            </h2>
            {myListings.length === 0 ? (
              <p className="font-body text-body-sm text-light-on-surface-variant">
                You haven&apos;t posted any books for exchange yet.
              </p>
            ) : (
              <div className="flex flex-col gap-gutter-sm">
                {myListings.map((ml) => (
                  <div
                    key={ml._id}
                    className="p-gutter-md rounded-DEFAULT bg-light-surface-container-low border border-light-outline-variant flex items-center justify-between gap-gutter-md"
                  >
                    <div className="flex items-center gap-gutter-md min-w-0">
                      <div className="w-12 h-16 rounded-sm overflow-hidden shrink-0">
                        <BookCover
                          src={ml.offeredCoverImage}
                          title={ml.offeredBookTitle}
                          author={ml.offeredAuthor}
                          category={ml.offeredCategory}
                          className="w-full h-full"
                        />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-title text-title-md text-light-on-surface truncate">
                          {ml.offeredBookTitle}
                        </h3>
                        <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                          Seeking: {ml.wantedBookTitle}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-gutter-xs shrink-0">
                      <span className="px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container font-label text-label-sm capitalize">
                        {ml.status.replace('_', ' ')}
                      </span>
                      {ml.status !== 'completed' && (
                        <button
                          type="button"
                          onClick={() => void handleRemoveListing(ml._id)}
                          title="Remove listing"
                          aria-label="Remove listing"
                          className="p-1.5 rounded-DEFAULT text-light-on-surface-variant hover:text-light-error hover:bg-light-error-container cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-sm text-light-primary">
              Incoming &amp; Outgoing Proposals
            </h2>
            {allProposals.length === 0 ? (
              <p className="font-body text-body-sm text-light-on-surface-variant">
                No exchange proposals yet.
              </p>
            ) : (
              <div className="flex flex-col gap-gutter-sm">
                {allProposals.map((req) => {
                  const offeredTitle =
                    typeof req.listing === 'object' ? req.listing.offeredBookTitle : 'Book';
                  const requesterName =
                    typeof req.requester === 'object' ? req.requester.name : 'Member';
                  const ownerName = typeof req.owner === 'object' ? req.owner.name : 'Owner';
                  return (
                    <div
                      key={req._id}
                      className="p-gutter-md rounded-DEFAULT bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-sm"
                    >
                      <div className="flex items-start justify-between gap-gutter-sm">
                        <div className="min-w-0">
                          <h3 className="font-title text-title-md text-light-on-surface">
                            {offeredTitle} ↔ {req.proposedBookTitle}
                          </h3>
                          <p className="font-body text-body-sm text-light-on-surface-variant">
                            {req.direction === 'incoming'
                              ? `From ${requesterName}`
                              : `To ${ownerName}`}{' '}
                            · {req.proposedCondition}
                          </p>
                        </div>
                      <span
                        className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm capitalize shrink-0 ${
                          req.status === 'completed'
                            ? 'bg-success-container text-on-success-container'
                            : req.status === 'accepted'
                              ? 'bg-info-container text-on-info-container'
                              : req.status === 'rejected'
                                ? 'bg-light-error-container text-light-on-error-container'
                                : 'bg-warning-container text-on-warning-container'
                        }`}
                      >
                        {req.status}
                      </span>
                    </div>

                    {req.direction === 'incoming' && req.status === 'pending' && (
                      <div className="flex gap-gutter-xs">
                        <button
                          type="button"
                          onClick={() => void handleRespond(req._id, 'accepted')}
                          className="px-gutter-md py-gutter-xs rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-sm cursor-pointer"
                        >
                          Accept Swap
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleRespond(req._id, 'rejected')}
                          className="px-gutter-md py-gutter-xs rounded-DEFAULT border border-light-outline-variant text-light-on-surface font-label text-label-sm cursor-pointer"
                        >
                          Decline
                        </button>
                      </div>
                    )}

                    {req.status === 'accepted' && (
                      <div>
                        <button
                          type="button"
                          onClick={() => void handleRespond(req._id, 'completed')}
                          className="px-gutter-md py-gutter-xs rounded-DEFAULT bg-light-secondary text-light-on-secondary font-label text-label-sm cursor-pointer"
                        >
                          Mark Handover Completed
                        </button>
                      </div>
                    )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Create New Exchange Listing Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-light-primary/40">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg shadow-lg flex flex-col gap-gutter-md"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-sm text-light-primary">
                New Exchange Listing
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-1 text-light-on-surface-variant hover:text-light-primary cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => void handleCreateListing(e)}
              className="flex flex-col gap-gutter-md"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md">Your Book Title</span>
                  <input
                    type="text"
                    required
                    value={offeredTitle}
                    onChange={(e) => setOfferedTitle(e.target.value)}
                    placeholder="e.g., Atomic Habits"
                    className="px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-surface border border-light-outline-variant font-body text-body-md"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md">Author</span>
                  <input
                    type="text"
                    required
                    value={offeredAuthor}
                    onChange={(e) => setOfferedAuthor(e.target.value)}
                    placeholder="e.g., James Clear"
                    className="px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-surface border border-light-outline-variant font-body text-body-md"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md">Category</span>
                  <select
                    value={offeredCategory}
                    onChange={(e) => setOfferedCategory(e.target.value)}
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
                    value={offeredCondition}
                    onChange={(e) => setOfferedCondition(e.target.value as BookCondition)}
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
                  <span className="font-label text-label-md">ISBN (Optional)</span>
                  <input
                    type="text"
                    value={offeredIsbn}
                    onChange={(e) => setOfferedIsbn(e.target.value)}
                    placeholder="978-..."
                    className="px-gutter-sm py-gutter-sm rounded-DEFAULT bg-light-surface border border-light-outline-variant font-mono text-mono-sm"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md">What are you looking for?</span>
                <input
                  type="text"
                  value={wantedBookTitle}
                  onChange={(e) => setWantedBookTitle(e.target.value)}
                  placeholder="e.g., Design Patterns or World History"
                  className="px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-surface border border-light-outline-variant font-body text-body-md"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md">Description</span>
                <textarea
                  rows={2}
                  required
                  value={offeredDescription}
                  onChange={(e) => setOfferedDescription(e.target.value)}
                  placeholder="Edition, notes, or meetup preference..."
                  className="px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-surface border border-light-outline-variant font-body text-body-md"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md">Preferred Exchange Desk</span>
                <input
                  type="text"
                  value={locationNote}
                  onChange={(e) => setLocationNote(e.target.value)}
                  className="px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-surface border border-light-outline-variant font-body text-body-md"
                />
              </label>

              <div className="flex justify-end gap-gutter-sm pt-gutter-xs">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-gutter-md py-gutter-sm rounded-DEFAULT border border-light-outline-variant text-light-primary font-label text-label-md cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-secondary text-light-on-secondary font-label text-label-md disabled:opacity-60 cursor-pointer"
                >
                  {creating ? 'Publishing...' : 'Publish Listing'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Propose Book Exchange Modal */}
      {proposeListing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-light-primary/40">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg shadow-lg flex flex-col gap-gutter-md"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-sm text-light-primary">
                Propose Book Exchange
              </h2>
              <button
                type="button"
                onClick={() => setProposeListing(null)}
                className="p-1 text-light-on-surface-variant hover:text-light-primary cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Offering a book in exchange for <strong>{proposeListing.offeredBookTitle}</strong> (
              {(typeof proposeListing.owner === 'object' && proposeListing.owner?.name) || 'Owner'}).
            </p>
            <form
              onSubmit={(e) => void handleSubmitProposal(e)}
              className="flex flex-col gap-gutter-md"
            >
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md">Your Book Title to Offer</span>
                <input
                  type="text"
                  required
                  value={proposedTitle}
                  onChange={(e) => setProposedTitle(e.target.value)}
                  placeholder="e.g., Clean Code"
                  className="px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-surface border border-light-outline-variant font-body text-body-md"
                />
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md">Author</span>
                  <input
                    type="text"
                    required
                    value={proposedAuthor}
                    onChange={(e) => setProposedAuthor(e.target.value)}
                    placeholder="Robert C. Martin"
                    className="px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-surface border border-light-outline-variant font-body text-body-md"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md">Condition</span>
                  <select
                    value={proposedCondition}
                    onChange={(e) => setProposedCondition(e.target.value as BookCondition)}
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
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md">Notes (Optional)</span>
                <textarea
                  rows={2}
                  value={proposedNotes}
                  onChange={(e) => setProposedNotes(e.target.value)}
                  placeholder="Suggest a handover desk or time..."
                  className="px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-surface border border-light-outline-variant font-body text-body-md"
                />
              </label>
              <div className="flex justify-end gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => setProposeListing(null)}
                  className="px-gutter-md py-gutter-sm rounded-DEFAULT border border-light-outline-variant text-light-primary font-label text-label-md cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={proposing}
                  className="px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-secondary text-light-on-secondary font-label text-label-md disabled:opacity-60 cursor-pointer"
                >
                  {proposing ? 'Sending...' : 'Send Proposal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </WorkspaceLayout>
  );
}
