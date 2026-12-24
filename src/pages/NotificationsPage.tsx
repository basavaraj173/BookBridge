import { Link } from 'react-router-dom';
import { Bell, BookOpen, CheckCheck, HeartHandshake, Repeat } from 'lucide-react';
import { useNotifications } from '../context/NotificationContext.tsx';
import { WorkspaceLayout } from '../layouts/WorkspaceLayout.tsx';

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function NotificationsPage() {
  const { notifications, unreadCount, loading, markRead, markAllRead } = useNotifications();

  return (
    <WorkspaceLayout
      title="Notifications &amp; Updates"
      headerRight={
        unreadCount > 0 ? (
          <button
            type="button"
            onClick={() => void markAllRead()}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-DEFAULT border border-light-outline-variant text-light-primary font-label text-label-md hover:bg-light-surface-container-low cursor-pointer"
          >
            <CheckCheck className="w-4 h-4 text-light-secondary" aria-hidden="true" />
            <span>Mark all read</span>
          </button>
        ) : null
      }
    >
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-gutter-lg space-y-gutter-sm">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-DEFAULT bg-light-surface-container" />
            ))}
          </div>
        ) : notifications.length === 0 ? (
          <div className="p-gutter-xl text-center">
            <Bell className="w-8 h-8 text-light-on-surface-variant mx-auto mb-gutter-sm" />
            <h2 className="font-headline text-headline-sm text-light-primary">All caught up</h2>
            <p className="font-body text-body-md text-light-on-surface-variant mt-gutter-xs">
              Updates for borrow approvals, due dates, donations, and exchanges appear here.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-light-outline-variant">
            {notifications.map((n) => {
              const Icon =
                n.type === 'donation'
                  ? HeartHandshake
                  : n.type === 'exchange'
                    ? Repeat
                    : n.type === 'borrow' || n.type === 'return' || n.type === 'due_date'
                      ? BookOpen
                      : Bell;
              return (
                <li
                  key={n._id}
                  className={`p-gutter-md sm:p-gutter-lg flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md transition-colors ${
                    n.isRead ? 'bg-light-surface-container-lowest' : 'bg-light-secondary-container/35'
                  }`}
                >
                  <div className="flex items-start gap-gutter-md min-w-0">
                    <span
                      className={`w-10 h-10 rounded-DEFAULT flex items-center justify-center shrink-0 ${
                        n.isRead
                          ? 'bg-light-surface-container text-light-on-surface-variant'
                          : 'bg-light-secondary text-light-on-secondary'
                      }`}
                    >
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-gutter-xs">
                        <h3 className="font-title text-title-md text-light-on-surface">
                          {n.title}
                        </h3>
                        {!n.isRead && (
                          <span className="px-2 py-0.5 rounded-full bg-light-secondary text-light-on-secondary font-label text-[10px]">
                            New
                          </span>
                        )}
                      </div>
                      <p className="font-body text-body-md text-light-on-surface-variant mt-0.5">
                        {n.message}
                      </p>
                      <p className="font-body text-body-sm text-light-outline mt-1">
                        {formatDateTime(n.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-gutter-sm shrink-0">
                    {n.link && (
                      <Link
                        to={n.link}
                        onClick={() => {
                          if (!n.isRead) void markRead(n._id);
                        }}
                        className="px-gutter-md py-gutter-xs rounded-DEFAULT border border-light-outline-variant font-label text-label-md text-light-primary hover:bg-light-surface-container-low"
                      >
                        Open
                      </Link>
                    )}
                    {!n.isRead && (
                      <button
                        type="button"
                        onClick={() => void markRead(n._id)}
                        className="px-gutter-md py-gutter-xs rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container cursor-pointer"
                      >
                        Mark Read
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </WorkspaceLayout>
  );
}
