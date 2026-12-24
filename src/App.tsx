import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute.tsx';
import { AuthProvider } from './context/AuthContext.tsx';
import { NotificationProvider } from './context/NotificationContext.tsx';
import { ToastProvider } from './context/ToastContext.tsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { BookDetailPage } from './pages/BookDetailPage.tsx';
import { BorrowingsPage } from './pages/BorrowingsPage.tsx';
import { CataloguePage } from './pages/CataloguePage.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { DonatePage } from './pages/DonatePage.tsx';
import { ExchangePage } from './pages/ExchangePage.tsx';
import { LandingPage } from './pages/LandingPage.tsx';
import { NotificationsPage } from './pages/NotificationsPage.tsx';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <NotificationProvider>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/login" element={<AuthPage defaultMode="login" />} />
              <Route path="/signup" element={<AuthPage defaultMode="signup" />} />
              <Route path="/forgot-password" element={<AuthPage defaultMode="forgot" />} />
              <Route path="/reset-password" element={<AuthPage defaultMode="reset" />} />
              <Route path="/catalogue" element={<CataloguePage />} />
              <Route path="/books/:id" element={<BookDetailPage />} />
              <Route path="/exchange" element={<ExchangePage />} />

              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/donate"
                element={
                  <ProtectedRoute>
                    <DonatePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/borrowings"
                element={
                  <ProtectedRoute>
                    <BorrowingsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/notifications"
                element={
                  <ProtectedRoute>
                    <NotificationsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={['staff', 'admin']}>
                    <AdminDashboardPage />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </NotificationProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
