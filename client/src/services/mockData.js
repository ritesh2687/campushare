export const MOCK_JOBS = [
  {
    id: 'job-101',
    title: 'Software Development Engineer - I',
    company: 'TechNova Systems',
    location: 'Bengaluru (Hybrid)',
    ctcLpa: 14.5,
    minCgpa: 7.5,
    deadline: '2026-12-28',
    applicantsCount: 142,
    requiredSkills: ['JavaScript', 'React', 'Node.js', 'SQL', 'Data Structures'],
    description:
      'Build scalable full-stack web applications using React, Node.js, and PostgreSQL. Strong fundamentals in DSA and REST API design required.',
    createdAt: '2026-12-10T09:00:00Z',
  },
  {
    id: 'job-102',
    title: 'Associate Cloud & DevOps Engineer',
    company: 'CloudScale India',
    location: 'Hyderabad (On-site)',
    ctcLpa: 12.0,
    minCgpa: 7.0,
    deadline: '2027-01-05',
    applicantsCount: 89,
    requiredSkills: ['Linux', 'Docker', 'AWS', 'CI/CD', 'Python'],
    description:
      'Automate cloud infrastructure, containerize microservices with Docker, and maintain CI/CD pipelines across staging and production.',
    createdAt: '2026-12-12T11:30:00Z',
  },
  {
    id: 'job-103',
    title: 'Data Analyst Trainee',
    company: 'FinMetric Analytics',
    location: 'Pune (Remote)',
    ctcLpa: 9.5,
    minCgpa: 6.5,
    deadline: '2027-01-10',
    applicantsCount: 175,
    requiredSkills: ['Python', 'SQL', 'Pandas', 'Statistics', 'Power BI'],
    description:
      'Analyze placement and financial datasets, write optimized SQL queries, and build executive dashboards for business stakeholders.',
    createdAt: '2026-12-14T08:15:00Z',
  },
  {
    id: 'job-104',
    title: 'Frontend Product Engineer',
    company: 'PixelCraft Labs',
    location: 'Gurugram (Hybrid)',
    ctcLpa: 11.2,
    minCgpa: 7.0,
    deadline: '2027-01-15',
    applicantsCount: 118,
    requiredSkills: ['React', 'TypeScript', 'Tailwind CSS', 'Accessibility', 'REST APIs'],
    description:
      'Craft accessible, responsive user interfaces with React and Tailwind CSS while collaborating closely with product designers.',
    createdAt: '2026-12-15T14:20:00Z',
  },
  {
    id: 'job-105',
    title: 'Backend Platform Intern (FTE Track)',
    company: 'Veritas Pay',
    location: 'Mumbai (On-site)',
    ctcLpa: 16.0,
    minCgpa: 8.0,
    deadline: '2027-01-20',
    applicantsCount: 210,
    requiredSkills: ['Node.js', 'Express', 'MongoDB', 'Redis', 'System Design'],
    description:
      'Design low-latency payment APIs, implement idempotent webhooks, and optimize database indexing for high-throughput services.',
    createdAt: '2026-12-16T10:45:00Z',
  },
  {
    id: 'job-106',
    title: 'QA Automation Engineer',
    company: 'ShieldSoft Technologies',
    location: 'Chennai (Hybrid)',
    ctcLpa: 8.5,
    minCgpa: 6.5,
    deadline: '2027-01-25',
    applicantsCount: 64,
    requiredSkills: ['JavaScript', 'Playwright', 'API Testing', 'Git', 'CI/CD'],
    description:
      'Write end-to-end automated test suites, validate REST API contracts, and integrate regression checks into GitHub Actions.',
    createdAt: '2026-12-17T16:00:00Z',
  },
];

export const MOCK_SCANS = [
  {
    id: 'scan-1',
    jobId: 'job-101',
    jobTitle: 'Software Development Engineer - I',
    company: 'TechNova Systems',
    fileName: 'aarav_sharma_resume.pdf',
    heuristicScore: 82,
    matchedSkills: ['JavaScript', 'React', 'Node.js', 'SQL'],
    missingSkills: ['Data Structures'],
    summary:
      'Strong full-stack project alignment. Adding measurable complexity metrics for DSA coursework would improve alignment.',
    scannedAt: '2026-12-16T15:30:00Z',
  },
  {
    id: 'scan-2',
    jobId: 'job-104',
    jobTitle: 'Frontend Product Engineer',
    company: 'PixelCraft Labs',
    fileName: 'aarav_sharma_resume.pdf',
    heuristicScore: 74,
    matchedSkills: ['React', 'Tailwind CSS', 'REST APIs'],
    missingSkills: ['TypeScript', 'Accessibility'],
    summary:
      'Good React and styling coverage. Highlight WCAG/ARIA accessibility work and TypeScript migration experience.',
    scannedAt: '2026-12-17T11:10:00Z',
  },
  {
    id: 'scan-3',
    jobId: 'job-105',
    jobTitle: 'Backend Platform Intern (FTE Track)',
    company: 'Veritas Pay',
    fileName: 'aarav_backend_v2.pdf',
    heuristicScore: 68,
    matchedSkills: ['Node.js', 'Express', 'MongoDB'],
    missingSkills: ['Redis', 'System Design'],
    summary:
      'Solid Express/MongoDB foundation. Consider documenting caching strategies or concurrency handling in your projects.',
    scannedAt: '2026-12-18T09:05:00Z',
  },
];

export const MOCK_INTERVIEW_QUESTIONS = {
  'job-101': [
    'Walk me through a full-stack project where you designed both the React frontend and REST API. What trade-offs did you make?',
    'How do you prevent unnecessary re-renders in a complex React dashboard with frequent state updates?',
    'Explain how indexing works in SQL databases and when an index might actually hurt write performance.',
    'Suppose an API endpoint suddenly starts timing out under load. How would you diagnose and mitigate the bottleneck?',
    'Tell me about a challenging bug you resolved recently. How did you isolate the root cause?',
  ],
  default: [
    'Introduce yourself and highlight one technical project that best demonstrates your readiness for this role.',
    'Describe a time you had to learn a new technology or framework under a tight deadline.',
    'How do you structure error handling and validation when building or consuming APIs?',
    'If two teammates disagree on an architectural approach, how do you help the team reach a decision?',
    'What is one area of your technical skill set you are actively improving right now, and how?',
  ],
};

export const MOCK_ANALYTICS = {
  totalStudents: 320,
  studentsScanned: 248,
  averageReadinessScore: 73,
  activeJobRoles: 6,
  placementReadyCount: 164,
  skillGaps: [
    { skill: 'System Design', missingPercent: 64 },
    { skill: 'TypeScript', missingPercent: 52 },
    { skill: 'Docker & CI/CD', missingPercent: 48 },
    { skill: 'SQL Optimization', missingPercent: 39 },
    { skill: 'Accessibility (a11y)', missingPercent: 34 },
  ],
  departmentBreakdown: [
    { department: 'CSE', avgScore: 78, students: 140 },
    { department: 'IT', avgScore: 74, students: 95 },
    { department: 'ECE', avgScore: 66, students: 85 },
  ],
};
