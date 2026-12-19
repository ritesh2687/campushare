import api from './api';
import {
  MOCK_ANALYTICS,
  MOCK_INTERVIEW_QUESTIONS,
  MOCK_JOBS,
} from './mockData';

const SIMULATED_DELAY_MS = 400;

function delay(ms = SIMULATED_DELAY_MS) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizeScan(scan) {
  if (!scan) return null;
  const populatedJob =
    scan.jobRoleId && typeof scan.jobRoleId === 'object' ? scan.jobRoleId : null;

  return {
    ...scan,
    id: scan.id || scan._id,
    jobRoleId: populatedJob?._id || scan.jobRoleId,
    jobTitle: populatedJob?.title || scan.jobTitle || 'Target Role',
    company: populatedJob?.company || scan.company || '',
    heuristicScore: Number(scan.heuristicScore ?? 0),
    matchedSkills: Array.isArray(scan.matchedSkills) ? scan.matchedSkills : [],
    missingSkills: Array.isArray(scan.missingSkills) ? scan.missingSkills : [],
    feedback: scan.feedback || scan.summary || '',
    summary: scan.feedback || scan.summary || '',
    createdAt: scan.createdAt || scan.scannedAt,
  };
}

/**
 * Upload a PDF resume and jobRoleId to run backend AI/heuristic skill-gap analysis.
 */
export async function uploadResumeScan(file, jobRoleId) {
  const formData = new FormData();
  formData.append('resume', file);
  formData.append('jobRoleId', jobRoleId);

  const res = await api.post('/scans', formData);
  return normalizeScan(res.data?.data);
}

/**
 * Fetch the authenticated student's persisted resume scan history (newest first).
 */
export async function getMyScans() {
  const res = await api.get('/scans/my');
  return (res.data?.data || []).map(normalizeScan);
}

/**
 * Alias used by StudentDashboard overview cards & recent scans.
 */
export async function getScans() {
  return getMyScans();
}

/**
 * Legacy text-only simulated analyzer fallback kept for StudentDashboard inline shell.
 */
export async function analyzeResume({ jobId, resumeText, fileName = 'pasted_resume.txt' }) {
  await delay(500);

  const job = MOCK_JOBS.find((j) => j.id === jobId) || MOCK_JOBS[0];
  const textLower = (resumeText || '').toLowerCase();

  const matchedSkills = job.requiredSkills.filter((skill) =>
    textLower.includes(skill.toLowerCase())
  );
  const missingSkills = job.requiredSkills.filter(
    (skill) => !textLower.includes(skill.toLowerCase())
  );

  const ratio =
    job.requiredSkills.length > 0
      ? matchedSkills.length / job.requiredSkills.length
      : 0;
  const wordBonus = Math.min(15, Math.floor((resumeText || '').trim().split(/\s+/).length / 15));
  const heuristicScore = Math.min(96, Math.max(35, Math.round(ratio * 80 + wordBonus)));

  return normalizeScan({
    id: `scan-${Date.now()}`,
    jobId: job.id,
    jobTitle: job.title,
    company: job.company,
    fileName,
    heuristicScore,
    matchedSkills,
    missingSkills,
    feedback:
      missingSkills.length === 0
        ? 'Strong keyword coverage across all listed role skills. Quantify project impact with metrics to stand out further.'
        : `Matched ${matchedSkills.length} of ${job.requiredSkills.length} listed skills. Consider adding concrete project bullets demonstrating: ${missingSkills.join(', ')}.`,
    createdAt: new Date().toISOString(),
  });
}

/**
 * Fetch batch readiness analytics for Admin Dashboard.
 */
export async function getAnalytics() {
  await delay();
  return { ...MOCK_ANALYTICS };
}

/**
 * Fetch mock interview questions for a given job role.
 */
export async function getMockInterviewQuestions(jobId) {
  await delay(250);
  return MOCK_INTERVIEW_QUESTIONS[jobId] || MOCK_INTERVIEW_QUESTIONS.default;
}

/**
 * Submit a mock interview answer and receive simulated AI feedback.
 */
export async function submitMockAnswer({ jobId, questionIndex, answer }) {
  await delay(500);

  const trimmed = (answer || '').trim();
  const wordCount = trimmed ? trimmed.split(/\s+/).length : 0;
  const hasMetrics = /\d+%|\d+ms|\d+x|\d+/.test(trimmed);
  const score = Math.min(95, Math.max(45, 50 + Math.min(30, wordCount) + (hasMetrics ? 12 : 0)));

  return {
    questionIndex,
    jobId,
    score,
    strengths:
      wordCount >= 25
        ? 'Clear explanation with sufficient context and structured reasoning.'
        : 'Concise response that directly addresses the prompt.',
    improvements: hasMetrics
      ? 'Great use of concrete numbers. You can also mention edge cases or trade-offs.'
      : 'Try incorporating specific metrics (e.g., latency reduced, users served) and trade-offs using the STAR method.',
  };
}
