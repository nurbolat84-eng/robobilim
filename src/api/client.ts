import type {
  AdminOverview,
  AdminUserRow,
  Announcement,
  Assignment,
  AssignmentSubmission,
  AuthStatus,
  AuthUser,
  ClassTrackingReport,
  Course,
  GradeCategory,
  IssuedStudentCredential,
  IssuedUserCredential,
  Lesson,
  PlatformType,
  ProjectStatus,
  ProjectWork,
  QuizQuestion,
  StudentRosterItem,
  TeacherOverview,
  UserRole,
} from '../types';

let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string> | undefined) ?? {}),
  };

  if (inMemoryToken) {
    headers.Authorization = `Bearer ${inMemoryToken}`;
  }

  const response = await fetch(path, {
    ...options,
    headers,
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      typeof (payload as { error?: unknown }).error === 'string'
        ? (payload as { error: string }).error
        : 'Серверлік сұраныс орындалмады.';
    throw new Error(message);
  }

  return payload as T;
}

export const api = {
  getAuthStatus: () => apiRequest<AuthStatus>('/api/auth/status'),

  teacherSetup: (body: { name: string; username?: string; email: string; password: string; school: string }) =>
    apiRequest<{ token: string; user: AuthUser }>('/api/auth/teacher-setup', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  register: (body: {
    role: 'student' | 'teacher';
    name: string;
    username?: string;
    email?: string;
    password: string;
    grade?: string;
    gradeCategory?: GradeCategory;
    school?: string;
    accessCode?: string;
  }) =>
    apiRequest<{ token: string; user: AuthUser }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  registerStudent: (body: {
    name: string;
    username?: string;
    email?: string;
    password: string;
    grade: string;
    gradeCategory: GradeCategory;
    school: string;
  }) =>
    apiRequest<{ token: string; user: AuthUser }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ ...body, role: 'student' }),
    }),

  login: (body: {
    identifier?: string;
    email?: string;
    password?: string;
    accessCode?: string;
    name?: string;
    school?: string;
    expectedRole: UserRole;
  }) =>
    apiRequest<{ token: string; user: AuthUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  logout: () =>
    apiRequest<{ ok: boolean }>('/api/auth/logout', {
      method: 'POST',
    }),

  me: () => apiRequest<{ user: AuthUser }>('/api/auth/me'),

  updateMyCredentials: (body: {
    currentPassword: string;
    username?: string;
    newPassword?: string;
  }) =>
    apiRequest<{ user: AuthUser }>('/api/auth/me/credentials', {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  getCourses: (grade: GradeCategory = 'all') =>
    apiRequest<{ courses: Course[] }>(`/api/courses?grade=${encodeURIComponent(grade)}`),

  createCourse: (body: {
    title: string;
    description: string;
    gradeLevel: Course['gradeLevel'];
    platform: PlatformType;
    platformName: string;
    difficulty: Course['difficulty'];
    durationHours: number;
    iconType: Course['iconType'];
    learningOutcomes: string[];
    prerequisites: string;
    firstLessonTitle: string;
    firstLessonTheory: string;
    firstLessonCode: string;
    firstLessonLanguage: 'cpp' | 'python' | 'blockly';
  }) =>
    apiRequest<{ course: Course }>('/api/courses', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  addLesson: (
    courseId: string,
    body: {
      title: string;
      theory: string;
      durationMinutes: number;
      sampleCode?: string;
      sampleExplanation?: string;
      codeLanguage?: 'cpp' | 'python' | 'blockly';
    },
  ) =>
    apiRequest<{ course: Course; lesson: Lesson }>(`/api/courses/${encodeURIComponent(courseId)}/lessons`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  deleteCourse: (courseId: string) =>
    apiRequest<{ ok: boolean }>(`/api/courses/${encodeURIComponent(courseId)}`, {
      method: 'DELETE',
    }),

  completeLesson: (courseId: string, lessonId: string) =>
    apiRequest<{ user: AuthUser }>(
      `/api/courses/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(lessonId)}/complete`,
      { method: 'POST' },
    ),

  getProjects: () => apiRequest<{ projects: ProjectWork[] }>('/api/projects'),

  createProject: (body: Partial<ProjectWork>) =>
    apiRequest<{ project: ProjectWork; user: AuthUser }>('/api/projects', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  toggleProjectLike: (projectId: string) =>
    apiRequest<{ project: ProjectWork; user: AuthUser }>(
      `/api/projects/${encodeURIComponent(projectId)}/like`,
      { method: 'POST' },
    ),

  reviewProject: (
    projectId: string,
    body: { status: ProjectStatus; gradeScore?: number; teacherFeedback: string },
  ) =>
    apiRequest<{ project: ProjectWork }>(`/api/projects/${encodeURIComponent(projectId)}/review`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  deleteProject: (projectId: string) =>
    apiRequest<{ ok: boolean }>(`/api/projects/${encodeURIComponent(projectId)}`, {
      method: 'DELETE',
    }),

  getAssignments: (grade: GradeCategory = 'all') =>
    apiRequest<{ assignments: Assignment[] }>(`/api/assignments?grade=${encodeURIComponent(grade)}`),

  createAssignment: (body: {
    title: string;
    description: string;
    gradeCategory: GradeCategory;
    platformName: string;
    ev3Ports?: string;
    steps?: string[];
    questions?: QuizQuestion[];
    dueDate: string;
    maxPoints: number;
  }) =>
    apiRequest<{ assignment: Assignment }>('/api/assignments', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  deleteAssignment: (assignmentId: string) =>
    apiRequest<{ ok: boolean }>(`/api/assignments/${encodeURIComponent(assignmentId)}`, {
      method: 'DELETE',
    }),

  getSubmissions: () => apiRequest<{ submissions: AssignmentSubmission[] }>('/api/submissions'),

  submitAssignment: (
    assignmentId: string,
    body: {
      summary: string;
      codeLanguage: 'cpp' | 'python' | 'blockly';
      codeSnippet: string;
      quizAnswers?: number[];
    },
  ) =>
    apiRequest<{ submission: AssignmentSubmission; assignment?: Assignment; user: AuthUser }>(
      `/api/assignments/${encodeURIComponent(assignmentId)}/submit`,
      {
        method: 'POST',
        body: JSON.stringify(body),
      },
    ),

  gradeSubmission: (
    submissionId: string,
    body: { status: 'graded' | 'returned'; score?: number; teacherFeedback: string },
  ) =>
    apiRequest<{ submission: AssignmentSubmission }>(
      `/api/submissions/${encodeURIComponent(submissionId)}/grade`,
      {
        method: 'PATCH',
        body: JSON.stringify(body),
      },
    ),

  getTeacherOverview: () => apiRequest<{ overview: TeacherOverview }>('/api/teacher/overview'),

  getTeacherTracking: (grade: GradeCategory = 'all') =>
    apiRequest<{ report: ClassTrackingReport }>(
      `/api/teacher/tracking?grade=${encodeURIComponent(grade)}`,
    ),

  getTeacherStudents: () => apiRequest<{ students: StudentRosterItem[] }>('/api/teacher/students'),

  createStudentAccount: (body: {
    name: string;
    grade: string;
    school?: string;
    username?: string;
    password?: string;
  }) =>
    apiRequest<{ student: AuthUser; credentials: IssuedStudentCredential }>('/api/teacher/students', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  bulkCreateStudents: (body: {
    defaultGrade: string;
    defaultSchool?: string;
    students: { name: string; grade?: string; school?: string }[];
  }) =>
    apiRequest<{ createdCount: number; credentials: IssuedStudentCredential[] }>(
      '/api/teacher/students/bulk',
      {
        method: 'POST',
        body: JSON.stringify(body),
      },
    ),

  updateStudentAccount: (
    studentId: string,
    body: { name?: string; grade?: string; school?: string; username?: string },
  ) =>
    apiRequest<{ student: AuthUser }>(`/api/teacher/students/${encodeURIComponent(studentId)}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  resetStudentPassword: (studentId: string, password?: string) =>
    apiRequest<{ credentials: IssuedStudentCredential }>(
      `/api/teacher/students/${encodeURIComponent(studentId)}/password`,
      {
        method: 'PATCH',
        body: JSON.stringify({ password }),
      },
    ),

  deleteStudentAccount: (studentId: string) =>
    apiRequest<{ ok: boolean }>(`/api/teacher/students/${encodeURIComponent(studentId)}`, {
      method: 'DELETE',
    }),

  getAnnouncements: () => apiRequest<{ announcements: Announcement[] }>('/api/announcements'),

  createAnnouncement: (body: { title: string; body: string; gradeCategory: GradeCategory }) =>
    apiRequest<{ announcement: Announcement }>('/api/announcements', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  deleteAnnouncement: (announcementId: string) =>
    apiRequest<{ ok: boolean }>(`/api/announcements/${encodeURIComponent(announcementId)}`, {
      method: 'DELETE',
    }),

  // --- ADMIN API ---
  getAdminOverview: () => apiRequest<{ overview: AdminOverview }>('/api/admin/overview'),

  getAdminUsers: () => apiRequest<{ users: AdminUserRow[] }>('/api/admin/users'),

  createAdminUser: (body: {
    name: string;
    role: UserRole;
    username?: string;
    email?: string;
    password?: string;
    grade?: string;
    school?: string;
  }) =>
    apiRequest<{ user: AdminUserRow; credentials: IssuedUserCredential }>('/api/admin/users', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  bulkCreateAdminUsers: (body: {
    role: 'student' | 'teacher';
    defaultGrade?: string;
    defaultSchool?: string;
    entries: { name: string; grade?: string; school?: string; email?: string; username?: string }[];
  }) =>
    apiRequest<{
      createdCount: number;
      skipped: { line: string; reason: string }[];
      credentials: IssuedUserCredential[];
    }>('/api/admin/users/bulk', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updateAdminUser: (
    userId: string,
    body: {
      name?: string;
      role?: UserRole;
      username?: string;
      email?: string;
      grade?: string;
      school?: string;
    },
  ) =>
    apiRequest<{ user: AdminUserRow }>(`/api/admin/users/${encodeURIComponent(userId)}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  resetAdminUserPassword: (userId: string, password?: string) =>
    apiRequest<{ credentials: IssuedUserCredential }>(
      `/api/admin/users/${encodeURIComponent(userId)}/password`,
      {
        method: 'PATCH',
        body: JSON.stringify({ password }),
      },
    ),

  deleteAdminUser: (userId: string) =>
    apiRequest<{ ok: boolean }>(`/api/admin/users/${encodeURIComponent(userId)}`, {
      method: 'DELETE',
    }),

  updateAdminSelfCredentials: (body: {
    currentPassword: string;
    username?: string;
    newPassword?: string;
  }) =>
    apiRequest<{ user: AuthUser }>('/api/admin/self/credentials', {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  getAdminSubmissions: () =>
    apiRequest<{ submissions: AssignmentSubmission[] }>('/api/admin/submissions'),

  deleteAdminSubmission: (submissionId: string) =>
    apiRequest<{ ok: boolean }>(`/api/admin/submissions/${encodeURIComponent(submissionId)}`, {
      method: 'DELETE',
    }),
};
