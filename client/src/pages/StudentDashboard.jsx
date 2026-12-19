import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '../components/ui/EmptyState';
import ErrorBanner from '../components/ui/ErrorBanner';
import Loader from '../components/ui/Loader';
import { useAuth } from '../context/AuthContext';
import { getJobs } from '../services/jobService';
import { analyzeResume, getScans } from '../services/scanService';

const SAMPLE_RESUME =
  'B.Tech CSE student experienced in JavaScript, React, Node.js, Express, SQL, and Tailwind CSS. Built a campus placement portal with REST APIs and GitHub Actions CI/CD.';

export default function StudentDashboard() {
  const { user } = useAuth();

  // Overview & Scans state
  const [scans, setScans] = useState([]);
  const [scansLoading, setScansLoading] = useState(true);
  const [scansError, setScansError] = useState('');

  // Paginated / Searchable / Sortable Jobs state
  const [jobs, setJobs] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 4,
    total: 0,
    totalPages: 1,
  });
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [jobsLoading, setJobsLoading] = useState(true);
  const [jobsError, setJobsError] = useState('');

  // Resume-to-JD Heuristic Analyzer state
  const [selectedJobId, setSelectedJobId] = useState('');
  const [resumeText, setResumeText] = useState('');
  const [fileName, setFileName] = useState('pasted_resume.txt');
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState('');
  const [latestResult, setLatestResult] = useState(null);

  const loadScans = useCallback(async () => {
    setScansLoading(true);
    setScansError('');
    try {
      const data = await getScans();
      setScans(data);
    } catch (err) {
      setScansError(err?.normalizedMessage || err?.message || 'Failed to load scans.');
    } finally {
      setScansLoading(false);
    }
  }, []);

  const loadJobs = useCallback(
    async (targetPage = pagination.page) => {
      setJobsLoading(true);
      setJobsError('');
      try {
        const res = await getJobs({
          page: targetPage,
          limit: 4,
          search,
          sortBy,
          sortOrder,
        });
        setJobs(res.items);
        setPagination(res.pagination);
        if (!selectedJobId && res.items.length > 0) {
          setSelectedJobId(res.items[0].id);
        }
      } catch (err) {
        setJobsError(err?.normalizedMessage || err?.message || 'Failed to load jobs.');
      } finally {
        setJobsLoading(false);
      }
    },
    [pagination.page, search, sortBy, sortOrder, selectedJobId]
  );

  useEffect(() => {
    loadScans();
  }, [loadScans]);

  useEffect(() => {
    loadJobs(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, sortBy, sortOrder]);

  const avgScore =
    scans.length > 0
      ? Math.round(
          scans.reduce((acc, s) => acc + s.heuristicScore, 0) / scans.length
        )
      : 0;

  async function handleAnalyze(e) {
    e.preventDefault();
    setAnalyzeError('');
    if (!selectedJobId) {
      setAnalyzeError('Please select a target job role.');
      return;
    }
    if (resumeText.trim().length < 20) {
      setAnalyzeError('Please paste at least 20 characters of resume text.');
      return;
    }

    setAnalyzing(true);
    try {
      const result = await analyzeResume({
        jobId: selectedJobId,
        resumeText,
        fileName,
      });
      setLatestResult(result);
      setScans((prev) => [result, ...prev]);
    } catch (err) {
      setAnalyzeError(err?.normalizedMessage || err?.message || 'Analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  }

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
  }

  return (
    <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Welcome back, {user?.name || 'Student'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track your resume readiness, explore campus roles, and practice mock
            interviews.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/resume-scanner"
            className="inline-flex items-center justify-center rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100"
          >
            PDF Resume Scanner
          </Link>
          <Link
            to="/mock-interview"
            className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            Start Mock Interview
          </Link>
        </div>
      </div>

      {/* Overview Cards */}
      <section aria-label="Student overview metrics" className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Resume Scans Completed
          </p>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">
            {scansLoading ? '—' : scans.length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Average Heuristic Score
          </p>
          <p className="mt-2 text-3xl font-extrabold text-indigo-600">
            {scansLoading ? '—' : `${avgScore}%`}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Matching Campus Roles
          </p>
          <p className="mt-2 text-3xl font-extrabold text-emerald-600">
            {jobsLoading ? '—' : pagination.total}
          </p>
        </div>
      </section>

      {/* Main Grid: Job Roles Table + Resume Analyzer */}
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Paginated / Searchable / Sortable Job Roles */}
        <section
          aria-labelledby="jobs-heading"
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 id="jobs-heading" className="text-lg font-bold text-slate-900">
              Open Campus Job Roles
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="job-search" className="sr-only">
                Search job roles
              </label>
              <input
                id="job-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search role, company, skill..."
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
              />
              <label htmlFor="job-sort" className="sr-only">
                Sort job roles
              </label>
              <select
                id="job-sort"
                value={`${sortBy}:${sortOrder}`}
                onChange={(e) => {
                  const [field, order] = e.target.value.split(':');
                  setSortBy(field);
                  setSortOrder(order);
                }}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
              >
                <option value="createdAt:desc">Newest first</option>
                <option value="ctcLpa:desc">CTC: High to Low</option>
                <option value="ctcLpa:asc">CTC: Low to High</option>
                <option value="title:asc">Title: A–Z</option>
              </select>
            </div>
          </div>

          <ErrorBanner message={jobsError} onRetry={() => loadJobs(pagination.page)} />

          {jobsLoading ? (
            <div className="flex justify-center py-12">
              <Loader label="Loading campus job roles..." />
            </div>
          ) : jobs.length === 0 ? (
            <EmptyState
              title="No matching job roles"
              subtitle="Try clearing your search filter to see all active campus opportunities."
              actionLabel={search ? 'Clear search' : undefined}
              onAction={search ? () => setSearch('') : undefined}
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                      <th className="py-2.5 pr-3 font-semibold">Role &amp; Company</th>
                      <th className="px-3 py-2.5 font-semibold">CTC</th>
                      <th className="px-3 py-2.5 font-semibold">Min CGPA</th>
                      <th className="py-2.5 pl-3 text-right font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {jobs.map((job) => (
                      <tr key={job.id} className="hover:bg-slate-50">
                        <td className="py-3 pr-3">
                          <p className="font-semibold text-slate-900">{job.title}</p>
                          <p className="text-xs text-slate-500">
                            {job.company} · {job.location}
                          </p>
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {job.requiredSkills.slice(0, 3).map((skill) => (
                              <span
                                key={skill}
                                className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-700"
                              >
                                {skill}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-3 py-3 font-medium text-slate-800">
                          {job.ctcLpa} LPA
                        </td>
                        <td className="px-3 py-3 text-slate-600">{job.minCgpa}</td>
                        <td className="py-3 pl-3 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedJobId(job.id)}
                            className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                              selectedJobId === job.id
                                ? 'bg-indigo-600 text-white'
                                : 'border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                            }`}
                          >
                            {selectedJobId === job.id ? 'Selected' : 'Analyze JD'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination Controls */}
              <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-600">
                <span>
                  Page {pagination.page} of {pagination.totalPages} ({pagination.total}{' '}
                  roles)
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={pagination.page <= 1}
                    onClick={() => loadJobs(pagination.page - 1)}
                    className="rounded border border-slate-300 px-2.5 py-1 font-medium disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => loadJobs(pagination.page + 1)}
                    className="rounded border border-slate-300 px-2.5 py-1 font-medium disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </section>

        {/* Right: Resume-to-JD Heuristic Analyzer */}
        <section
          aria-labelledby="analyzer-heading"
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5"
        >
          <div>
            <h2 id="analyzer-heading" className="text-lg font-bold text-slate-900">
              Resume-to-JD Heuristic Analyzer
            </h2>
            <p className="mt-1 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
              Disclaimer: AI-generated heuristic assessment, not an official
              corporate ATS score.
            </p>
          </div>

          <ErrorBanner message={analyzeError} />

          <form onSubmit={handleAnalyze} className="space-y-4">
            <div>
              <label
                htmlFor="analyzer-job"
                className="block text-sm font-medium text-slate-700"
              >
                Target Job Role
              </label>
              <select
                id="analyzer-job"
                value={selectedJobId}
                onChange={(e) => setSelectedJobId(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                {jobs.map((job) => (
                  <option key={job.id} value={job.id}>
                    {job.title} — {job.company}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="analyzer-resume"
                  className="block text-sm font-medium text-slate-700"
                >
                  Resume Text
                </label>
                <button
                  type="button"
                  onClick={() => setResumeText(SAMPLE_RESUME)}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-500"
                >
                  Load sample text
                </button>
              </div>
              <textarea
                id="analyzer-resume"
                rows={5}
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder="Paste your resume summary, skills, and project bullets..."
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="analyzer-file"
                className="block text-xs font-medium text-slate-600"
              >
                Optional Resume File Label (Day 2 UI Shell)
              </label>
              <input
                id="analyzer-file"
                type="file"
                accept=".pdf,.txt,.docx"
                onChange={handleFileChange}
                className="mt-1 block w-full text-xs text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100"
              />
            </div>

            <button
              type="submit"
              disabled={analyzing}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {analyzing ? (
                <Loader size="sm" label="Analyzing resume..." />
              ) : (
                'Run Heuristic Analysis'
              )}
            </button>
          </form>

          {latestResult && (
            <div className="rounded-lg border border-indigo-200 bg-indigo-50/60 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-indigo-700">
                  Latest Heuristic Match
                </span>
                <span className="text-xl font-extrabold text-indigo-700">
                  {latestResult.heuristicScore}%
                </span>
              </div>
              <p className="mt-2 text-xs text-slate-700">{latestResult.summary}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {latestResult.matchedSkills.map((s) => (
                  <span
                    key={s}
                    className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800"
                  >
                    + {s}
                  </span>
                ))}
                {latestResult.missingSkills.map((s) => (
                  <span
                    key={s}
                    className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-800"
                  >
                    - {s}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Recent Scans History */}
      <section
        aria-labelledby="scans-heading"
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        <h2 id="scans-heading" className="text-lg font-bold text-slate-900">
          Recent Heuristic Scans
        </h2>
        <div className="mt-4">
          <ErrorBanner message={scansError} onRetry={loadScans} />
          {scansLoading ? (
            <div className="flex justify-center py-8">
              <Loader label="Loading scan history..." />
            </div>
          ) : scans.length === 0 ? (
            <EmptyState
              title="No scans yet"
              subtitle="Run your first Resume-to-JD heuristic check above."
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {scans.slice(0, 6).map((scan) => (
                <article
                  key={scan.id}
                  className="rounded-lg border border-slate-200 p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">
                        {scan.jobTitle}
                      </h3>
                      <p className="text-xs text-slate-500">{scan.company}</p>
                    </div>
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700">
                      {scan.heuristicScore}%
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs text-slate-600">
                    {scan.summary}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
