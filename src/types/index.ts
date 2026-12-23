export type GradeCategory = 'all' | 'grade_5_6' | 'grade_7_8' | 'grade_9_11';

export type PlatformType = 'lego' | 'arduino' | 'raspberry' | 'python' | 'cpp' | 'iot';

export type UserRole = 'admin' | 'teacher' | 'student';

export interface AuthUser {
  id: string;
  name: string;
  username?: string;
  email: string;
  role: UserRole;
  grade?: string;
  gradeCategory?: GradeCategory;
  school?: string;
  xp: number;
  completedLessons: string[];
  completedCourses: string[];
  likedProjects: string[];
  createdAt: string;
}

export interface AuthStatus {
  teacherConfigured: boolean;
  teacherClaimRequired: boolean;
  envPasscodeActive: boolean;
  adminConfigured: boolean;
  adminClaimRequired: boolean;
  envAdminActive: boolean;
  publicStats: {
    courses: number;
    projects: number;
    assignments: number;
    students: number;
  };
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface Lesson {
  id: string;
  title: string;
  durationMinutes: number;
  theory: string;
  hardwareGuide?: {
    components: string[];
    connections: { pinFrom: string; pinTo: string; description: string }[];
  };
  sampleCode?: {
    language: 'cpp' | 'python' | 'blockly';
    code: string;
    explanation: string;
  };
  quiz?: QuizQuestion[];
}

export interface CourseModule {
  id: string;
  title: string;
  lessons: Lesson[];
}

export interface Course {
  id: string;
  title: string;
  gradeLevel: '5-6 сынып' | '7-8 сынып' | '9-11 сынып';
  gradeCategory: GradeCategory;
  platform: PlatformType;
  platformName: string;
  difficulty: 'Бастапқы' | 'Орташа' | 'Күрделі';
  totalLessons: number;
  durationHours: number;
  description: string;
  learningOutcomes: string[];
  prerequisites: string;
  modules: CourseModule[];
  iconType: 'lego' | 'arduino' | 'chip' | 'code' | 'robot';
  createdByName?: string;
}

export interface ProjectComponentItem {
  name: string;
  quantity: string;
  purpose: string;
}

export type ProjectStatus = 'pending' | 'approved' | 'rejected';

export interface ProjectWork {
  id: string;
  title: string;
  authorName: string;
  authorGrade: string;
  gradeCategory: GradeCategory;
  platform: PlatformType;
  platformName: string;
  category: 'Автоматтандыру' | 'Мобильді роботтар' | 'ЖИ және Көру' | 'IoT және Экология' | 'Жарыс роботтары';
  summary: string;
  problemStatement: string;
  hypothesis: string;
  objectives: string[];
  components: ProjectComponentItem[];
  circuitDescription: string;
  codeSnippet: string;
  codeLanguage: 'cpp' | 'python' | 'blockly';
  resultsSummary: string;
  tags: string[];
  likes: number;
  isUserSubmitted?: boolean;
  ownerUserId?: string;
  status?: ProjectStatus;
  gradeScore?: number;
  teacherFeedback?: string;
  reviewedAt?: string;
  createdAt?: string;
}

export interface Assignment {
  id: string;
  title: string;
  description: string;
  gradeCategory: GradeCategory;
  platformName: string;
  ev3Ports?: string;
  steps?: string[];
  questions?: QuizQuestion[];
  dueDate: string;
  maxPoints: number;
  createdById: string;
  createdByName: string;
  createdAt: string;
}

export type SubmissionStatus = 'submitted' | 'graded' | 'returned';

export interface AssignmentSubmission {
  id: string;
  assignmentId: string;
  assignmentTitle?: string;
  maxPoints?: number;
  studentId: string;
  studentName: string;
  studentGrade: string;
  summary: string;
  codeLanguage: 'cpp' | 'python' | 'blockly';
  codeSnippet: string;
  quizAnswers?: number[];
  quizScore?: number;
  quizTotal?: number;
  status: SubmissionStatus;
  score?: number;
  teacherFeedback?: string;
  submittedAt: string;
  gradedAt?: string;
}

export interface ClassTrackingReport {
  gradeCategory: GradeCategory;
  assignments: Assignment[];
  students: {
    id: string;
    name: string;
    username: string;
    grade: string;
    gradeCategory: GradeCategory;
  }[];
  submissions: AssignmentSubmission[];
  summary: {
    totalStudents: number;
    totalAssignments: number;
    submittedPairs: number;
    gradedPairs: number;
    completionPercent: number;
    averageScorePercent: number | null;
  };
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  gradeCategory: GradeCategory;
  authorName: string;
  createdAt: string;
}

export interface TeacherOverview {
  totalStudents: number;
  totalCourses: number;
  totalProjects: number;
  pendingProjects: number;
  totalAssignments: number;
  ungradedSubmissions: number;
  averageSubmissionScore: number | null;
  recentSubmissions: AssignmentSubmission[];
  recentPendingProjects: ProjectWork[];
}

export interface StudentRosterItem {
  id: string;
  name: string;
  username: string;
  email: string;
  grade: string;
  gradeCategory: GradeCategory;
  school: string;
  xp: number;
  completedLessonsCount: number;
  completedCoursesCount: number;
  submittedProjectsCount: number;
  submissionsCount: number;
  gradedCount: number;
  averageScore: number | null;
  createdAt: string;
}

export interface IssuedStudentCredential {
  id: string;
  name: string;
  grade: string;
  school: string;
  username: string;
  password: string;
}

export interface AdminUserRow {
  id: string;
  name: string;
  username: string;
  email: string;
  role: UserRole;
  grade: string;
  gradeCategory: GradeCategory;
  school: string;
  xp: number;
  completedLessonsCount: number;
  submissionsCount: number;
  projectsCount: number;
  createdAt: string;
}

export interface IssuedUserCredential {
  id: string;
  name: string;
  role: UserRole;
  username: string;
  email: string;
  password: string;
}

export interface AdminOverview {
  totalUsers: number;
  totalAdmins: number;
  totalTeachers: number;
  totalStudents: number;
  totalCourses: number;
  totalAssignments: number;
  totalProjects: number;
  pendingProjects: number;
  approvedProjects: number;
  totalSubmissions: number;
  ungradedSubmissions: number;
  totalAnnouncements: number;
  recentUsers: AdminUserRow[];
  recentSubmissions: AssignmentSubmission[];
  recentPendingProjects: ProjectWork[];
}

export interface UserProgress {
  xp: number;
  completedLessons: string[];
  completedCourses: string[];
  submittedProjects: string[];
  likedProjects: string[];
}
