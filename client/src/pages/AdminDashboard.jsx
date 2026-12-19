import { useCallback, useEffect, useState } from 'react';
import ErrorBanner from '../components/ui/ErrorBanner';
import Loader from '../components/ui/Loader';
import { createJob, getJobs } from '../services/jobService';
import { getAnalytics } from '../services/scanService';

const INITIAL_JOB_FORM = {
  title: '',
  company: '',
  location: '',
  ctcLpa: '',
  minCgpa: '',
  deadline: '',
  requiredSkills: '',
  description: '',
};

export default function AdminDashboard() {
  const [analytics, setAnalytics] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Job Role creation modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [jobForm, setJobForm] = useState(INITIAL_JOB_FORM);
  const [formError, setFormError] = useState('');
  const [creating, setCreating] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [analyticsData, jobsRes] = await Promise.all([
        getAnalytics(),
        getJobs({ limit: 8 }),
      ]);
      setAnalytics(analyticsData);
      setJobs(jobsRes.items);
    } catch (err) {
      setError(
        err?.normalizedMessage || err?.message || 'Failed to load admin console.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleCreateJob(e) {
    e.preventDefault();
    setFormError('');

    if (
      !jobForm.title.trim() ||
      !jobForm.company.trim() ||
      !jobForm.location.trim() ||
      !jobForm.ctcLpa ||
      !jobForm.minCgpa ||
      jobForm.description.trim().length < 10 ||
      !jobForm.requiredSkills.trim()
    ) {
      setFormError(
        'Please complete all required fields (description min 10 chars, at least 1 skill).'
      );
      return;
    }

    setCreating(true);
    try {
      const created = await createJob(jobForm);
      setJobs((prev) => [created, ...prev]);
      setJobForm(INITIAL_JOB_FORM);
      setModalOpen(false);
    } catch (err) {
      setFormError(
        err?.normalizedMessage || err?.message || 'Could not create job role.'
      );
    } finally {
      setCreating(false);
    }
  }

  return (
    <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Placement Cell Admin Console
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Monitor batch readiness, identify skill gaps, and publish campus job
            roles.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
        >
          + Create Job Role
        </button>
      </div>

      <ErrorBanner message={error} onRetry={loadData} />

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader label="Loading batch readiness analytics..." />
        </div>
      ) : (
        <>
          {/* Batch Readiness Summary Cards */}
          {analytics && (
            <section
              aria-label="Batch readiness summary"
              className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
            >
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Total Batch Students
                </p>
                <p className="mt-2 text-3xl font-extrabold text-slate-900">
                  {analytics.totalStudents}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {analytics.studentsScanned} scanned resumes
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Avg Batch Readiness
                </p>
                <p className="mt-2 text-3xl font-extrabold text-indigo-600">
                  {analytics.averageReadinessScore}%
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Heuristic alignment score
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Placement Ready (&ge;75%)
                </p>
                <p className="mt-2 text-3xl font-extrabold text-emerald-600">
                  {analytics.placementReadyCount}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {Math.round(
                    (analytics.placementReadyCount / analytics.totalStudents) *
                      100
                  )}
                  % of cohort
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Active Job Roles
                </p>
                <p className="mt-2 text-3xl font-extrabold text-slate-900">
                  {jobs.length}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Across campus drives
                </p>
              </div>
            </section>
          )}

          {/* Skill-Gap Breakdown & Active Roles */}
          <div className="grid gap-8 lg:grid-cols-12">
            {/* Skill-Gap Breakdown Bars */}
            {analytics && (
              <section
                aria-labelledby="skill-gaps-heading"
                className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5"
              >
                <h2
                  id="skill-gaps-heading"
                  className="text-lg font-bold text-slate-900"
                >
                  Top Batch Skill Gaps
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Percentage of scanned resumes missing each required skill.
                </p>

                <div className="mt-5 space-y-4">
                  {analytics.skillGaps.map((item) => (
                    <div key={item.skill}>
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium text-slate-800">
                          {item.skill}
                        </span>
                        <span className="font-semibold text-red-600">
                          {item.missingPercent}% missing
                        </span>
                      </div>
                      <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-indigo-600"
                          style={{ width: `${item.missingPercent}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Published Job Roles */}
            <section
              aria-labelledby="admin-jobs-heading"
              className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7"
            >
              <h2
                id="admin-jobs-heading"
                className="text-lg font-bold text-slate-900"
              >
                Published Campus Roles
              </h2>

              <div className="mt-4 divide-y divide-slate-100">
                {jobs.map((job) => (
                  <div
                    key={job.id}
                    className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {job.title}
                      </p>
                      <p className="text-xs text-slate-500">
                        {job.company} · {job.location} · Min CGPA {job.minCgpa}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 text-xs">
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-slate-700">
                        {job.ctcLpa} LPA
                      </span>
                      <span className="text-slate-500">
                        {job.applicantsCount} applicants
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </>
      )}

      {/* Create Job Role Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-job-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2
                id="create-job-title"
                className="text-lg font-bold text-slate-900"
              >
                Create Campus Job Role
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="rounded-md p-1 text-slate-500 hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            <div className="mt-4">
              <ErrorBanner message={formError} />
            </div>

            <form onSubmit={handleCreateJob} className="mt-4 space-y-3">
              <div>
                <label
                  htmlFor="job-title"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Role Title *
                </label>
                <input
                  id="job-title"
                  type="text"
                  required
                  value={jobForm.title}
                  onChange={(e) =>
                    setJobForm((p) => ({ ...p, title: e.target.value }))
                  }
                  placeholder="Software Engineer Intern"
                  className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="job-company"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Company *
                  </label>
                  <input
                    id="job-company"
                    type="text"
                    required
                    value={jobForm.company}
                    onChange={(e) =>
                      setJobForm((p) => ({ ...p, company: e.target.value }))
                    }
                    placeholder="Acme Corp"
                    className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="job-location"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Location *
                  </label>
                  <input
                    id="job-location"
                    type="text"
                    required
                    value={jobForm.location}
                    onChange={(e) =>
                      setJobForm((p) => ({ ...p, location: e.target.value }))
                    }
                    placeholder="Bengaluru (Hybrid)"
                    className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="job-ctc"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    CTC (LPA) *
                  </label>
                  <input
                    id="job-ctc"
                    type="number"
                    step="0.5"
                    required
                    value={jobForm.ctcLpa}
                    onChange={(e) =>
                      setJobForm((p) => ({ ...p, ctcLpa: e.target.value }))
                    }
                    placeholder="12"
                    className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="job-cgpa"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Min CGPA *
                  </label>
                  <input
                    id="job-cgpa"
                    type="number"
                    step="0.1"
                    required
                    value={jobForm.minCgpa}
                    onChange={(e) =>
                      setJobForm((p) => ({ ...p, minCgpa: e.target.value }))
                    }
                    placeholder="7.0"
                    className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="job-deadline"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Deadline
                  </label>
                  <input
                    id="job-deadline"
                    type="date"
                    value={jobForm.deadline}
                    onChange={(e) =>
                      setJobForm((p) => ({ ...p, deadline: e.target.value }))
                    }
                    className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="job-skills"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Required Skills (comma-separated)
                </label>
                <input
                  id="job-skills"
                  type="text"
                  value={jobForm.requiredSkills}
                  onChange={(e) =>
                    setJobForm((p) => ({
                      ...p,
                      requiredSkills: e.target.value,
                    }))
                  }
                  placeholder="React, Node.js, SQL, Docker"
                  className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="job-desc"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Job Description
                </label>
                <textarea
                  id="job-desc"
                  rows={3}
                  value={jobForm.description}
                  onChange={(e) =>
                    setJobForm((p) => ({ ...p, description: e.target.value }))
                  }
                  placeholder="Brief summary of responsibilities..."
                  className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {creating ? (
                    <Loader size="sm" label="Publishing..." />
                  ) : (
                    'Publish Role'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
