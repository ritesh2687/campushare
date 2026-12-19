import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function UnauthorizedPage() {
  const { user } = useAuth();

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center px-4 text-center">
      <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-red-700">
        403 Forbidden
      </span>
      <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900">
        Access Denied
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        You do not have permission to view this page with your current role
        {user ? ` (${user.role})` : ''}.
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/"
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
        >
          Back to Home
        </Link>
        {user && (
          <Link
            to={user.role === 'admin' ? '/admin' : '/student'}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Go to My Dashboard
          </Link>
        )}
      </div>
    </main>
  );
}
