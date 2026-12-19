import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '../components/ui/EmptyState';
import ErrorBanner from '../components/ui/ErrorBanner';
import Loader from '../components/ui/Loader';
import { getJobs } from '../services/jobService';

export default function JobsPage() {
  const [jobs, setJobs] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 6,
    total: 0,
    totalPages: 1,
  });
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadJobs = useCallback(
    async (targetPage = 1) => {
      setLoading(true);
      setError('');
      try {
        const res = await getJobs({
          page: targetPage,
          limit: 6,
          search,
          sortBy,
          sortOrder,
        });
        setJobs(res.items);
        setPagination(res.pagination);
      } catch (err) {
        setError(
          err?.normalizedMessage || err?.message || 'Failed to load job roles.'
        );
      } finally {
        setLoading(false);
      }
    },
    [search, sortBy, sortOrder]
  );

  useEffect(() => {
    loadJobs(1);
  }, [loadJobs]);

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Campus Job Roles
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Explore active opportunities and scan your PDF resume against any
            role.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="jobs-search" className="sr-only">
            Search job roles
          </label>
          <input
            id="jobs-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search role, company, skill..."
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
          <label htmlFor="jobs-sort" className="sr-only">
            Sort job roles
          </label>
          <select
            id="jobs-sort"
            value={`${sortBy}:${sortOrder}`}
            onChange={(e) => {
              const [field, order] = e.target.value.split(':');
              setSortBy(field);
              setSortOrder(order);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          >
            <option value="createdAt:desc">Newest first</option>
            <option value="ctcLpa:desc">CTC: High to Low</option>
            <option value="ctcLpa:asc">CTC: Low to High</option>
            <option value="title:asc">Title: A–Z</option>
          </select>
        </div>
      </div>

      <ErrorBanner message={error} onRetry={() => loadJobs(pagination.page)} />

      {loading ? (
        <div className="flex justify-center py-14">
          <Loader label="Loading campus job roles..." />
        </div>
      ) : jobs.length === 0 ? (
        <EmptyState
          title="No matching job roles"
          subtitle="Try clearing your search or check back when the placement cell posts new roles."
          actionLabel={search ? 'Clear search' : undefined}
          onAction={search ? () => setSearch('') : undefined}
        />
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {jobs.map((job) => (
              <article
                key={job.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-indigo-200"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">
                        {job.title}
                      </h2>
                      <p className="text-sm font-medium text-indigo-600">
                        {job.company}
                      </p>
                    </div>
                    {job.ctcLpa > 0 && (
                      <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                        {job.ctcLpa} LPA
                      </span>
                    )}
                  </div>

                  <p className="mt-1 text-xs text-slate-500">
                    {job.location || 'Remote'}
                    {job.minCgpa > 0 ? ` · Min CGPA ${job.minCgpa}` : ''}
                  </p>

                  <p className="mt-3 line-clamp-3 text-sm text-slate-600">
                    {job.description}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {job.requiredSkills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-5 border-t border-slate-100 pt-4">
                  <Link
                    to={`/resume-scanner?jobRoleId=${job.id}`}
                    className="inline-flex w-full items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
                  >
                    Scan Resume
                  </Link>
                </div>
              </article>
            ))}
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 pt-4 text-sm text-slate-600">
            <span>
              Page {pagination.page} of {pagination.totalPages} ({pagination.total}{' '}
              roles)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => loadJobs(pagination.page - 1)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => loadJobs(pagination.page + 1)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </main>
  );
}
