import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import EmptyState from '../components/ui/EmptyState';
import ErrorBanner from '../components/ui/ErrorBanner';
import Loader from '../components/ui/Loader';
import { getJobs } from '../services/jobService';
import { getMyScans, uploadResumeScan } from '../services/scanService';

const MAX_PDF_BYTES = 5 * 1024 * 1024;

export default function ResumeScannerPage() {
  const [searchParams] = useSearchParams();
  const initialJobId = searchParams.get('jobRoleId') || '';

  const [jobs, setJobs] = useState([]);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [jobsError, setJobsError] = useState('');

  const [jobRoleId, setJobRoleId] = useState(initialJobId);
  const [selectedFile, setSelectedFile] = useState(null);
  const [formError, setFormError] = useState('');
  const [scanning, setScanning] = useState(false);

  const [latestResult, setLatestResult] = useState(null);
  const [scans, setScans] = useState([]);
  const [scansLoading, setScansLoading] = useState(true);
  const [scansError, setScansError] = useState('');

  const loadJobs = useCallback(async () => {
    setJobsLoading(true);
    setJobsError('');
    try {
      const res = await getJobs({ limit: 50 });
      const list = res.items || [];
      setJobs(list);
      setJobRoleId((prev) => {
        if (prev && list.some((j) => j.id === prev)) return prev;
        return list[0]?.id || '';
      });
    } catch (err) {
      setJobsError(
        err?.normalizedMessage || err?.message || 'Failed to load job roles.'
      );
    } finally {
      setJobsLoading(false);
    }
  }, []);

  const loadScans = useCallback(async () => {
    setScansLoading(true);
    setScansError('');
    try {
      const data = await getMyScans();
      setScans(data);
    } catch (err) {
      setScansError(
        err?.normalizedMessage || err?.message || 'Failed to load scan history.'
      );
    } finally {
      setScansLoading(false);
    }
  }, []);

  useEffect(() => {
    loadJobs();
    loadScans();
  }, [loadJobs, loadScans]);

  function handleFileChange(e) {
    setFormError('');
    const file = e.target.files?.[0];
    if (!file) {
      setSelectedFile(null);
      return;
    }

    if (file.type !== 'application/pdf') {
      setSelectedFile(null);
      e.target.value = '';
      setFormError('Only PDF files (application/pdf) are accepted.');
      return;
    }

    if (file.size > MAX_PDF_BYTES) {
      setSelectedFile(null);
      e.target.value = '';
      setFormError('PDF file size must be 5MB or less.');
      return;
    }

    setSelectedFile(file);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');

    if (!jobRoleId) {
      setFormError('Please select a target job role.');
      return;
    }

    if (!selectedFile) {
      setFormError('Please choose a PDF resume file (max 5MB).');
      return;
    }

    setScanning(true);
    try {
      const result = await uploadResumeScan(selectedFile, jobRoleId);
      setLatestResult(result);
      setScans((prev) => [result, ...prev]);
    } catch (err) {
      setFormError(
        err?.normalizedMessage || err?.message || 'Resume scan failed.'
      );
    } finally {
      setScanning(false);
    }
  }

  return (
    <main className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          AI Resume Skill-Gap Scanner
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Upload your PDF resume and compare it against an active campus job
          role for heuristic skill-gap analysis.
        </p>
      </div>

      {/* Upload & Scan Form */}
      <section
        aria-labelledby="scanner-form-heading"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h2
            id="scanner-form-heading"
            className="text-lg font-bold text-slate-900"
          >
            Upload PDF Resume
          </h2>
          <span className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900">
            AI-generated heuristic assessment, not an official corporate ATS
            score.
          </span>
        </div>

        <div className="mt-4 space-y-3">
          <ErrorBanner message={jobsError} onRetry={loadJobs} />
          <ErrorBanner message={formError} />
        </div>

        {jobsLoading ? (
          <div className="flex justify-center py-8">
            <Loader label="Loading active job roles..." />
          </div>
        ) : jobs.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="No active job roles available"
              subtitle="An admin needs to publish at least one campus job role before scanning."
            />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-5">
            <div>
              <label
                htmlFor="jobRole"
                className="block text-sm font-medium text-slate-700"
              >
                Target Job Role <span className="text-red-600">*</span>
              </label>
              <select
                id="jobRole"
                value={jobRoleId}
                onChange={(e) => setJobRoleId(e.target.value)}
                required
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm shadow-xs focus:border-indigo-500 focus:outline-none"
              >
                {jobs.map((job) => (
                  <option key={job.id} value={job.id}>
                    {job.title} — {job.company}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="resumePdf"
                className="block text-sm font-medium text-slate-700"
              >
                Resume PDF (Max 5MB) <span className="text-red-600">*</span>
              </label>
              <input
                id="resumePdf"
                type="file"
                accept="application/pdf"
                onChange={handleFileChange}
                className="mt-1 block w-full rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3 text-sm text-slate-700 file:mr-4 file:rounded-md file:border-0 file:bg-indigo-600 file:px-3.5 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-indigo-700"
              />
              {selectedFile && (
                <p className="mt-1.5 text-xs text-slate-600">
                  Selected: <span className="font-semibold">{selectedFile.name}</span>{' '}
                  ({(selectedFile.size / 1024).toFixed(1)} KB)
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={scanning}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {scanning ? (
                <Loader size="sm" label="Scanning PDF resume..." />
              ) : (
                'Analyze Resume'
              )}
            </button>
          </form>
        )}
      </section>

      {/* Latest Scan Result Card */}
      {latestResult && (
        <section
          aria-labelledby="latest-result-heading"
          className="rounded-2xl border border-indigo-200 bg-white p-6 shadow-xs sm:p-8"
        >
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                Latest Scan Result
              </span>
              <h2
                id="latest-result-heading"
                className="mt-0.5 text-xl font-bold text-slate-900"
              >
                {latestResult.jobTitle}
                {latestResult.company ? ` — ${latestResult.company}` : ''}
              </h2>
              {latestResult.fileName && (
                <p className="text-xs text-slate-500">
                  File: {latestResult.fileName}
                </p>
              )}
            </div>
            <div className="text-left sm:text-right">
              <p className="text-xs font-semibold uppercase text-slate-500">
                Heuristic Score
              </p>
              <p className="text-3xl font-extrabold text-indigo-600">
                {latestResult.heuristicScore}%
              </p>
            </div>
          </div>

          {/* 0-100 Progress Bar */}
          <div
            role="progressbar"
            aria-valuenow={latestResult.heuristicScore}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Heuristic alignment score"
            className="mt-4 h-3 w-full overflow-hidden rounded-full bg-slate-100"
          >
            <div
              className="h-full rounded-full bg-indigo-600 transition-all duration-500"
              style={{ width: `${latestResult.heuristicScore}%` }}
            />
          </div>

          {/* Matched & Missing Skills */}
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                Matched Skills ({latestResult.matchedSkills.length})
              </h3>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {latestResult.matchedSkills.length === 0 ? (
                  <span className="text-xs text-slate-500">
                    No direct skill matches found.
                  </span>
                ) : (
                  latestResult.matchedSkills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800"
                    >
                      ✓ {skill}
                    </span>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-xl border border-red-100 bg-red-50/50 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-red-800">
                Missing Skills ({latestResult.missingSkills.length})
              </h3>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {latestResult.missingSkills.length === 0 ? (
                  <span className="text-xs font-medium text-emerald-700">
                    All listed skills covered!
                  </span>
                ) : (
                  latestResult.missingSkills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-800"
                    >
                      ! {skill}
                    </span>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Feedback */}
          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              AI Heuristic Feedback
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
              {latestResult.feedback}
            </p>
          </div>
        </section>
      )}

      {/* My Scan History */}
      <section
        aria-labelledby="history-heading"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8"
      >
        <h2 id="history-heading" className="text-lg font-bold text-slate-900">
          My Scan History
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Past PDF resume evaluations ordered newest first.
        </p>

        <div className="mt-4">
          <ErrorBanner message={scansError} onRetry={loadScans} />
        </div>

        {scansLoading ? (
          <div className="flex justify-center py-10">
            <Loader label="Loading your scan history..." />
          </div>
        ) : scans.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="No resume scans yet"
              subtitle="Upload a PDF resume above to get your first skill-gap breakdown."
            />
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {scans.map((scan) => (
              <article
                key={scan.id}
                className="rounded-xl border border-slate-200 p-4 transition hover:border-indigo-200"
              >
                <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      {scan.jobTitle}
                      {scan.company ? ` · ${scan.company}` : ''}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {scan.fileName || 'Resume PDF'}
                      {scan.createdAt
                        ? ` · ${new Date(scan.createdAt).toLocaleString()}`
                        : ''}
                    </p>
                  </div>
                  <span className="inline-flex w-fit rounded-full bg-indigo-50 px-3 py-1 text-xs font-extrabold text-indigo-700">
                    {scan.heuristicScore}% Match
                  </span>
                </div>

                <p className="mt-2 text-sm text-slate-700">{scan.feedback}</p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {scan.matchedSkills.map((skill) => (
                    <span
                      key={`m-${scan.id}-${skill}`}
                      className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800"
                    >
                      + {skill}
                    </span>
                  ))}
                  {scan.missingSkills.map((skill) => (
                    <span
                      key={`x-${scan.id}-${skill}`}
                      className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800"
                    >
                      - {skill}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
