import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  LayoutDashboard,
  Users,
  ClipboardCheck,
  Cpu,
  BookOpen,
  Bell,
  LogOut,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Search,
  X,
  UserPlus,
  KeyRound,
  Pencil,
  HardDrive,
} from 'lucide-react';
import type {
  Announcement,
  Assignment,
  AssignmentSubmission,
  AuthUser,
  ClassTrackingReport,
  Course,
  GradeCategory,
  IssuedStudentCredential,
  PlatformType,
  ProjectStatus,
  ProjectWork,
  QuizQuestion,
  StudentRosterItem,
  TeacherOverview,
} from '../types';
import { api } from '../api/client';
import { ProjectDetailModal } from '../components/ProjectDetailModal';
import {
  AddStudentModal,
  BulkImportStudentsModal,
  CredentialsModal,
  EditStudentModal,
  ResetStudentPasswordModal,
} from '../components/TeacherStudentModals';
import { GoogleDrivePanel } from '../components/GoogleDrivePanel';

interface TeacherPageProps {
  user: AuthUser;
  onLogout: () => void;
}

type TeacherTab =
  | 'overview'
  | 'students'
  | 'assignments'
  | 'projects'
  | 'courses'
  | 'announcements'
  | 'drive';

function gradeLabel(category: GradeCategory): string {
  if (category === 'grade_5_6') return '5–6 сынып';
  if (category === 'grade_7_8') return '7–8 сынып';
  if (category === 'grade_9_11') return '9–11 сынып';
  return 'Барлық сыныптар';
}

function formatDateKk(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('kk-KZ', { year: 'numeric', month: 'short', day: 'numeric' });
}

export const TeacherPage: React.FC<TeacherPageProps> = ({ user, onLogout }) => {
  const [activeTab, setActiveTab] = useState<TeacherTab>('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [overview, setOverview] = useState<TeacherOverview | null>(null);
  const [students, setStudents] = useState<StudentRosterItem[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [submissions, setSubmissions] = useState<AssignmentSubmission[]>([]);
  const [projects, setProjects] = useState<ProjectWork[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);

  // Filters
  const [studentSearch, setStudentSearch] = useState('');
  const [studentGradeFilter, setStudentGradeFilter] = useState<GradeCategory>('all');
  const [projectStatusFilter, setProjectStatusFilter] = useState<'all' | ProjectStatus>('all');

  // Modals / Drawers
  const [gradingSubmission, setGradingSubmission] = useState<AssignmentSubmission | null>(null);
  const [gradeScoreInput, setGradeScoreInput] = useState('90');
  const [gradeFeedbackInput, setGradeFeedbackInput] = useState('');
  const [gradeBusy, setGradeBusy] = useState(false);

  const [reviewingProject, setReviewingProject] = useState<ProjectWork | null>(null);
  const [projectScoreInput, setProjectScoreInput] = useState('95');
  const [projectFeedbackInput, setProjectFeedbackInput] = useState('');
  const [projectBusy, setProjectBusy] = useState(false);
  const [previewProject, setPreviewProject] = useState<ProjectWork | null>(null);

  // Student database modals
  const [showAddStudent, setShowAddStudent] = useState(false);
  const [showBulkImport, setShowBulkImport] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentRosterItem | null>(null);
  const [resetPasswordStudent, setResetPasswordStudent] = useState<StudentRosterItem | null>(null);
  const [issuedCredentials, setIssuedCredentials] = useState<IssuedStudentCredential[]>([]);
  const [credentialsTitle, setCredentialsTitle] = useState('');
  const [confirmDeleteStudent, setConfirmDeleteStudent] = useState<StudentRosterItem | null>(null);

  // Assignments sub-view & tracking
  const [assignmentSubTab, setAssignmentSubTab] = useState<'results' | 'manage' | 'queue'>('results');
  const [trackingGrade, setTrackingGrade] = useState<GradeCategory>('grade_7_8');
  const trackingGradeRef = useRef<GradeCategory>('grade_7_8');
  trackingGradeRef.current = trackingGrade;
  const [trackingReport, setTrackingReport] = useState<ClassTrackingReport | null>(null);
  const [trackingLoading, setTrackingLoading] = useState(false);

  // Create Assignment form
  const [asgTitle, setAsgTitle] = useState('');
  const [asgDesc, setAsgDesc] = useState('');
  const [asgGrade, setAsgGrade] = useState<GradeCategory>('grade_7_8');
  const [asgPlatform, setAsgPlatform] = useState('LEGO Mindstorms EV3');
  const [asgEv3Ports, setAsgEv3Ports] = useState('');
  const [asgStepsText, setAsgStepsText] = useState('');
  const [asgQuestions, setAsgQuestions] = useState<
    { question: string; options: string[]; correctIndex: number; explanation: string }[]
  >([]);
  const [asgDueDate, setAsgDueDate] = useState('2027-01-20');
  const [asgMaxPoints, setAsgMaxPoints] = useState('100');

  // Create Course form
  const [showNewCourseForm, setShowNewCourseForm] = useState(false);
  const [courseTitle, setCourseTitle] = useState('');
  const [courseDesc, setCourseDesc] = useState('');
  const [courseGradeLevel, setCourseGradeLevel] = useState<Course['gradeLevel']>('7-8 сынып');
  const [coursePlatform, setCoursePlatform] = useState<PlatformType>('arduino');
  const [coursePlatformName, setCoursePlatformName] = useState('Arduino Uno / C++');
  const [courseDifficulty, setCourseDifficulty] = useState<Course['difficulty']>('Орташа');
  const [courseHours, setCourseHours] = useState('16');
  const [firstLessonTitle, setFirstLessonTitle] = useState('');
  const [firstLessonTheory, setFirstLessonTheory] = useState('');
  const [firstLessonCode, setFirstLessonCode] = useState('');

  // Add Lesson Modal
  const [lessonTargetCourse, setLessonTargetCourse] = useState<Course | null>(null);
  const [newLessonTitle, setNewLessonTitle] = useState('');
  const [newLessonTheory, setNewLessonTheory] = useState('');
  const [newLessonDuration, setNewLessonDuration] = useState('45');
  const [newLessonCodeLang, setNewLessonCodeLang] = useState<'cpp' | 'python' | 'blockly'>('cpp');
  const [newLessonCode, setNewLessonCode] = useState('');

  // Announcement form
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annGrade, setAnnGrade] = useState<GradeCategory>('all');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const loadTracking = useCallback(async (grade: GradeCategory) => {
    setTrackingLoading(true);
    try {
      const res = await api.getTeacherTracking(grade);
      setTrackingReport(res.report);
    } catch {
      // keep existing error reporting in loadAll
    } finally {
      setTrackingLoading(false);
    }
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ov, st, asg, sub, prj, crs, ann, trk] = await Promise.all([
        api.getTeacherOverview(),
        api.getTeacherStudents(),
        api.getAssignments('all'),
        api.getSubmissions(),
        api.getProjects(),
        api.getCourses('all'),
        api.getAnnouncements(),
        api.getTeacherTracking(trackingGradeRef.current),
      ]);
      setOverview(ov.overview);
      setStudents(st.students);
      setAssignments(asg.assignments);
      setSubmissions(sub.submissions);
      setProjects(prj.projects);
      setCourses(crs.courses);
      setAnnouncements(ann.announcements);
      setTrackingReport(trk.report);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Деректерді жүктеу сәтсіз болды.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      const matchesGrade = studentGradeFilter === 'all' || s.gradeCategory === studentGradeFilter;
      const q = studentSearch.toLowerCase();
      const matchesSearch =
        s.name.toLowerCase().includes(q) ||
        s.username.toLowerCase().includes(q) ||
        s.grade.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.school.toLowerCase().includes(q);
      return matchesGrade && matchesSearch;
    });
  }, [students, studentGradeFilter, studentSearch]);

  const handleCreateStudent = async (payload: {
    name: string;
    grade: string;
    school?: string;
    username?: string;
    password?: string;
  }) => {
    const res = await api.createStudentAccount(payload);
    setShowAddStudent(false);
    setCredentialsTitle('Жаңа оқушының логині мен құпиясөзі');
    setIssuedCredentials([res.credentials]);
    await loadAll();
    showToast(`${res.credentials.name} үшін аккаунт ашылды!`);
  };

  const handleBulkImportStudents = async (payload: {
    defaultGrade: string;
    defaultSchool?: string;
    students: { name: string; grade?: string; school?: string }[];
  }) => {
    const res = await api.bulkCreateStudents(payload);
    setShowBulkImport(false);
    setCredentialsTitle(`${res.createdCount} оқушының логиндері мен құпиясөздері`);
    setIssuedCredentials(res.credentials);
    await loadAll();
    showToast(`${res.createdCount} оқушы базаға қосылды!`);
  };

  const handleUpdateStudent = async (
    id: string,
    payload: { name: string; grade: string; school: string; username: string },
  ) => {
    await api.updateStudentAccount(id, payload);
    setEditingStudent(null);
    await loadAll();
    showToast('Оқушы деректері жаңартылды.');
  };

  const handleResetStudentPassword = async (
    student: StudentRosterItem,
    customPassword?: string,
  ) => {
    const res = await api.resetStudentPassword(student.id, customPassword);
    setResetPasswordStudent(null);
    setCredentialsTitle(`${student.name} — жаңа құпиясөз`);
    setIssuedCredentials([res.credentials]);
    showToast('Жаңа құпиясөз жасалды.');
  };

  const handleUpdateIssuedCredential = async (
    cred: IssuedStudentCredential,
    next: { username: string; password: string },
  ) => {
    let finalUsername = cred.username;
    let finalPassword = cred.password;

    if (next.username !== cred.username) {
      const res = await api.updateStudentAccount(cred.id, { username: next.username });
      finalUsername = res.student.username ?? next.username;
    }

    if (next.password !== cred.password) {
      const res = await api.resetStudentPassword(
        cred.id,
        next.password.length > 0 ? next.password : undefined,
      );
      finalPassword = res.credentials.password;
    }

    setIssuedCredentials((prev) =>
      prev.map((item) =>
        item.id === cred.id
          ? { ...item, username: finalUsername, password: finalPassword }
          : item,
      ),
    );
    await loadAll();
    showToast(`${cred.name}: логин мен құпиясөз жаңартылды.`);
  };

  const handleDeleteStudent = async (student: StudentRosterItem) => {
    try {
      await api.deleteStudentAccount(student.id);
      setConfirmDeleteStudent(null);
      await loadAll();
      showToast(`${student.name} базадан өшірілді.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Оқушыны өшіру сәтсіз болды.');
    }
  };

  const filteredProjects = useMemo(() => {
    if (projectStatusFilter === 'all') return projects;
    return projects.filter((p) => (p.status ?? 'approved') === projectStatusFilter);
  }, [projects, projectStatusFilter]);

  const handleAddQuizDraft = () => {
    if (asgQuestions.length >= 10) return;
    setAsgQuestions((prev) => [
      ...prev,
      { question: '', options: ['', '', ''], correctIndex: 0, explanation: '' },
    ]);
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const steps = asgStepsText
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length > 0);
      const questions: QuizQuestion[] = asgQuestions
        .map((q, idx) => ({
          id: `draft-${idx}`,
          question: q.question.trim(),
          options: q.options.map((o) => o.trim()).filter((o) => o.length > 0),
          correctIndex: q.correctIndex,
          explanation: q.explanation.trim(),
        }))
        .filter((q) => q.question.length >= 3 && q.options.length >= 2)
        .map((q) => ({
          ...q,
          correctIndex: Math.min(q.correctIndex, q.options.length - 1),
        }));

      await api.createAssignment({
        title: asgTitle,
        description: asgDesc,
        gradeCategory: asgGrade,
        platformName: asgPlatform,
        ...(asgEv3Ports.trim() ? { ev3Ports: asgEv3Ports.trim() } : {}),
        ...(steps.length > 0 ? { steps } : {}),
        ...(questions.length > 0 ? { questions } : {}),
        dueDate: asgDueDate,
        maxPoints: Number(asgMaxPoints) || 100,
      });
      setAsgTitle('');
      setAsgDesc('');
      setAsgEv3Ports('');
      setAsgStepsText('');
      setAsgQuestions([]);
      await loadAll();
      showToast('Жаңа тапсырма жарияланды!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Тапсырма құру сәтсіз болды.');
    }
  };

  const handleDeleteAssignment = async (id: string) => {
    try {
      await api.deleteAssignment(id);
      await loadAll();
      showToast('Тапсырма өшірілді.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Өшіру сәтсіз болды.');
    }
  };

  const handleGradeSubmission = async (status: 'graded' | 'returned') => {
    if (!gradingSubmission) return;
    setGradeBusy(true);
    try {
      await api.gradeSubmission(gradingSubmission.id, {
        status,
        score: status === 'graded' ? Number(gradeScoreInput) : undefined,
        teacherFeedback: gradeFeedbackInput,
      });
      setGradingSubmission(null);
      await loadAll();
      showToast(status === 'graded' ? 'Баға серверде сақталды!' : 'Жұмыс түзетуге қайтарылды.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Бағалау сәтсіз болды.');
    } finally {
      setGradeBusy(false);
    }
  };

  const handleReviewProject = async (status: ProjectStatus) => {
    if (!reviewingProject) return;
    setProjectBusy(true);
    try {
      await api.reviewProject(reviewingProject.id, {
        status,
        gradeScore: status === 'approved' ? Number(projectScoreInput) : undefined,
        teacherFeedback: projectFeedbackInput,
      });
      setReviewingProject(null);
      await loadAll();
      showToast(
        status === 'approved'
          ? 'Жоба бекітіліп, оқушылар каталогына шығарылды!'
          : 'Жоба түзетуге қайтарылды.',
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Тексеру сәтсіз болды.');
    } finally {
      setProjectBusy(false);
    }
  };

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    const iconType: Course['iconType'] =
      coursePlatform === 'lego'
        ? 'lego'
        : coursePlatform === 'raspberry'
          ? 'chip'
          : coursePlatform === 'python'
            ? 'code'
            : 'arduino';
    try {
      await api.createCourse({
        title: courseTitle,
        description: courseDesc,
        gradeLevel: courseGradeLevel,
        platform: coursePlatform,
        platformName: coursePlatformName,
        difficulty: courseDifficulty,
        durationHours: Number(courseHours) || 12,
        iconType,
        learningOutcomes: [
          'Теориялық және практикалық негіздерді меңгеру',
          'Кодты нақты құрылғыда немесе симуляторда сынау',
        ],
        prerequisites: 'Базалық дайындық жеткілікті.',
        firstLessonTitle: firstLessonTitle || '1-сабақ: Кіріспе',
        firstLessonTheory: firstLessonTheory || courseDesc,
        firstLessonCode,
        firstLessonLanguage: coursePlatform === 'python' ? 'python' : coursePlatform === 'lego' ? 'blockly' : 'cpp',
      });
      setShowNewCourseForm(false);
      setCourseTitle('');
      setCourseDesc('');
      setFirstLessonTitle('');
      setFirstLessonTheory('');
      setFirstLessonCode('');
      await loadAll();
      showToast('Жаңа курс серверге қосылды!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Курс қосу сәтсіз болды.');
    }
  };

  const handleAddLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lessonTargetCourse) return;
    try {
      await api.addLesson(lessonTargetCourse.id, {
        title: newLessonTitle,
        theory: newLessonTheory,
        durationMinutes: Number(newLessonDuration) || 45,
        codeLanguage: newLessonCodeLang,
        sampleCode: newLessonCode || undefined,
      });
      setLessonTargetCourse(null);
      setNewLessonTitle('');
      setNewLessonTheory('');
      setNewLessonCode('');
      await loadAll();
      showToast('Сабақ курсқа сәтті қосылды!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Сабақ қосу сәтсіз болды.');
    }
  };

  const handleDeleteCourse = async (courseId: string) => {
    try {
      await api.deleteCourse(courseId);
      await loadAll();
      showToast('Курс өшірілді.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Өшіру сәтсіз болды.');
    }
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createAnnouncement({
        title: annTitle,
        body: annBody,
        gradeCategory: annGrade,
      });
      setAnnTitle('');
      setAnnBody('');
      await loadAll();
      showToast('Хабарландыру жарияланды!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Жариялау сәтсіз болды.');
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    try {
      await api.deleteAnnouncement(id);
      await loadAll();
      showToast('Хабарландыру өшірілді.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Өшіру сәтсіз болды.');
    }
  };

  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-100 flex flex-col">
      {/* 3-zone Teacher Header */}
      <header className="sticky top-0 z-40 w-full bg-[#0d161b]/95 backdrop-blur border-b border-emerald-900/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="flex items-center gap-2.5 shrink-0"
          >
            <div className="w-9 h-9 rounded-lg bg-emerald-600/20 border border-emerald-500/35 flex items-center justify-center text-emerald-400">
              <Bot className="w-5 h-5" />
            </div>
            <span className="text-lg font-bold tracking-tight text-white whitespace-nowrap">
              RoboBilim
            </span>
          </button>

          <nav className="hidden lg:flex items-center gap-5 text-sm font-medium">
            {[
              { id: 'overview' as const, label: 'Шолу', icon: LayoutDashboard },
              { id: 'students' as const, label: 'Оқушылар', icon: Users },
              { id: 'assignments' as const, label: 'Тапсырмалар', icon: ClipboardCheck },
              { id: 'projects' as const, label: 'Жобалар', icon: Cpu },
              { id: 'courses' as const, label: 'Курстар', icon: BookOpen },
              { id: 'announcements' as const, label: 'Хабарландыру', icon: Bell },
              { id: 'drive' as const, label: 'Drive', icon: HardDrive },
            ].map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-1.5 pb-0.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-emerald-400 border-emerald-400'
                      : 'text-slate-300 border-transparent hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onLogout}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-slate-800/80 hover:bg-slate-800 border border-slate-700 rounded-lg transition-colors whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Шығу</span>
            </button>
          </div>
        </div>

        {/* Mobile nav */}
        <div className="lg:hidden flex items-center justify-between border-t border-slate-800/70 px-2 py-2 text-xs overflow-x-auto gap-1">
          {[
            { id: 'overview' as const, label: 'Шолу' },
            { id: 'students' as const, label: 'Оқушы' },
            { id: 'assignments' as const, label: 'Тапсырма' },
            { id: 'projects' as const, label: 'Жоба' },
            { id: 'courses' as const, label: 'Курс' },
            { id: 'announcements' as const, label: 'Хабар' },
            { id: 'drive' as const, label: 'Drive' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`px-2 py-1 rounded whitespace-nowrap ${
                activeTab === item.id ? 'text-emerald-400 font-semibold' : 'text-slate-400'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      {/* Teacher Identity Strip */}
      <div className="bg-emerald-950/20 border-b border-emerald-900/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-white font-semibold">{user.name}</span>
            {user.username && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-emerald-300">{user.username}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="text-emerald-400 font-medium">Мұғалім кабинеті</span>
            {user.school && (
              <>
                <span aria-hidden="true">·</span>
                <span>{user.school}</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-3 font-mono tabular-nums text-slate-300">
            <span>{overview?.totalStudents ?? 0} оқушы</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span>{overview?.ungradedSubmissions ?? 0} тексерілмеген жұмыс</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span>{overview?.pendingProjects ?? 0} күтудегі жоба</span>
          </div>
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 border border-emerald-500/50 text-white text-xs font-medium px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {error && (
          <div className="flex items-center justify-between gap-3 p-4 rounded-xl bg-rose-950/50 border border-rose-800/70 text-xs text-rose-200">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={loadAll}
              className="px-3 py-1 bg-rose-900/70 hover:bg-rose-800 rounded-lg font-semibold text-white"
            >
              Қайта жүктеу
            </button>
          </div>
        )}

        {loading ? (
          <div className="py-20 text-center text-sm text-slate-400">
            Мұғалім деректері серверден жүктелуде...
          </div>
        ) : (
          <>
            {/* OVERVIEW */}
            {activeTab === 'overview' && overview && (
              <div className="space-y-8">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                    Басқару панелі
                  </h1>
                  <p className="text-sm text-slate-400 mt-1">
                    Оқушылар белсенділігі, тапсырмалар мен жобалардың тексеру кезегі.
                  </p>
                </div>

                {/* KPI Grid */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5">
                    <div className="text-xs text-slate-400 mb-1">Тіркелген оқушы</div>
                    <div className="text-3xl font-bold text-white font-mono tabular-nums">
                      {overview.totalStudents}
                    </div>
                  </div>
                  <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5">
                    <div className="text-xs text-slate-400 mb-1">Тексерудегі жұмыс</div>
                    <div className="text-3xl font-bold text-amber-400 font-mono tabular-nums">
                      {overview.ungradedSubmissions}
                    </div>
                  </div>
                  <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5">
                    <div className="text-xs text-slate-400 mb-1">Күтудегі жоба</div>
                    <div className="text-3xl font-bold text-cyan-400 font-mono tabular-nums">
                      {overview.pendingProjects}
                    </div>
                  </div>
                  <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5">
                    <div className="text-xs text-slate-400 mb-1">Орташа нәтиже</div>
                    <div className="text-3xl font-bold text-emerald-400 font-mono tabular-nums">
                      {overview.averageSubmissionScore !== null
                        ? `${overview.averageSubmissionScore}%`
                        : '—'}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Recent Submissions */}
                  <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-bold text-white">Соңғы тапсырылған жұмыстар</h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab('assignments')}
                        className="text-xs text-emerald-400 hover:text-emerald-300 font-medium"
                      >
                        Барлығын көру
                      </button>
                    </div>
                    {overview.recentSubmissions.length === 0 ? (
                      <p className="text-xs text-slate-500 py-6 text-center">
                        Әзірге тапсырылған жұмыс жоқ. Оқушы тіркеліп, тапсырма жіберген соң осында көрінеді.
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-800">
                        {overview.recentSubmissions.map((s) => (
                          <div key={s.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                            <div className="min-w-0">
                              <div className="font-semibold text-white truncate">{s.studentName}</div>
                              <div className="text-slate-400 truncate">{s.assignmentTitle}</div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setGradingSubmission(s);
                                setGradeScoreInput(String(s.score ?? Math.round((s.maxPoints ?? 100) * 0.9)));
                                setGradeFeedbackInput(s.teacherFeedback ?? '');
                              }}
                              className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600/20 text-emerald-300 border border-emerald-700/60 hover:bg-emerald-600 hover:text-white transition-colors whitespace-nowrap"
                            >
                              {s.status === 'graded' ? `${s.score}/${s.maxPoints}` : 'Бағалау'}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Pending Projects */}
                  <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-bold text-white">Бекітуді күтіп тұрған жобалар</h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab('projects')}
                        className="text-xs text-emerald-400 hover:text-emerald-300 font-medium"
                      >
                        Жобалар бөлімі
                      </button>
                    </div>
                    {overview.recentPendingProjects.length === 0 ? (
                      <p className="text-xs text-slate-500 py-6 text-center">
                        Барлық жобалар тексерілді.
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-800">
                        {overview.recentPendingProjects.map((p) => (
                          <div key={p.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                            <div className="min-w-0">
                              <div className="font-semibold text-white truncate">{p.title}</div>
                              <div className="text-slate-400 truncate">
                                {p.authorName} · {p.platformName}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setReviewingProject(p);
                                setProjectScoreInput(String(p.gradeScore ?? 95));
                                setProjectFeedbackInput(p.teacherFeedback ?? '');
                              }}
                              className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-cyan-600/20 text-cyan-300 border border-cyan-700/60 hover:bg-cyan-600 hover:text-white transition-colors whitespace-nowrap"
                            >
                              Тексеру
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* STUDENTS DATABASE / ROSTER */}
            {activeTab === 'students' && (
              <div className="space-y-6">
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                  <div>
                    <h1 className="text-2xl font-bold text-white">Оқушылар базасы</h1>
                    <p className="text-sm text-slate-400 mt-1">
                      Оқушының аты-жөні мен сыныбы бойынша аккаунт ашып, логин мен құпиясөз беріңіз.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setShowBulkImport(true)}
                      className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-200 bg-emerald-950/60 border border-emerald-700/60 hover:bg-emerald-900/60 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Users className="w-3.5 h-3.5" />
                      <span>Тізіммен қосу</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAddStudent(true)}
                      className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Оқушы қосу</span>
                    </button>
                  </div>
                </div>

                {/* Filters Row */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <select
                      value={studentGradeFilter}
                      onChange={(e) => setStudentGradeFilter(e.target.value as GradeCategory)}
                      className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                    >
                      <option value="all">Барлық сыныптар</option>
                      <option value="grade_5_6">5–6 сынып</option>
                      <option value="grade_7_8">7–8 сынып</option>
                      <option value="grade_9_11">9–11 сынып</option>
                    </select>
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={studentSearch}
                        onChange={(e) => setStudentSearch(e.target.value)}
                        placeholder="Аты-жөні, логин, сынып..."
                        className="bg-slate-900 border border-slate-700 rounded-lg pl-8 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 w-60"
                      />
                    </div>
                  </div>
                  <div className="text-xs text-slate-400 font-mono tabular-nums">
                    Көрсетілгені: {filteredStudents.length} / {students.length} оқушы
                  </div>
                </div>

                <div className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden">
                  {filteredStudents.length === 0 ? (
                    <div className="py-14 px-4 text-center space-y-3">
                      <Users className="w-9 h-9 text-slate-600 mx-auto" />
                      <div className="text-sm font-medium text-slate-300">
                        {students.length === 0
                          ? 'Оқушылар базасы әзірге бос'
                          : 'Іздеу нәтижесі бойынша оқушы табылмады'}
                      </div>
                      <p className="text-xs text-slate-500 max-w-md mx-auto">
                        «Оқушы қосу» немесе «Тізіммен қосу» батырмасы арқылы аккаунт ашып, дайын логин мен құпиясөзді бере аласыз.
                      </p>
                      {students.length === 0 && (
                        <div className="pt-1 flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => setShowAddStudent(true)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg"
                          >
                            <UserPlus className="w-3.5 h-3.5" />
                            <span>Алғашқы оқушыны қосу</span>
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                          <tr>
                            <th className="py-3 px-4">Аты-жөні</th>
                            <th className="py-3 px-4">Логин</th>
                            <th className="py-3 px-4">Сыныбы / Мектеп</th>
                            <th className="py-3 px-4 text-right">Сабақ</th>
                            <th className="py-3 px-4 text-right">Жоба</th>
                            <th className="py-3 px-4 text-right">Балл</th>
                            <th className="py-3 px-4 text-right">XP</th>
                            <th className="py-3 px-4 text-right">Әрекет</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/80">
                          {filteredStudents.map((s) => (
                            <tr key={s.id} className="hover:bg-slate-800/40">
                              <td className="py-3 px-4">
                                <div className="font-semibold text-white">{s.name}</div>
                              </td>
                              <td className="py-3 px-4 font-mono text-cyan-300 whitespace-nowrap">
                                {s.username}
                              </td>
                              <td className="py-3 px-4 text-slate-300">
                                <div className="font-medium">{s.grade}</div>
                                <div className="text-[11px] text-slate-500 truncate max-w-[180px]">{s.school}</div>
                              </td>
                              <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-200">
                                {s.completedLessonsCount}
                              </td>
                              <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-200">
                                {s.submittedProjectsCount}
                              </td>
                              <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-400">
                                {s.averageScore !== null ? `${s.averageScore}%` : '—'}
                              </td>
                              <td className="py-3 px-4 text-right font-mono tabular-nums text-white font-semibold">
                                {s.xp}
                              </td>
                              <td className="py-3 px-4 text-right">
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => setEditingStudent(s)}
                                    className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition-colors"
                                    title="Деректерін өңдеу"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setResetPasswordStudent(s)}
                                    className="p-1.5 text-slate-400 hover:text-amber-300 hover:bg-slate-800 rounded transition-colors"
                                    title="Құпиясөзді өзгерту"
                                  >
                                    <KeyRound className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteStudent(s)}
                                    className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded transition-colors"
                                    title="Өшіру"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ASSIGNMENTS, EV3 COMPOSER & GRADE RESULTS MATRIX */}
            {activeTab === 'assignments' && (
              <div className="space-y-6">
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                  <div>
                    <h1 className="text-2xl font-bold text-white">Тапсырмалар және нәтижелерді бақылау</h1>
                    <p className="text-sm text-slate-400 mt-1">
                      7–8 сыныпқа арналған LEGO Mindstorms EV3 тапсырмаларын құрастырып, оқушылардың орындау нәтижелерін бақылаңыз.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-lg self-start">
                    {(
                      [
                        { id: 'results', label: 'Сынып нәтижелері' },
                        { id: 'manage', label: 'Тапсырма құрастыру' },
                        { id: 'queue', label: `Тексеру кезегі (${submissions.filter((s) => s.status === 'submitted').length})` },
                      ] as const
                    ).map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setAssignmentSubTab(st.id)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                          assignmentSubTab === st.id
                            ? 'bg-emerald-600 text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* SUBTAB 1: GRADE RESULTS MATRIX */}
                {assignmentSubTab === 'results' && (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {(
                          [
                            { id: 'grade_7_8', label: '7–8 сынып (EV3)' },
                            { id: 'grade_5_6', label: '5–6 сынып' },
                            { id: 'grade_9_11', label: '9–11 сынып' },
                            { id: 'all', label: 'Барлық сыныптар' },
                          ] as const
                        ).map((g) => (
                          <button
                            key={g.id}
                            type="button"
                            onClick={() => {
                              setTrackingGrade(g.id);
                              loadTracking(g.id);
                            }}
                            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                              trackingGrade === g.id
                                ? 'bg-emerald-950/70 border-emerald-600/70 text-emerald-300'
                                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                            }`}
                          >
                            {g.label}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => setAssignmentSubTab('manage')}
                        className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Жаңа EV3 тапсырма</span>
                      </button>
                    </div>

                    {trackingLoading ? (
                      <div className="py-12 text-center text-xs text-slate-400">
                        Сынып нәтижелері жүктелуде...
                      </div>
                    ) : trackingReport ? (
                      <>
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4">
                            <div className="text-xs text-slate-400 mb-1">Оқушы саны</div>
                            <div className="text-2xl font-bold text-white font-mono tabular-nums">
                              {trackingReport.summary.totalStudents}
                            </div>
                          </div>
                          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4">
                            <div className="text-xs text-slate-400 mb-1">Тапсырма саны</div>
                            <div className="text-2xl font-bold text-white font-mono tabular-nums">
                              {trackingReport.summary.totalAssignments}
                            </div>
                          </div>
                          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4">
                            <div className="text-xs text-slate-400 mb-1">Орындалуы</div>
                            <div className="text-2xl font-bold text-cyan-400 font-mono tabular-nums">
                              {trackingReport.summary.completionPercent}%
                            </div>
                            <div className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
                              {trackingReport.summary.submittedPairs} / {trackingReport.summary.totalStudents * trackingReport.summary.totalAssignments} жұмыс
                            </div>
                          </div>
                          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4">
                            <div className="text-xs text-slate-400 mb-1">Орташа балл</div>
                            <div className="text-2xl font-bold text-emerald-400 font-mono tabular-nums">
                              {trackingReport.summary.averageScorePercent !== null
                                ? `${trackingReport.summary.averageScorePercent}%`
                                : '—'}
                            </div>
                            <div className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
                              Бағаланды: {trackingReport.summary.gradedPairs}
                            </div>
                          </div>
                        </div>

                        {trackingReport.students.length === 0 ? (
                          <div className="py-12 px-4 text-center bg-slate-900/70 border border-dashed border-slate-800 rounded-xl space-y-3">
                            <Users className="w-8 h-8 text-slate-600 mx-auto" />
                            <div className="text-sm font-semibold text-slate-200">
                              Бұл сыныпта әзірге тіркелген оқушы жоқ
                            </div>
                            <p className="text-xs text-slate-400 max-w-md mx-auto">
                              «Оқушылар» бөлімінен {gradeLabel(trackingGrade)} оқушыларын қосып, логин мен құпиясөз беріңіз. Олар тапсырмаларды орындаған соң нәтижелері осында кесте түрінде шығады.
                            </p>
                            <button
                              type="button"
                              onClick={() => setActiveTab('students')}
                              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg"
                            >
                              <UserPlus className="w-3.5 h-3.5" />
                              <span>Оқушылар базасына өту</span>
                            </button>
                          </div>
                        ) : trackingReport.assignments.length === 0 ? (
                          <div className="py-12 text-center bg-slate-900/70 border border-dashed border-slate-800 rounded-xl text-xs text-slate-400">
                            Бұл сынып санатына арналған тапсырмалар әлі жоқ.
                          </div>
                        ) : (
                          <div className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden">
                            <div className="overflow-x-auto">
                              <table className="w-full text-xs text-left border-collapse">
                                <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                                  <tr>
                                    <th className="py-3 px-4 sticky left-0 bg-slate-950 z-10 min-w-[190px] border-r border-slate-800/80">
                                      Оқушы / Сынып
                                    </th>
                                    {trackingReport.assignments.map((asg) => (
                                      <th
                                        key={asg.id}
                                        className="py-3 px-3 min-w-[130px] max-w-[180px] align-bottom font-medium"
                                      >
                                        <div className="text-slate-200 line-clamp-2 leading-tight">{asg.title}</div>
                                        <div className="text-[10px] text-slate-500 font-mono tabular-nums mt-1">
                                          Макс: {asg.maxPoints}
                                        </div>
                                      </th>
                                    ))}
                                    <th className="py-3 px-3 text-right min-w-[85px] border-l border-slate-800/80">
                                      Орташа
                                    </th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800/80">
                                  {trackingReport.students.map((stu) => {
                                    const stuSubs = trackingReport.submissions.filter(
                                      (s) => s.studentId === stu.id,
                                    );
                                    const subMap = new Map(stuSubs.map((s) => [s.assignmentId, s]));
                                    const gradedStuSubs = stuSubs.filter(
                                      (s) => s.status === 'graded' && typeof s.score === 'number',
                                    );
                                    const avgStu =
                                      gradedStuSubs.length > 0
                                        ? Math.round(
                                            gradedStuSubs.reduce(
                                              (acc, s) => acc + ((s.score ?? 0) / (s.maxPoints ?? 100)) * 100,
                                              0,
                                            ) / gradedStuSubs.length,
                                          )
                                        : null;

                                    return (
                                      <tr key={stu.id} className="hover:bg-slate-800/30">
                                        <td className="py-2.5 px-4 sticky left-0 bg-slate-900 z-10 border-r border-slate-800/80">
                                          <div className="font-semibold text-white truncate max-w-[180px]">
                                            {stu.name}
                                          </div>
                                          <div className="text-[11px] text-slate-400 font-mono">
                                            {stu.grade} · {stu.username}
                                          </div>
                                        </td>
                                        {trackingReport.assignments.map((asg) => {
                                          const cellSub = subMap.get(asg.id);
                                          if (!cellSub) {
                                            return (
                                              <td
                                                key={asg.id}
                                                className="py-2.5 px-3 text-center text-slate-600 font-mono"
                                              >
                                                —
                                              </td>
                                            );
                                          }
                                          return (
                                            <td key={asg.id} className="py-2 px-2 text-center">
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setGradingSubmission(cellSub);
                                                  setGradeScoreInput(
                                                    String(
                                                      cellSub.score ??
                                                        Math.round((cellSub.maxPoints ?? asg.maxPoints) * 0.9),
                                                    ),
                                                  );
                                                  setGradeFeedbackInput(cellSub.teacherFeedback ?? '');
                                                }}
                                                className={`w-full px-2 py-1.5 rounded-lg border text-[11px] font-mono tabular-nums transition-colors ${
                                                  cellSub.status === 'graded'
                                                    ? 'bg-emerald-950/50 border-emerald-700/60 text-emerald-300 hover:bg-emerald-900/60'
                                                    : cellSub.status === 'returned'
                                                      ? 'bg-amber-950/50 border-amber-700/60 text-amber-300 hover:bg-amber-900/60'
                                                      : 'bg-cyan-950/50 border-cyan-700/60 text-cyan-300 hover:bg-cyan-900/60'
                                                }`}
                                              >
                                                <div className="font-semibold">
                                                  {cellSub.status === 'graded'
                                                    ? `${cellSub.score}/${cellSub.maxPoints ?? asg.maxPoints}`
                                                    : cellSub.status === 'returned'
                                                      ? 'Қайтар.'
                                                      : 'Текс.'}
                                                </div>
                                                {typeof cellSub.quizTotal === 'number' && cellSub.quizTotal > 0 && (
                                                  <div className="text-[10px] opacity-80">
                                                    Т:{cellSub.quizScore ?? 0}/{cellSub.quizTotal}
                                                  </div>
                                                )}
                                              </button>
                                            </td>
                                          );
                                        })}
                                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-emerald-400 border-l border-slate-800/80">
                                          {avgStu !== null ? `${avgStu}%` : '—'}
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}
                      </>
                    ) : null}
                  </div>
                )}

                {/* SUBTAB 2: EV3 ASSIGNMENT COMPOSER & LIST */}
                {assignmentSubTab === 'manage' && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    <div className="lg:col-span-5 bg-slate-900/90 border border-slate-800 rounded-xl p-5">
                      <h2 className="text-base font-bold text-white mb-4 flex items-center gap-2">
                        <Plus className="w-4 h-4 text-emerald-400" />
                        <span>Жаңа EV3 / оқу тапсырмасы</span>
                      </h2>
                      <form onSubmit={handleCreateAssignment} className="space-y-3.5">
                        <div>
                          <label className="block text-xs text-slate-300 mb-1">Атауы</label>
                          <input
                            type="text"
                            required
                            value={asgTitle}
                            onChange={(e) => setAsgTitle(e.target.value)}
                            placeholder="Мысалы: EV3 #6: Түс датчигімен сұрыптаушы"
                            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-slate-300 mb-1">Тапсырма шарты</label>
                          <textarea
                            rows={3}
                            required
                            value={asgDesc}
                            onChange={(e) => setAsgDesc(e.target.value)}
                            placeholder="Оқушы не құрастыруы және қандай алгоритм жазуы керек?"
                            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-xs text-slate-300 mb-1">Сынып</label>
                            <select
                              value={asgGrade}
                              onChange={(e) => setAsgGrade(e.target.value as GradeCategory)}
                              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white"
                            >
                              <option value="grade_7_8">7–8 сынып</option>
                              <option value="grade_5_6">5–6 сынып</option>
                              <option value="grade_9_11">9–11 сынып</option>
                              <option value="all">Барлығы</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs text-slate-300 mb-1">Макс. балл</label>
                            <input
                              type="number"
                              min={10}
                              max={200}
                              value={asgMaxPoints}
                              onChange={(e) => setAsgMaxPoints(e.target.value)}
                              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white font-mono"
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-xs text-slate-300 mb-1">Платформа</label>
                            <input
                              type="text"
                              value={asgPlatform}
                              onChange={(e) => setAsgPlatform(e.target.value)}
                              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-xs text-slate-300 mb-1">Мерзімі</label>
                            <input
                              type="date"
                              value={asgDueDate}
                              onChange={(e) => setAsgDueDate(e.target.value)}
                              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white font-mono"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs text-slate-300 mb-1">
                            EV3 порттары / датчиктер (міндетті емес)
                          </label>
                          <input
                            type="text"
                            value={asgEv3Ports}
                            onChange={(e) => setAsgEv3Ports(e.target.value)}
                            placeholder="Мысалы: B+C — үлкен мотор, Порт 3 — түс датчигі"
                            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-slate-300 mb-1">
                            Орындау қадамдары (әр қадамды жаңа жолдан жазыңыз)
                          </label>
                          <textarea
                            rows={3}
                            value={asgStepsText}
                            onChange={(e) => setAsgStepsText(e.target.value)}
                            placeholder={'Датчиктерді порттарға қосу\nТүс шегін өлшеу\nLoop және Switch блоктарын құру'}
                            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                          />
                        </div>

                        {/* Dynamic quiz builder */}
                        <div className="pt-2 border-t border-slate-800 space-y-2.5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-slate-200">
                              Авто-тест сұрақтары ({asgQuestions.length})
                            </span>
                            <button
                              type="button"
                              onClick={handleAddQuizDraft}
                              className="text-xs text-emerald-400 hover:text-emerald-300 font-medium"
                            >
                              + Сұрақ қосу
                            </button>
                          </div>
                          {asgQuestions.map((q, qIdx) => (
                            <div
                              key={qIdx}
                              className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-2"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-semibold text-slate-400">
                                  {qIdx + 1}-сұрақ
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setAsgQuestions((prev) => prev.filter((_, i) => i !== qIdx))
                                  }
                                  className="text-[11px] text-rose-400 hover:text-rose-300"
                                >
                                  Өшіру
                                </button>
                              </div>
                              <input
                                type="text"
                                value={q.question}
                                onChange={(e) =>
                                  setAsgQuestions((prev) =>
                                    prev.map((item, i) =>
                                      i === qIdx ? { ...item, question: e.target.value } : item,
                                    ),
                                  )
                                }
                                placeholder="Сұрақ мәтіні..."
                                className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-white"
                              />
                              <div className="space-y-1">
                                {q.options.map((opt, optIdx) => (
                                  <div key={optIdx} className="flex items-center gap-2">
                                    <input
                                      type="radio"
                                      name={`correct-${qIdx}`}
                                      checked={q.correctIndex === optIdx}
                                      onChange={() =>
                                        setAsgQuestions((prev) =>
                                          prev.map((item, i) =>
                                            i === qIdx ? { ...item, correctIndex: optIdx } : item,
                                          ),
                                        )
                                      }
                                      className="accent-emerald-500"
                                      title="Дұрыс жауап"
                                    />
                                    <input
                                      type="text"
                                      value={opt}
                                      onChange={(e) =>
                                        setAsgQuestions((prev) =>
                                          prev.map((item, i) =>
                                            i === qIdx
                                              ? {
                                                  ...item,
                                                  options: item.options.map((o, oi) =>
                                                    oi === optIdx ? e.target.value : o,
                                                  ),
                                                }
                                              : item,
                                          ),
                                        )
                                      }
                                      placeholder={`${optIdx + 1}-нұсқа`}
                                      className="flex-1 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-white"
                                    />
                                  </div>
                                ))}
                              </div>
                              <input
                                type="text"
                                value={q.explanation}
                                onChange={(e) =>
                                  setAsgQuestions((prev) =>
                                    prev.map((item, i) =>
                                      i === qIdx ? { ...item, explanation: e.target.value } : item,
                                    ),
                                  )
                                }
                                placeholder="Түсіндірме (міндетті емес)"
                                className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-[11px] text-slate-300"
                              />
                            </div>
                          ))}
                        </div>

                        <button
                          type="submit"
                          className="w-full py-2.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors"
                        >
                          Тапсырманы жариялау
                        </button>
                      </form>
                    </div>

                    <div className="lg:col-span-7 space-y-3">
                      <h2 className="text-base font-bold text-white">
                        Белсенді тапсырмалар ({assignments.length})
                      </h2>
                      <div className="space-y-2.5">
                        {assignments.map((a) => (
                          <div
                            key={a.id}
                            className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 flex items-start justify-between gap-4"
                          >
                            <div className="space-y-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400">
                                <span className="text-emerald-400 font-semibold">{gradeLabel(a.gradeCategory)}</span>
                                <span aria-hidden="true">·</span>
                                <span>{a.platformName}</span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">{a.maxPoints} балл</span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">{formatDateKk(a.dueDate)}</span>
                              </div>
                              <div className="text-sm font-bold text-white">{a.title}</div>
                              <p className="text-xs text-slate-400">{a.description}</p>
                              {(a.ev3Ports || (a.steps?.length ?? 0) > 0 || (a.questions?.length ?? 0) > 0) && (
                                <div className="pt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-400">
                                  {a.ev3Ports && <span className="text-cyan-300 font-mono">{a.ev3Ports}</span>}
                                  {(a.steps?.length ?? 0) > 0 && (
                                    <span className="font-mono tabular-nums">· {a.steps?.length} қадам</span>
                                  )}
                                  {(a.questions?.length ?? 0) > 0 && (
                                    <span className="font-mono tabular-nums">· {a.questions?.length} тест сұрағы</span>
                                  )}
                                </div>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteAssignment(a.id)}
                              className="p-2 text-slate-500 hover:text-rose-400 rounded-lg transition-colors shrink-0"
                              title="Өшіру"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* SUBTAB 3: SUBMISSION QUEUE */}
                {assignmentSubTab === 'queue' && (
                  <div className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden">
                    {submissions.length === 0 ? (
                      <div className="py-12 text-center text-xs text-slate-400">
                        Оқушылардан әлі жұмыс түскен жоқ.
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-800">
                        {submissions.map((s) => (
                          <div key={s.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                            <div className="space-y-0.5">
                              <div className="text-sm font-semibold text-white">
                                {s.studentName} · <span className="text-slate-400 font-normal">{s.studentGrade}</span>
                              </div>
                              <div className="text-xs text-slate-300">{s.assignmentTitle}</div>
                              <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                                {formatDateKk(s.submittedAt)} · {s.codeLanguage.toUpperCase()}
                                {typeof s.quizTotal === 'number' && s.quizTotal > 0
                                  ? ` · Тест: ${s.quizScore ?? 0}/${s.quizTotal}`
                                  : ''}
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              <span
                                className={`text-xs font-semibold font-mono tabular-nums ${
                                  s.status === 'graded'
                                    ? 'text-emerald-400'
                                    : s.status === 'returned'
                                      ? 'text-amber-400'
                                      : 'text-cyan-400'
                                }`}
                              >
                                {s.status === 'graded'
                                  ? `${s.score}/${s.maxPoints}`
                                  : s.status === 'returned'
                                    ? 'Қайтарылды'
                                    : 'Күтуде'}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setGradingSubmission(s);
                                  setGradeScoreInput(String(s.score ?? Math.round((s.maxPoints ?? 100) * 0.9)));
                                  setGradeFeedbackInput(s.teacherFeedback ?? '');
                                }}
                                className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors"
                              >
                                Тексеру
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* PROJECT MODERATION */}
            {activeTab === 'projects' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div>
                    <h1 className="text-2xl font-bold text-white">Жобалық жұмыстарды тексеру</h1>
                    <p className="text-sm text-slate-400 mt-1">
                      Оқушылар ұсынған жобаларды қарап, бекітіңіз немесе түзетуге қайтарыңыз.
                    </p>
                  </div>
                  <div className="flex items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-lg">
                    {[
                      { id: 'all' as const, label: 'Барлығы' },
                      { id: 'pending' as const, label: 'Күтуде' },
                      { id: 'approved' as const, label: 'Бекітілген' },
                      { id: 'rejected' as const, label: 'Қайтарылған' },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setProjectStatusFilter(f.id)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                          projectStatusFilter === f.id
                            ? 'bg-emerald-600 text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {filteredProjects.map((p) => {
                    const st = p.status ?? 'approved';
                    return (
                      <div key={p.id} className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="text-slate-400">
                              {p.platformName} · {p.category}
                            </span>
                            <span
                              className={`font-semibold ${
                                st === 'approved'
                                  ? 'text-emerald-400'
                                  : st === 'rejected'
                                    ? 'text-rose-400'
                                    : 'text-amber-400'
                              }`}
                            >
                              {st === 'approved' ? 'Бекітілді' : st === 'rejected' ? 'Қайтарылды' : 'Тексерілуде'}
                            </span>
                          </div>
                          <h3 className="text-base font-bold text-white leading-snug">{p.title}</h3>
                          <p className="text-xs text-slate-400 line-clamp-2">{p.summary}</p>
                          <div className="text-xs text-slate-300">
                            Автор: <span className="font-semibold">{p.authorName}</span> ({p.authorGrade})
                          </div>
                          {p.teacherFeedback && (
                            <div className="text-xs text-slate-400 bg-slate-950/70 p-2.5 rounded border border-slate-800">
                              Пікір: {p.teacherFeedback}
                            </div>
                          )}
                        </div>
                        <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setPreviewProject(p)}
                            className="px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 rounded-lg"
                          >
                            Толық көру
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setReviewingProject(p);
                              setProjectScoreInput(String(p.gradeScore ?? 95));
                              setProjectFeedbackInput(p.teacherFeedback ?? '');
                            }}
                            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg"
                          >
                            Бағалау / Бекіту
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* COURSES MANAGEMENT */}
            {activeTab === 'courses' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h1 className="text-2xl font-bold text-white">Курстарды басқару</h1>
                    <p className="text-sm text-slate-400 mt-1">
                      Жаңа онлайн курс ашыңыз немесе бар курсқа жаңа сабақ қосыңыз.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowNewCourseForm((prev) => !prev)}
                    className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{showNewCourseForm ? 'Форманы жабу' : 'Жаңа курс қосу'}</span>
                  </button>
                </div>

                {showNewCourseForm && (
                  <form
                    onSubmit={handleCreateCourse}
                    className="bg-slate-900/95 border border-emerald-800/50 rounded-xl p-5 space-y-4"
                  >
                    <h2 className="text-sm font-bold text-white">Жаңа курс құру</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs text-slate-300 mb-1">Курс атауы</label>
                        <input
                          type="text"
                          required
                          value={courseTitle}
                          onChange={(e) => setCourseTitle(e.target.value)}
                          placeholder="Мысалы: ESP32 арқылы ақылды үй"
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-slate-300 mb-1">Платформа атауы</label>
                        <input
                          type="text"
                          value={coursePlatformName}
                          onChange={(e) => setCoursePlatformName(e.target.value)}
                          placeholder="ESP32 / C++"
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <select
                        value={courseGradeLevel}
                        onChange={(e) => setCourseGradeLevel(e.target.value as Course['gradeLevel'])}
                        className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                      >
                        <option value="5-6 сынып">5-6 сынып</option>
                        <option value="7-8 сынып">7-8 сынып</option>
                        <option value="9-11 сынып">9-11 сынып</option>
                      </select>
                      <select
                        value={coursePlatform}
                        onChange={(e) => setCoursePlatform(e.target.value as PlatformType)}
                        className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                      >
                        <option value="lego">LEGO</option>
                        <option value="arduino">Arduino</option>
                        <option value="raspberry">Raspberry Pi</option>
                        <option value="python">Python</option>
                        <option value="iot">IoT / ESP32</option>
                      </select>
                      <select
                        value={courseDifficulty}
                        onChange={(e) => setCourseDifficulty(e.target.value as Course['difficulty'])}
                        className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                      >
                        <option value="Бастапқы">Бастапқы</option>
                        <option value="Орташа">Орташа</option>
                        <option value="Күрделі">Күрделі</option>
                      </select>
                      <input
                        type="number"
                        min={1}
                        max={120}
                        value={courseHours}
                        onChange={(e) => setCourseHours(e.target.value)}
                        placeholder="Сағат"
                        className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white font-mono"
                      />
                    </div>
                    <textarea
                      rows={2}
                      required
                      value={courseDesc}
                      onChange={(e) => setCourseDesc(e.target.value)}
                      placeholder="Курс сипаттамасы..."
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-800">
                      <input
                        type="text"
                        value={firstLessonTitle}
                        onChange={(e) => setFirstLessonTitle(e.target.value)}
                        placeholder="1-сабақ тақырыбы"
                        className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                      />
                      <input
                        type="text"
                        value={firstLessonTheory}
                        onChange={(e) => setFirstLessonTheory(e.target.value)}
                        placeholder="1-сабақ қысқа теориясы"
                        className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                      />
                    </div>
                    <textarea
                      rows={3}
                      value={firstLessonCode}
                      onChange={(e) => setFirstLessonCode(e.target.value)}
                      placeholder="// Бастапқы үлгілік код (міндетті емес)"
                      className="w-full bg-[#090d16] border border-slate-700 rounded-lg p-3 text-xs font-mono text-slate-200"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowNewCourseForm(false)}
                        className="px-4 py-2 text-xs text-slate-400 hover:text-white"
                      >
                        Болдырмау
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg"
                      >
                        Курсты сақтау
                      </button>
                    </div>
                  </form>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {courses.map((c) => {
                    const lessonCount = c.modules.reduce((acc, m) => acc + m.lessons.length, 0);
                    return (
                      <div key={c.id} className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4">
                        <div className="space-y-1.5">
                          <div className="text-xs text-slate-400">
                            <span className="text-emerald-400 font-semibold">{c.gradeLevel}</span>
                            <span aria-hidden="true"> · </span>
                            <span>{c.platformName}</span>
                            <span aria-hidden="true"> · </span>
                            <span className="font-mono tabular-nums">{lessonCount} сабақ</span>
                          </div>
                          <h3 className="text-base font-bold text-white">{c.title}</h3>
                          <p className="text-xs text-slate-400 line-clamp-2">{c.description}</p>
                        </div>
                        <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setLessonTargetCourse(c)}
                            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-300 bg-emerald-950/60 border border-emerald-800/60 hover:bg-emerald-900/60 rounded-lg"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Сабақ қосу</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCourse(c.id)}
                            className="p-2 text-slate-500 hover:text-rose-400 rounded-lg"
                            title="Курсты өшіру"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ANNOUNCEMENTS */}
            {activeTab === 'announcements' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <form
                  onSubmit={handleCreateAnnouncement}
                  className="lg:col-span-4 bg-slate-900/90 border border-slate-800 rounded-xl p-5 space-y-3.5"
                >
                  <h2 className="text-base font-bold text-white">Хабарландыру жариялау</h2>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Тақырыбы</label>
                    <input
                      type="text"
                      required
                      value={annTitle}
                      onChange={(e) => setAnnTitle(e.target.value)}
                      placeholder="Мысалы: Жұма күнгі практикалық сабақ"
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Мазмұны</label>
                    <textarea
                      rows={4}
                      required
                      value={annBody}
                      onChange={(e) => setAnnBody(e.target.value)}
                      placeholder="Оқушыларға арналған маңызды ақпарат..."
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Кімге арналған</label>
                    <select
                      value={annGrade}
                      onChange={(e) => setAnnGrade(e.target.value as GradeCategory)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                    >
                      <option value="all">Барлық сыныптар</option>
                      <option value="grade_5_6">5–6 сынып</option>
                      <option value="grade_7_8">7–8 сынып</option>
                      <option value="grade_9_11">9–11 сынып</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg"
                  >
                    Жариялау
                  </button>
                </form>

                <div className="lg:col-span-8 space-y-3">
                  <h2 className="text-base font-bold text-white">Жарияланған хабарландырулар</h2>
                  {announcements.map((a) => (
                    <div
                      key={a.id}
                      className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 flex items-start justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="text-xs text-slate-400">
                          <span className="text-emerald-400 font-semibold">{gradeLabel(a.gradeCategory)}</span>
                          <span aria-hidden="true"> · </span>
                          <span>{formatDateKk(a.createdAt)}</span>
                        </div>
                        <div className="text-sm font-bold text-white">{a.title}</div>
                        <p className="text-xs text-slate-300 leading-relaxed">{a.body}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteAnnouncement(a.id)}
                        className="p-2 text-slate-500 hover:text-rose-400 rounded-lg"
                        title="Өшіру"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* GOOGLE DRIVE */}
            {activeTab === 'drive' && (
              <GoogleDrivePanel
                theme="dark"
                heading="Google Drive"
                description="Сабақ жоспарларын, EV3/Arduino нұсқаулықтарын және оқушылардың жоба файлдарын басқарыңыз."
              />
            )}
          </>
        )}
      </main>

      {/* Grading Modal */}
      {gradingSubmission && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0f172a] border border-slate-700 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900">
              <div>
                <h2 className="text-base font-bold text-white">{gradingSubmission.assignmentTitle}</h2>
                <p className="text-xs text-slate-400">
                  {gradingSubmission.studentName} · {gradingSubmission.studentGrade}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setGradingSubmission(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              {typeof gradingSubmission.quizTotal === 'number' && gradingSubmission.quizTotal > 0 && (
                <div className="p-3.5 rounded-xl bg-indigo-950/40 border border-indigo-800/60 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-semibold text-indigo-300">Авто-тест нәтижесі: </span>
                    <span className="font-mono tabular-nums text-white font-bold">
                      {gradingSubmission.quizScore ?? 0}/{gradingSubmission.quizTotal}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const maxPts = gradingSubmission.maxPoints ?? 100;
                      const pct = (gradingSubmission.quizScore ?? 0) / (gradingSubmission.quizTotal ?? 1);
                      setGradeScoreInput(String(Math.round(pct * maxPts)));
                    }}
                    className="px-2.5 py-1 rounded bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-200 font-medium transition-colors"
                  >
                    Тестке сай балл қою
                  </button>
                </div>
              )}
              {gradingSubmission.summary && (
                <div>
                  <div className="text-xs font-semibold text-slate-400 mb-1">Оқушы сипаттамасы:</div>
                  <p className="text-xs text-slate-200 bg-slate-950 p-3 rounded-lg border border-slate-800">
                    {gradingSubmission.summary}
                  </p>
                </div>
              )}
              {gradingSubmission.codeSnippet && (
                <div>
                  <div className="text-xs font-semibold text-slate-400 mb-1">
                    Жіберілген код ({gradingSubmission.codeLanguage.toUpperCase()}):
                  </div>
                  <pre className="text-xs font-mono text-slate-200 bg-[#090d16] p-3 rounded-lg border border-slate-800 overflow-x-auto max-h-52">
                    <code>{gradingSubmission.codeSnippet}</code>
                  </pre>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-800">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">
                    Балл (0–{gradingSubmission.maxPoints ?? 100})
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={gradingSubmission.maxPoints ?? 100}
                    value={gradeScoreInput}
                    onChange={(e) => setGradeScoreInput(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs text-slate-300 mb-1">Мұғалім пікірі</label>
                  <input
                    type="text"
                    value={gradeFeedbackInput}
                    onChange={(e) => setGradeFeedbackInput(e.target.value)}
                    placeholder="Жақсы орындалған немесе түзету қажет тұсы..."
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={gradeBusy}
                  onClick={() => handleGradeSubmission('returned')}
                  className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-amber-300 bg-amber-950/60 border border-amber-800 hover:bg-amber-900/60 rounded-lg"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Түзетуге қайтару</span>
                </button>
                <button
                  type="button"
                  disabled={gradeBusy}
                  onClick={() => handleGradeSubmission('graded')}
                  className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Бағаны сақтау</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Project Review Modal */}
      {reviewingProject && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0f172a] border border-slate-700 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900">
              <div>
                <h2 className="text-base font-bold text-white">Жобаны бағалау</h2>
                <p className="text-xs text-slate-400 truncate max-w-xs">{reviewingProject.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setReviewingProject(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Баға (0–100)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={projectScoreInput}
                  onChange={(e) => setProjectScoreInput(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Мұғалімнің кері байланысы</label>
                <textarea
                  rows={3}
                  value={projectFeedbackInput}
                  onChange={(e) => setProjectFeedbackInput(e.target.value)}
                  placeholder="Жобаның мықты тұстары мен ұсыныстар..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>
              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  disabled={projectBusy}
                  onClick={() => handleReviewProject('rejected')}
                  className="px-3.5 py-2 text-xs font-semibold text-rose-300 bg-rose-950/60 border border-rose-800 hover:bg-rose-900/60 rounded-lg"
                >
                  Түзетуге қайтару
                </button>
                <button
                  type="button"
                  disabled={projectBusy}
                  onClick={() => handleReviewProject('approved')}
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg"
                >
                  Бекіту және жариялау
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Lesson Modal */}
      {lessonTargetCourse && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0f172a] border border-slate-700 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900">
              <div>
                <h2 className="text-base font-bold text-white">Жаңа сабақ қосу</h2>
                <p className="text-xs text-slate-400 truncate max-w-sm">{lessonTargetCourse.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setLessonTargetCourse(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddLesson} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs text-slate-300 mb-1">Сабақ тақырыбы</label>
                  <input
                    type="text"
                    required
                    value={newLessonTitle}
                    onChange={(e) => setNewLessonTitle(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Минут</label>
                  <input
                    type="number"
                    min={5}
                    max={240}
                    value={newLessonDuration}
                    onChange={(e) => setNewLessonDuration(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Теориялық мәтін</label>
                <textarea
                  rows={4}
                  required
                  value={newLessonTheory}
                  onChange={(e) => setNewLessonTheory(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs text-slate-300">Үлгілік код (міндетті емес)</label>
                  <select
                    value={newLessonCodeLang}
                    onChange={(e) => setNewLessonCodeLang(e.target.value as 'cpp' | 'python' | 'blockly')}
                    className="bg-slate-950 border border-slate-700 rounded px-2 py-0.5 text-xs text-slate-300"
                  >
                    <option value="cpp">C++</option>
                    <option value="python">Python</option>
                    <option value="blockly">Блоктық</option>
                  </select>
                </div>
                <textarea
                  rows={4}
                  value={newLessonCode}
                  onChange={(e) => setNewLessonCode(e.target.value)}
                  className="w-full bg-[#090d16] border border-slate-700 rounded-lg p-3 text-xs font-mono text-slate-200"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setLessonTargetCourse(null)}
                  className="px-4 py-2 text-xs text-slate-400 hover:text-white"
                >
                  Болдырмау
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg"
                >
                  Сабақты қосу
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {previewProject && (
        <ProjectDetailModal
          project={previewProject}
          onClose={() => setPreviewProject(null)}
          onToggleLike={() => undefined}
          isLiked={false}
        />
      )}

      <AddStudentModal
        isOpen={showAddStudent}
        defaultSchool={user.school ?? ''}
        onClose={() => setShowAddStudent(false)}
        onCreate={handleCreateStudent}
      />

      <BulkImportStudentsModal
        isOpen={showBulkImport}
        defaultSchool={user.school ?? ''}
        onClose={() => setShowBulkImport(false)}
        onImport={handleBulkImportStudents}
      />

      <EditStudentModal
        student={editingStudent}
        onClose={() => setEditingStudent(null)}
        onSave={handleUpdateStudent}
      />

      <ResetStudentPasswordModal
        student={resetPasswordStudent}
        onClose={() => setResetPasswordStudent(null)}
        onReset={handleResetStudentPassword}
      />

      <CredentialsModal
        title={credentialsTitle}
        credentials={issuedCredentials}
        onClose={() => setIssuedCredentials([])}
        onUpdateCredential={handleUpdateIssuedCredential}
      />

      {confirmDeleteStudent && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0f172a] border border-slate-700 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <h2 className="text-base font-bold text-white">Оқушыны базадан өшіру</h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              <strong className="text-white">{confirmDeleteStudent.name}</strong> ({confirmDeleteStudent.grade}) аккаунтын өшіруді растайсыз ба? Оқушының белсенді сессиясы бірден тоқтатылады.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteStudent(null)}
                className="px-4 py-2 text-xs text-slate-400 hover:text-white"
              >
                Болдырмау
              </button>
              <button
                type="button"
                onClick={() => handleDeleteStudent(confirmDeleteStudent)}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 rounded-lg"
              >
                Өшіру
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
