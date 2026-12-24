import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookMarked,
  CheckCircle2,
  HeartHandshake,
  Repeat,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { BookCover } from '../components/BookCover.tsx';
import { CopyButton } from '../components/CopyButton.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { MainLayout } from '../layouts/MainLayout.tsx';
import { api } from '../services/api.ts';
import type { Book, PublicStats } from '../types/index.ts';

export function LandingPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [featuredBooks, setFeaturedBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await api.stats.public();
        if (!active) return;
        setStats(res.stats);
        setFeaturedBooks(res.featuredBooks);
      } catch {
        // Banner shows connection state cleanly
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const totalBooksDisplay = stats ? stats.totalBooks.toLocaleString() : '—';
  const totalUsersDisplay = stats ? stats.totalMembers.toLocaleString() : '—';
  const totalDonationsDisplay = stats ? stats.approvedDonations.toLocaleString() : '—';
  const totalExchangesDisplay = stats ? stats.completedExchanges.toLocaleString() : '—';

  return (
    <MainLayout>
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl lg:py-section">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
          <div className="lg:col-span-6 flex flex-col gap-gutter-lg">
            <div className="inline-flex items-center gap-gutter-sm self-start px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span className="font-label text-label-md">
                Digital Public Library &amp; Community Exchange
              </span>
            </div>

            <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-light-primary text-balance">
              Every Book Deserves Another Reader.
            </h1>

            <p className="font-body text-body-lg text-light-on-surface-variant max-w-prose text-pretty">
              Discover free textbooks, literature, and community-donated titles across local schools
              and public branches. Borrow, return, donate, or exchange books with neighbors in a few
              clicks.
            </p>

            <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
              <Link
                to="/catalogue"
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm min-h-[48px] rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change"
              >
                <Search className="w-4 h-4" aria-hidden="true" />
                <span>Explore Books</span>
              </Link>
              <Link
                to="/donate"
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm min-h-[48px] rounded-DEFAULT bg-light-surface-container-lowest text-light-primary border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container-low transition-colors duration-state-change"
              >
                <HeartHandshake className="w-4 h-4 text-light-secondary" aria-hidden="true" />
                <span>Donate a Book</span>
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-gutter-lg pt-gutter-sm text-light-on-surface-variant">
              <div className="flex items-center gap-gutter-xs">
                <CheckCircle2 className="w-4 h-4 text-light-secondary" aria-hidden="true" />
                <span className="font-body text-body-sm">Free for students &amp; schools</span>
              </div>
              <div className="flex items-center gap-gutter-xs">
                <ShieldCheck className="w-4 h-4 text-light-secondary" aria-hidden="true" />
                <span className="font-body text-body-sm">Verified local pickup hubs</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md shadow-sm">
              <img
                src="/assets/stitch/stitch_img_1.png"
                alt="Illustration of stacked hardcover books with a teal bookmark"
                className="w-full h-auto rounded-md object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Dark Navy Statistics Strip */}
      <section className="bg-light-primary text-light-on-primary py-gutter-xl">
        <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-display text-display-md-mobile lg:text-display-md tabular-nums">
                {totalBooksDisplay}
              </span>
              <span className="font-body text-body-md text-light-on-primary-container">
                Total Books in Catalogue
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-display text-display-md-mobile lg:text-display-md tabular-nums">
                {totalUsersDisplay}
              </span>
              <span className="font-body text-body-md text-light-on-primary-container">
                Active Readers &amp; Students
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-display text-display-md-mobile lg:text-display-md tabular-nums">
                {totalDonationsDisplay}
              </span>
              <span className="font-body text-body-md text-light-on-primary-container">
                Community Donations
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-display text-display-md-mobile lg:text-display-md tabular-nums">
                {totalExchangesDisplay}
              </span>
              <span className="font-body text-body-md text-light-on-primary-container">
                Successful Exchanges
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Books Section */}
      <section className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-section">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md mb-gutter-xl">
          <div>
            <h2 className="font-headline text-headline-lg text-light-primary">
              Featured Community Books
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant mt-gutter-xs">
              Ready to borrow at local library desks or swap with verified members.
            </p>
          </div>
          <Link
            to="/catalogue"
            className="inline-flex items-center gap-gutter-xs font-label text-label-lg text-light-secondary hover:underline self-start sm:self-auto"
          >
            <span>Browse full catalogue</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-96 animate-pulse rounded-md border border-light-outline-variant bg-light-surface-container-low"
              />
            ))}
          </div>
        ) : featuredBooks.length === 0 ? (
          <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-xl text-center">
            <h3 className="font-headline text-headline-sm text-light-primary">
              Catalogue awaiting books
            </h3>
            <p className="mt-gutter-xs font-body text-body-md text-light-on-surface-variant max-w-lg mx-auto">
              Once your Supabase database is connected and populated from the Staff Portal or a
              community donation, featured titles appear here automatically.
            </p>
            <div className="mt-gutter-lg flex flex-wrap justify-center gap-gutter-sm">
              <Link
                to="/catalogue"
                className="px-gutter-lg py-gutter-sm rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container"
              >
                Open Catalogue
              </Link>
              <Link
                to="/donate"
                className="px-gutter-lg py-gutter-sm rounded-DEFAULT border border-light-outline-variant text-light-primary font-label text-label-lg hover:bg-light-surface-container-low"
              >
                Donate a Book
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
            {featuredBooks.slice(0, 4).map((book) => {
              const isAvailable = book.availableCopies > 0;
              return (
                <article
                  key={book._id}
                  className="group bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden shadow-sm hover:-translate-y-0.5 hover:shadow-md transition-all duration-state-change flex flex-col h-full"
                >
                  <Link to={`/books/${book._id}`} className="block h-56 bg-light-surface-container-low overflow-hidden">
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
                        {isAvailable ? 'Available' : 'Borrowed'}
                      </span>
                    </div>
                    <h3 className="font-title text-title-md text-light-on-surface line-clamp-2">
                      <Link to={`/books/${book._id}`} className="hover:underline">
                        {book.title}
                      </Link>
                    </h3>
                    <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                      {book.author} · {book.condition}
                    </p>
                    <div className="flex items-center justify-between gap-gutter-xs pt-1">
                      <span className="font-mono text-mono-sm text-light-on-surface-variant truncate">
                        {book.isbn}
                      </span>
                      <CopyButton
                        text={book.isbn}
                        label="ISBN"
                        buttonText="Copy"
                        copyKey={`landing-isbn-${book._id}`}
                        variant="icon"
                      />
                    </div>
                    <div className="pt-gutter-sm mt-auto">
                      <Link
                        to={`/books/${book._id}`}
                        className={`w-full inline-flex items-center justify-center px-gutter-md py-gutter-sm rounded-DEFAULT font-label text-label-md transition-colors duration-state-change ${
                          isAvailable
                            ? 'bg-light-primary text-light-on-primary hover:bg-light-primary-container'
                            : 'border border-light-outline-variant text-light-primary hover:bg-light-surface-container-low'
                        }`}
                      >
                        {isAvailable ? 'View & Borrow' : 'View Details'}
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* How BookBridge Works */}
      <section className="bg-light-surface-container-low border-y border-light-outline-variant py-section">
        <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg">
          <div className="text-center max-w-2xl mx-auto mb-gutter-xl">
            <h2 className="font-headline text-headline-lg text-light-primary">
              How BookBridge Works
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant mt-gutter-xs">
              Three simple steps to keep physical books circulating across classrooms and
              neighborhoods.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-sm">
              <span className="w-11 h-11 rounded-DEFAULT bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center">
                <Search className="w-5 h-5" aria-hidden="true" />
              </span>
              <h3 className="font-headline text-headline-sm text-light-primary">1. Discover</h3>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Search by title, subject, or ISBN across school libraries and verified community
                shelves near you.
              </p>
            </div>

            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-sm">
              <span className="w-11 h-11 rounded-DEFAULT bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center">
                <Repeat className="w-5 h-5" aria-hidden="true" />
              </span>
              <h3 className="font-headline text-headline-sm text-light-primary">2. Share</h3>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Donate outgrown textbooks or list a book on the exchange marketplace to swap directly
                with peers.
              </p>
            </div>

            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-sm">
              <span className="w-11 h-11 rounded-DEFAULT bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center">
                <BookMarked className="w-5 h-5" aria-hidden="true" />
              </span>
              <h3 className="font-headline text-headline-sm text-light-primary">3. Read</h3>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Pick up at your local library desk, track due dates in My Books, and return when you
                finish.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Community Impact Section */}
      <section id="about" className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-section">
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
          <div className="lg:col-span-7 flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-lg text-light-primary">
              Built for Schools, Libraries &amp; Neighborhoods
            </h2>
            <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
              Students, school librarians, and neighborhood readers use BookBridge to reduce
              textbook costs and keep donated books circulating rather than sitting in storage boxes.
              Every borrowed and swapped copy expands open educational access across the community.
            </p>
            <div className="flex flex-wrap gap-gutter-md pt-gutter-xs">
              <Link
                to={user ? '/dashboard' : '/signup'}
                className="inline-flex items-center justify-center px-gutter-lg py-gutter-sm min-h-[44px] rounded-DEFAULT bg-light-secondary text-light-on-secondary font-label text-label-lg hover:opacity-95 transition-opacity duration-state-change"
              >
                {user ? 'Open Member Dashboard' : 'Join BookBridge Free'}
              </Link>
              <Link
                to="/catalogue"
                className="inline-flex items-center justify-center px-gutter-lg py-gutter-sm min-h-[44px] rounded-DEFAULT border border-light-outline-variant text-light-primary font-label text-label-lg hover:bg-light-surface-container-low transition-colors duration-state-change"
              >
                Browse Community Catalogue
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-gutter-md">
            <div className="p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant">
              <p className="font-headline text-headline-md text-light-primary tabular-nums">
                {stats ? stats.availableCopies.toLocaleString() : '—'}
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant mt-gutter-xs">
                Copies Ready on Shelves
              </p>
            </div>
            <div className="p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant">
              <p className="font-headline text-headline-md text-light-primary tabular-nums">
                {stats ? stats.activeBorrows.toLocaleString() : '—'}
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant mt-gutter-xs">
                Active Community Loans
              </p>
            </div>
            <div className="p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant">
              <p className="font-headline text-headline-md text-light-primary tabular-nums">
                {stats ? stats.availableExchangeListings.toLocaleString() : '—'}
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant mt-gutter-xs">
                Open Exchange Offers
              </p>
            </div>
            <div className="p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant">
              <p className="font-headline text-headline-md text-light-primary tabular-nums">
                14 Days
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant mt-gutter-xs">
                Standard Lending Period
              </p>
            </div>
          </div>
        </div>
      </section>
    </MainLayout>
  );
}
