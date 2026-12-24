import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, HeartHandshake, UploadCloud } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useNotifications } from '../context/NotificationContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { WorkspaceLayout } from '../layouts/WorkspaceLayout.tsx';
import { api, ApiError } from '../services/api.ts';
import { BOOK_CATEGORIES, BOOK_CONDITIONS, type BookCondition, type Donation } from '../types/index.ts';

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function DonatePage() {
  const { user } = useAuth();
  const { refreshNotifications } = useNotifications();
  const { showToast } = useToast();

  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [isbn, setIsbn] = useState('');
  const [category, setCategory] = useState<string>(BOOK_CATEGORIES[0]);
  const [condition, setCondition] = useState<BookCondition>('Like New');
  const [copies, setCopies] = useState(1);
  const [description, setDescription] = useState('');
  const [donorName, setDonorName] = useState(user?.name || '');
  const [pickupPreference, setPickupPreference] = useState('Drop off at Oakridge Public Library');
  const [coverImage, setCoverImage] = useState('');

  const [donations, setDonations] = useState<Donation[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  useEffect(() => {
    if (user?.name && !donorName) {
      setDonorName(user.name);
    }
  }, [user?.name, donorName]);

  const loadDonations = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.donations.my();
      setDonations(res.donations);
    } catch {
      setDonations([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDonations();
  }, [loadDonations]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmittedSuccess(false);
    try {
      await api.donations.submit({
        title,
        author,
        isbn,
        category,
        condition,
        copies,
        description:
          description.trim() ||
          `Donated by ${donorName || user?.name || 'Community Member'} (${pickupPreference}).`,
        coverImage: coverImage.trim(),
        pickupPreference,
      });
      setTitle('');
      setAuthor('');
      setIsbn('');
      setCopies(1);
      setDescription('');
      setCoverImage('');
      setSubmittedSuccess(true);
      showToast('Donation submitted for staff review!', 'success');
      await Promise.all([loadDonations(), refreshNotifications()]);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to submit donation.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <WorkspaceLayout title="Donate Books">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Donation Form (7 cols) */}
        <section className="lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-sm">
          <h2 className="font-headline text-headline-md text-light-primary">
            Contribute a Book to BookBridge
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant mt-gutter-xs mb-gutter-lg">
            Your donated textbooks and literature are reviewed by library staff before appearing on
            local library branches.
          </p>

          {submittedSuccess && (
            <div className="mb-gutter-md p-gutter-md rounded-DEFAULT bg-success-container text-on-success-container flex items-start gap-gutter-sm">
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-label text-label-md">Donation submitted for review</p>
                <p className="font-body text-body-sm">
                  Your listing is now pending staff approval and added to your donation history.
                </p>
              </div>
            </div>
          )}

          <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-gutter-md">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface">Book Title</span>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Introduction to Algorithms"
                  className="w-full px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-surface border border-light-outline-variant font-body text-body-md focus:border-light-secondary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface">Author</span>
                <input
                  type="text"
                  required
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  placeholder="e.g., Thomas H. Cormen"
                  className="w-full px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-surface border border-light-outline-variant font-body text-body-md focus:border-light-secondary focus:outline-none"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-gutter-md">
              <label className="sm:col-span-2 flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface">ISBN</span>
                <input
                  type="text"
                  required
                  value={isbn}
                  onChange={(e) => setIsbn(e.target.value)}
                  placeholder="978-0262046305"
                  className="w-full px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-surface border border-light-outline-variant font-mono text-mono-sm focus:border-light-secondary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface">Category</span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-gutter-sm py-gutter-sm rounded-DEFAULT bg-light-surface border border-light-outline-variant font-body text-body-md focus:border-light-secondary"
                >
                  {BOOK_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface">
                  Book Condition
                </span>
                <select
                  value={condition}
                  onChange={(e) => setCondition(e.target.value as BookCondition)}
                  className="w-full px-gutter-sm py-gutter-sm rounded-DEFAULT bg-light-surface border border-light-outline-variant font-body text-body-md focus:border-light-secondary"
                >
                  {BOOK_CONDITIONS.map((cond) => (
                    <option key={cond} value={cond}>
                      {cond}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">Description</span>
              <textarea
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief note on edition, markings, or highlights..."
                className="w-full px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-surface border border-light-outline-variant font-body text-body-md focus:border-light-secondary focus:outline-none"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface">Donor Name</span>
                <input
                  type="text"
                  required
                  value={donorName}
                  onChange={(e) => setDonorName(e.target.value)}
                  className="w-full px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-surface border border-light-outline-variant font-body text-body-md focus:border-light-secondary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface">
                  Copies Donated
                </span>
                <input
                  type="number"
                  min={1}
                  max={50}
                  required
                  value={copies}
                  onChange={(e) => setCopies(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-surface border border-light-outline-variant font-body text-body-md tabular-nums focus:border-light-secondary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface">
                  Pickup / Handover
                </span>
                <select
                  value={pickupPreference}
                  onChange={(e) => setPickupPreference(e.target.value)}
                  className="w-full px-gutter-sm py-gutter-sm rounded-DEFAULT bg-light-surface border border-light-outline-variant font-body text-body-md focus:border-light-secondary"
                >
                  <option>Drop off at Oakridge Public Library</option>
                  <option>Drop off at Lincoln High Desk</option>
                  <option>Request Community Volunteer Pickup</option>
                </select>
              </label>
            </div>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">
                Book Cover Image URL (Optional)
              </span>
              <div className="border-2 border-dashed border-light-outline-variant rounded-md p-gutter-md bg-light-surface-container-low flex flex-col gap-gutter-sm">
                <div className="flex items-center gap-gutter-sm text-light-on-surface-variant">
                  <UploadCloud className="w-5 h-5 text-light-secondary shrink-0" aria-hidden="true" />
                  <span className="font-body text-body-sm">
                    Paste a direct HTTPS cover image URL (optional — BookBridge assigns a classic
                    cover if blank).
                  </span>
                </div>
                <input
                  type="url"
                  value={coverImage}
                  onChange={(e) => setCoverImage(e.target.value)}
                  placeholder="https://example.com/book-cover.jpg"
                  className="w-full px-gutter-md py-gutter-sm rounded-DEFAULT bg-light-surface-container-lowest border border-light-outline-variant font-body text-body-md focus:border-light-secondary focus:outline-none"
                />
              </div>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto self-start inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm min-h-[44px] rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change disabled:opacity-60 cursor-pointer"
            >
              <HeartHandshake className="w-4 h-4" aria-hidden="true" />
              <span>{submitting ? 'Submitting...' : 'Submit Donation'}</span>
            </button>
          </form>
        </section>

        {/* Donation Status & History (5 cols) */}
        <section className="lg:col-span-5 flex flex-col gap-gutter-md">
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-sm">
            <h2 className="font-headline text-headline-sm text-light-primary mb-gutter-md">
              Donation Status &amp; History
            </h2>

            {loading ? (
              <div className="space-y-gutter-sm">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-16 animate-pulse rounded-DEFAULT bg-light-surface-container"
                  />
                ))}
              </div>
            ) : donations.length === 0 ? (
              <p className="font-body text-body-md text-light-on-surface-variant">
                You have not submitted any book donations yet. Use the form to donate textbooks or
                reading copies to your local branch.
              </p>
            ) : (
              <div className="flex flex-col gap-gutter-sm">
                {donations.map((don) => {
                  const statusBadge =
                    don.status === 'approved'
                      ? 'bg-success-container text-on-success-container'
                      : don.status === 'rejected'
                        ? 'bg-light-error-container text-light-on-error-container'
                        : 'bg-warning-container text-on-warning-container';
                  const statusLabel =
                    don.status === 'approved'
                      ? 'Approved'
                      : don.status === 'rejected'
                        ? 'Declined'
                        : 'Pending Review';
                  return (
                    <div
                      key={don._id}
                      className="p-gutter-md rounded-DEFAULT bg-light-surface-container-low border border-light-outline-variant flex items-center justify-between gap-gutter-sm"
                    >
                      <div className="min-w-0">
                        <h3 className="font-title text-title-md text-light-on-surface truncate">
                          {don.title}
                        </h3>
                        <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                          {don.copies} {don.copies === 1 ? 'copy' : 'copies'} ·{' '}
                          {don.pickupPreference || 'Library Desk'} · {formatDate(don.createdAt)}
                        </p>
                        {don.reviewNotes && (
                          <p className="font-body text-body-sm text-light-on-surface mt-1">
                            Staff note: {don.reviewNotes}
                          </p>
                        )}
                      </div>
                      <span
                        className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm whitespace-nowrap shrink-0 ${statusBadge}`}
                      >
                        {statusLabel}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </WorkspaceLayout>
  );
}
