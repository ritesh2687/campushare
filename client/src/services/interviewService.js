import api from './api';

function normalizeSession(session) {
  if (!session) return null;
  const populatedJob =
    session.jobRoleId && typeof session.jobRoleId === 'object'
      ? session.jobRoleId
      : null;

  return {
    ...session,
    id: session.id || session._id,
    jobRoleId: populatedJob?._id || session.jobRoleId,
    jobTitle: populatedJob?.title || session.jobTitle || 'Mock Interview',
    company: populatedJob?.company || session.company || '',
    turns: Array.isArray(session.turns) ? session.turns : [],
  };
}

export async function startInterview(jobRoleId) {
  const res = await api.post('/interviews', { jobRoleId });
  return normalizeSession(res.data?.data);
}

export async function submitAnswer(sessionId, answer) {
  const res = await api.post(`/interviews/${sessionId}/answer`, { answer });
  return normalizeSession(res.data?.data);
}

export async function getMyInterviews() {
  const res = await api.get('/interviews/my');
  return (res.data?.data || []).map(normalizeSession);
}

export async function getInterviewById(sessionId) {
  const res = await api.get(`/interviews/${sessionId}`);
  return normalizeSession(res.data?.data);
}
