import api from './api';

function normalizeJob(job) {
  if (!job) return null;
  return {
    ...job,
    id: job.id || job._id,
    requiredSkills: job.requiredSkills || [],
    applicantsCount: job.applicantsCount ?? 0,
    ctcLpa: job.ctcLpa ?? 0,
    minCgpa: job.minCgpa ?? 0,
  };
}

/**
 * Fetch paginated, searchable, and sortable active job roles from the API.
 */
export async function getJobs({
  page = 1,
  limit = 4,
  search = '',
  sortBy = 'createdAt',
  sortOrder = 'desc',
} = {}) {
  const res = await api.get('/jobs', {
    params: { page, limit, search, sortBy, sortOrder },
  });

  const payload = res.data?.data || { items: [], pagination: {} };
  return {
    items: (payload.items || []).map(normalizeJob),
    pagination: payload.pagination || {
      page,
      limit,
      total: 0,
      totalPages: 1,
    },
  };
}

/**
 * Create a new job role (Admin only).
 */
export async function createJob(jobData) {
  const requiredSkills = Array.isArray(jobData.requiredSkills)
    ? jobData.requiredSkills
    : String(jobData.requiredSkills || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

  const payload = {
    title: jobData.title.trim(),
    company: jobData.company.trim(),
    description: jobData.description.trim(),
    requiredSkills,
    ...(jobData.location ? { location: jobData.location.trim() } : {}),
    ...(jobData.employmentType ? { employmentType: jobData.employmentType } : {}),
    ...(jobData.ctcLpa !== '' && jobData.ctcLpa !== undefined
      ? { ctcLpa: Number(jobData.ctcLpa) }
      : {}),
    ...(jobData.minCgpa !== '' && jobData.minCgpa !== undefined
      ? { minCgpa: Number(jobData.minCgpa) }
      : {}),
    ...(jobData.deadline ? { deadline: jobData.deadline } : {}),
  };

  const res = await api.post('/jobs', payload);
  return normalizeJob(res.data?.data);
}

/**
 * Update an active job role (Admin only).
 */
export async function updateJob(id, updates) {
  const res = await api.patch(`/jobs/${id}`, updates);
  return normalizeJob(res.data?.data);
}

/**
 * Soft-deactivate a job role (Admin only).
 */
export async function deactivateJob(id) {
  const res = await api.delete(`/jobs/${id}`);
  return normalizeJob(res.data?.data);
}
