import { AlertTriangle, Database } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';

export function DbStatusBanner() {
  const { dbHealth, refreshUser } = useAuth();

  if (!dbHealth || dbHealth.connected) {
    return null;
  }

  return (
    <div className="border-b border-light-outline-variant bg-warning-container text-on-warning-container">
      <div className="mx-auto max-w-7xl px-gutter-md sm:px-gutter-lg py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3">
          {dbHealth.configured ? (
            <AlertTriangle className="w-4 h-4 text-warning shrink-0 mt-0.5 sm:mt-0" />
          ) : (
            <Database className="w-4 h-4 text-warning shrink-0 mt-0.5 sm:mt-0" />
          )}
          <div className="font-body text-body-sm sm:text-body-md leading-relaxed">
            <span className="font-label font-semibold">
              {dbHealth.state === 'schema_missing'
                ? 'Supabase schema setup required:'
                : dbHealth.state === 'permission_denied'
                  ? 'Supabase role grants required:'
                  : 'Supabase not connected:'}
            </span>{' '}
            <span>{dbHealth.message}</span>{' '}
            <span className="opacity-90">
              Configure{' '}
              <code className="font-mono text-mono-sm bg-light-surface-container-lowest/80 px-1.5 py-0.5 rounded-sm border border-light-outline-variant">
                VITE_SUPABASE_URL
              </code>{' '}
              and{' '}
              <code className="font-mono text-mono-sm bg-light-surface-container-lowest/80 px-1.5 py-0.5 rounded-sm border border-light-outline-variant">
                VITE_SUPABASE_ANON_KEY
              </code>{' '}
              and run{' '}
              <code className="font-mono text-mono-sm bg-light-surface-container-lowest/80 px-1.5 py-0.5 rounded-sm border border-light-outline-variant">
                supabase/schema.sql
              </code>
              .
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void refreshUser()}
          className="self-start sm:self-auto rounded-DEFAULT border border-light-outline-variant bg-light-surface-container-lowest px-3 py-1.5 font-label text-label-md text-light-primary hover:bg-light-surface-container-low transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Recheck Connection
        </button>
      </div>
    </div>
  );
}
