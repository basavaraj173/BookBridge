import type { ReactNode } from 'react';
import { DbStatusBanner } from '../components/DbStatusBanner.tsx';
import { Footer } from '../components/Footer.tsx';
import { Navbar } from '../components/Navbar.tsx';

export function MainLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface font-body">
      <Navbar />
      <DbStatusBanner />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
