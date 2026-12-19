import { useCallback, useEffect, useState } from 'react';
import EmptyState from '../components/ui/EmptyState';
import ErrorBanner from '../components/ui/ErrorBanner';
import Loader from '../components/ui/Loader';
import {
  getInterviewById,
  getMyInterviews,
  startInterview,
  submitAnswer,
} from '../services/interviewService';
import { getJobs } from '../services/jobService';

const TOTAL_QUESTIONS = 5;

export default function MockInterviewPage() {
  const [jobs, setJobs] = useState([]);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [jobsError, setJobsError] = useState('');
  const [selectedJobId, setSelectedJobId] = useState('');

  const [session, setSession] = useState(null);
  const [answer, setAnswer] = useState('');
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState('');

  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState('');
  const [loadingSessionId, setLoadingSessionId] = useState('');

  const loadJobs = useCallback(async () => {
    setJobsLoading(true);
    setJobsError('');
    try {
      const res = await getJobs({ limit: 50 });
      const list = res.items || [];
      setJobs(list);
      setSelectedJobId((prev) => prev || list[0]?.id || '');
    } catch (err) {
      setJobsError(
        err?.normalizedMessage || err?.message || 'Failed to load job roles.'
      );
    } finally {
      setJobsLoading(false);
    }
  }, []);

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError('');
    try {
      const list = await getMyInterviews();
      setHistory(list);
    } catch (err) {
      setHistoryError(
        err?.normalizedMessage ||
          err?.message ||
          'Failed to load past interview sessions.'
      );
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    loadJobs();
    loadHistory();
  }, [loadJobs, loadHistory]);

  async function handleStart(e) {
    e.preventDefault();
    setActionError('');
    if (!selectedJobId) {
      setActionError('Please select a job role to start.');
      return;
    }

    setStarting(true);
    try {
      const created = await startInterview(selectedJobId);
      setSession(created);
      setAnswer('');
      setHistory((prev) => [created, ...prev]);
    } catch (err) {
      setActionError(
        err?.normalizedMessage || err?.message || 'Could not start interview.'
      );
    } finally {
      setStarting(false);
    }
  }

  async function handleSubmitAnswer(e) {
    e.preventDefault();
    setActionError('');

    const trimmed = answer.trim();
    if (trimmed.length < 5) {
      setActionError('Please write at least 5 characters for your answer.');
      return;
    }
    if (trimmed.length > 3000) {
      setActionError('Answer must be at most 3000 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const updated = await submitAnswer(session.id, trimmed);
      setSession(updated);
      setAnswer('');
      setHistory((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
    } catch (err) {
      setActionError(
        err?.normalizedMessage || err?.message || 'Failed to submit answer.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleInspectSession(sessionId) {
    setActionError('');
    setLoadingSessionId(sessionId);
    try {
      const fetched = await getInterviewById(sessionId);
      setSession(fetched);
      setAnswer('');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setActionError(
        err?.normalizedMessage ||
          err?.message ||
          'Could not load interview session.'
      );
    } finally {
      setLoadingSessionId('');
    }
  }

  function handleResetToStart() {
    setSession(null);
    setAnswer('');
    setActionError('');
  }

  const turns = session?.turns || [];
  const currentTurn = turns[turns.length - 1];
  const previousTurns =
    session?.status === 'in_progress' ? turns.slice(0, -1) : turns;

  return (
    <main className="mx-auto max-w-4xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          AI Mock Interview
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Complete a 5-question role-specific interview with real-time AI
          evaluation and turn-by-turn feedback.
        </p>
      </div>

      <ErrorBanner message={actionError} />

      {/* 1. Start View */}
      {!session && (
        <section
          aria-labelledby="start-interview-heading"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8"
        >
          <h2
            id="start-interview-heading"
            className="text-lg font-bold text-slate-900"
          >
            Start a New Session
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Choose an active campus job role to begin a 5-question mock
            interview.
          </p>

          <div className="mt-4">
            <ErrorBanner message={jobsError} onRetry={loadJobs} />
          </div>

          {jobsLoading ? (
            <div className="flex justify-center py-8">
              <Loader label="Loading active job roles..." />
            </div>
          ) : jobs.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                title="No active job roles available"
                subtitle="Ask your placement admin to publish a job role first."
              />
            </div>
          ) : (
            <form onSubmit={handleStart} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="jobRole"
                  className="block text-sm font-medium text-slate-700"
                >
                  Target Job Role <span className="text-red-600">*</span>
                </label>
                <select
                  id="jobRole"
                  value={selectedJobId}
                  onChange={(e) => setSelectedJobId(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm shadow-xs focus:border-indigo-500 focus:outline-none"
                >
                  {jobs.map((job) => (
                    <option key={job.id} value={job.id}>
                      {job.title} — {job.company}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                disabled={starting}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
              >
                {starting ? (
                  <Loader size="sm" label="Generating Question 1..." />
                ) : (
                  'Start Mock Interview'
                )}
              </button>
            </form>
          )}
        </section>
      )}

      {/* 2. Active Session View */}
      {session && session.status === 'in_progress' && (
        <section
          aria-labelledby="active-session-heading"
          className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8"
        >
          <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
            <div>
              <h2
                id="active-session-heading"
                className="text-lg font-bold text-slate-900"
              >
                {session.jobTitle}
                {session.company ? ` — ${session.company}` : ''}
              </h2>
              <span className="mt-1 inline-block rounded-full bg-indigo-50 px-3 py-0.5 text-xs font-bold text-indigo-700">
                Question {turns.length} of {TOTAL_QUESTIONS}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <div className="h-2.5 w-36 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full bg-indigo-600 transition-all duration-300"
                  style={{
                    width: `${(turns.length / TOTAL_QUESTIONS) * 100}%`,
                  }}
                />
              </div>
              <button
                type="button"
                onClick={handleResetToStart}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                Exit
              </button>
            </div>
          </div>

          {/* Current Question Card */}
          <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-700">
              Interviewer Question {turns.length}
            </p>
            <p className="mt-2 text-base font-medium leading-relaxed text-slate-900">
              {currentTurn?.question}
            </p>
          </div>

          {/* Answer Form */}
          <form onSubmit={handleSubmitAnswer} className="space-y-4">
            <div>
              <label
                htmlFor="answer"
                className="block text-sm font-medium text-slate-700"
              >
                Your Answer <span className="text-red-600">*</span>
              </label>
              <textarea
                id="answer"
                rows={5}
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Write a clear, structured response (5–3000 characters)..."
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm shadow-xs focus:border-indigo-500 focus:outline-none"
              />
              <p className="mt-1 text-right text-xs text-slate-400">
                {answer.trim().length} / 3000 characters
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? (
                <Loader size="sm" label="Evaluating answer..." />
              ) : turns.length === TOTAL_QUESTIONS ? (
                'Submit Final Answer'
              ) : (
                'Submit Answer'
              )}
            </button>
          </form>

          {/* Previous Turns in Active Session */}
          {previousTurns.length > 0 && (
            <div className="space-y-3 border-t border-slate-100 pt-5">
              <h3 className="text-sm font-bold text-slate-800">
                Previous Turns
              </h3>
              {previousTurns.map((turn, idx) => (
                <article
                  key={`prev-${idx}`}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-bold text-slate-700">
                      Q{idx + 1}: {turn.question}
                    </p>
                    <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                      {turn.score}/10
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-slate-600">
                    <strong>Your Answer:</strong> {turn.answer}
                  </p>
                  <p className="mt-1.5 text-xs text-indigo-800">
                    <strong>AI Feedback:</strong> {turn.feedback}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 3. Completed Summary View */}
      {session && session.status === 'completed' && (
        <section
          aria-labelledby="completed-summary-heading"
          className="space-y-6 rounded-2xl border border-emerald-200 bg-white p-6 shadow-xs sm:p-8"
        >
          <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center">
            <div>
              <span className="rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-bold uppercase tracking-wider text-emerald-800">
                Interview Completed
              </span>
              <h2
                id="completed-summary-heading"
                className="mt-2 text-xl font-bold text-slate-900"
              >
                {session.jobTitle}
                {session.company ? ` — ${session.company}` : ''}
              </h2>
            </div>

            <div className="text-left sm:text-right">
              <p className="text-xs font-semibold uppercase text-slate-500">
                Overall Score
              </p>
              <p className="text-3xl font-extrabold text-emerald-600">
                {session.overallScore ?? 0}/100
              </p>
            </div>
          </div>

          {/* Turn-by-turn breakdown */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">
              Turn-by-Turn Breakdown
            </h3>
            {turns.map((turn, idx) => (
              <article
                key={`done-${idx}`}
                className="rounded-xl border border-slate-200 p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-bold text-slate-900">
                    Q{idx + 1}: {turn.question}
                  </p>
                  <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700">
                    {turn.score ?? 0}/10
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-700">
                  <strong className="text-slate-900">Your Answer:</strong>{' '}
                  {turn.answer}
                </p>
                <p className="mt-2 rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                  <strong className="text-slate-900">AI Feedback:</strong>{' '}
                  {turn.feedback}
                </p>
              </article>
            ))}
          </div>

          <button
            type="button"
            onClick={handleResetToStart}
            className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            Start New Interview
          </button>
        </section>
      )}

      {/* 4. Past Sessions List */}
      <section
        aria-labelledby="past-sessions-heading"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8"
      >
        <h2
          id="past-sessions-heading"
          className="text-lg font-bold text-slate-900"
        >
          Past Interview Sessions
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Click any session to review its Q&amp;A breakdown or resume an
          in-progress interview.
        </p>

        <div className="mt-4">
          <ErrorBanner message={historyError} onRetry={loadHistory} />
        </div>

        {historyLoading ? (
          <div className="flex justify-center py-8">
            <Loader label="Loading past sessions..." />
          </div>
        ) : history.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="No mock interviews yet"
              subtitle="Start your first 5-question interview above to build confidence."
            />
          </div>
        ) : (
          <div className="mt-4 divide-y divide-slate-100">
            {history.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-3 py-3 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {item.jobTitle}
                    {item.company ? ` · ${item.company}` : ''}
                  </p>
                  <p className="text-xs text-slate-500">
                    {item.turns.length} / {TOTAL_QUESTIONS} questions ·{' '}
                    {item.createdAt
                      ? new Date(item.createdAt).toLocaleString()
                      : ''}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      item.status === 'completed'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {item.status === 'completed'
                      ? `Completed (${item.overallScore ?? 0}%)`
                      : 'In Progress'}
                  </span>
                  <button
                    type="button"
                    disabled={loadingSessionId === item.id}
                    onClick={() => handleInspectSession(item.id)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                  >
                    {loadingSessionId === item.id
                      ? 'Loading...'
                      : item.status === 'completed'
                        ? 'View Summary'
                        : 'Resume'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
