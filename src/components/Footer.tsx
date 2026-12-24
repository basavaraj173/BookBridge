import { Link } from 'react-router-dom';
import { BookOpen } from 'lucide-react';

export function Footer() {
  return (
    <footer className="bg-light-primary text-light-on-primary border-t border-light-primary-container">
      <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-gutter-xl">
          <div className="md:col-span-2 flex flex-col gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <BookOpen className="w-5 h-5" aria-hidden="true" />
              <span className="font-headline text-headline-sm">BookBridge</span>
            </div>
            <p className="font-body text-body-sm text-light-on-primary-container max-w-sm">
              Digital Public Library &amp; Book Exchange System connecting students, schools, and
              community readers.
            </p>
          </div>

          <div>
            <h3 className="font-label text-label-md mb-gutter-sm">Platform</h3>
            <ul className="flex flex-col gap-gutter-xs font-body text-body-sm text-light-on-primary-container">
              <li>
                <Link to="/catalogue" className="hover:underline">
                  Explore Books
                </Link>
              </li>
              <li>
                <Link to="/donate" className="hover:underline">
                  Donate Books
                </Link>
              </li>
              <li>
                <Link to="/exchange" className="hover:underline">
                  Book Exchange
                </Link>
              </li>
              <li>
                <Link to="/admin" className="hover:underline">
                  Library Staff Portal
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-label text-label-md mb-gutter-sm">Contact</h3>
            <ul className="flex flex-col gap-gutter-xs font-body text-body-sm text-light-on-primary-container">
              <li>hello@bookbridge.org</li>
              <li>(503) 555-0194</li>
              <li>410 Oakridge Civic Plaza, Suite 200</li>
            </ul>
          </div>
        </div>

        <div className="border-t border-light-primary-container mt-gutter-xl pt-gutter-lg flex flex-col sm:flex-row justify-between gap-gutter-sm font-body text-body-sm text-light-on-primary-container">
          <span>© {new Date().getFullYear()} BookBridge Public Library Network.</span>
          <span>Accessible Reading for Every Community.</span>
        </div>
      </div>
    </footer>
  );
}
