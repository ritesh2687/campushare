import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const FEATURES = [
  {
    title: 'Resume-to-JD Heuristic Analyzer',
    description:
      'Compare student resumes against campus job descriptions to surface matched skills, missing competencies, and actionable bullet improvements.',
  },
  {
    title: 'Role-Based Mock Interviews',
    description:
      'Practice 5-question technical and behavioral rounds tailored to each company role with structured AI feedback.',
  },
  {
    title: 'Placement Cell Analytics',
    description:
      'Track batch readiness scores, department-level performance, and campus-wide skill gaps from a unified admin console.',
  },
];

export default function LandingPage() {
  const { user } = useAuth();
  const [health, setHealth] = useState({
    status: 'checking',
    message: 'Checking backend...',
  });

  useEffect(() => {
    let active = true;

    async function checkHealth() {
      try {
        const res = await api.get('/health', { timeout: 2500 });
        if (!active) return;
        setHealth({
          status: 'online',
          message: res.data?.message || 'Backend API Online',
        });
      } catch {
        if (!active) return;
        setHealth({
          status: 'offline',
          message: 'Backend Offline (Day 2 Mock Mode Active)',
        });
      }
    }

    checkHealth();
    return () => {
      active = false;
    };
  }, []);

  const badgeStyles = {
    checking: 'border-slate-200 bg-slate-100 text-slate-700',
    online: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    offline: 'border-amber-200 bg-amber-50 text-amber-800',
  };

  const dotStyles = {
    checking: 'bg-slate-400 animate-pulse',
    online: 'bg-emerald-500',
    offline: 'bg-amber-500',
  };

  const primaryCta = !user
    ? { to: '/login', label: 'Get Started' }
    : user.role === 'admin'
      ? { to: '/admin', label: 'Open Admin Console' }
      : { to: '/student', label: 'Open Student Dashboard' };

  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Hero Section */}
      <section className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs sm:p-12">
        <div className="flex flex-col items-start gap-6">
          {/* Live /api/health status badge */}
          <div
            role="status"
            aria-live="polite"
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${badgeStyles[health.status]}`}
          >
            <span
              aria-hidden="true"
              className={`h-2 w-2 rounded-full ${dotStyles[health.status]}`}
            />
            <span>/api/health: {health.message}</span>
          </div>

          <h1 className="max-w-3xl text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Prepare every student for campus placements with{' '}
            <span className="text-indigo-600">CampusHire AI</span>
          </h1>

          <p className="max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            An intelligent placement readiness platform connecting students and
            Training &amp; Placement Offices. Run heuristic resume-to-JD checks,
            practice role-specific mock interviews, and monitor batch skill
            gaps in one place.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              to={primaryCta.to}
              className="rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
            >
              {primaryCta.label}
            </Link>
            {!user && (
              <Link
                to="/register"
                className="rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Create Account
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Key Features */}
      <section aria-labelledby="features-heading" className="mt-12">
        <h2
          id="features-heading"
          className="text-xl font-bold tracking-tight text-slate-900"
        >
          Platform Capabilities
        </h2>
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <article
              key={feature.title}
              className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-indigo-200"
            >
              <h3 className="text-base font-semibold text-slate-900">
                {feature.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {feature.description}
              </p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
