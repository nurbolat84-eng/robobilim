import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bot,
  BookOpen,
  Cpu,
  ClipboardCheck,
  Award,
  LogOut,
  PlusCircle,
  Bell,
  Send,
  CheckCircle2,
  Clock,
  AlertCircle,
  X,
  Trophy,
  Flame,
  Cable,
  ListChecks,
  HelpCircle,
  KeyRound,
  Download,
  FileText,
  Copy,
  Check,
  Eye,
  EyeOff,
  HardDrive,
} from 'lucide-react';
import type {
  Announcement,
  Assignment,
  AssignmentSubmission,
  AuthUser,
  Course,
  GradeCategory,
  ProjectWork,
} from '../types';
import { api } from '../api/client';
import { HeroBanner } from '../components/HeroBanner';
import { CoursesSection } from '../components/CoursesSection';
import { CourseDetailModal } from '../components/CourseDetailModal';
import { ProjectsSection } from '../components/ProjectsSection';
import { ProjectDetailModal } from '../components/ProjectDetailModal';
import { SubmitProjectModal } from '../components/SubmitProjectModal';
import { VirtualRoboLab } from '../components/VirtualRoboLab';
import { Footer } from '../components/Footer';
import {
  downloadCredentialsCsv,
  downloadCredentialsTxt,
  type ExportableCredential,
} from '../utils/credentialExport';
import { GoogleDrivePanel } from '../components/GoogleDrivePanel';

interface StudentPageProps {
  user: AuthUser;
  onUserUpdated: (user: AuthUser) => void;
  onLogout: () => void;
  initialPassword?: string | null;
  onSessionPasswordChange?: (password: string | null) => void;
}

type StudentTab = 'courses' | 'assignments' | 'projects' | 'simulator' | 'drive' | 'achievements';

function formatDateKk(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('kk-KZ', { year: 'numeric', month: 'short', day: 'numeric' });
}

function gradeLabel(category: GradeCategory): string {
  if (category === 'grade_5_6') return '5–6 сынып';
  if (category === 'grade_7_8') return '7–8 сынып';
  if (category === 'grade_9_11') return '9–11 сынып';
  return '5–11 сынып';
}

export const StudentPage: React.FC<StudentPageProps> = ({
  user,
  onUserUpdated,
  onLogout,
  initialPassword = null,
  onSessionPasswordChange,
}) => {
  const [activeTab, setActiveTab] = useState<StudentTab>('courses');
  const [selectedGrade, setSelectedGrade] = useState<GradeCategory>(
    user.gradeCategory && user.gradeCategory !== 'all' ? user.gradeCategory : 'all',
  );
  const [selectedQuarter, setSelectedQuarter] = useState<'all' | '1' | '2' | '3' | '4'>('all');

  const [courses, setCourses] = useState<Course[]>([]);
  const [projects, setProjects] = useState<ProjectWork[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [submissions, setSubmissions] = useState<AssignmentSubmission[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Account credentials banner & self-edit state
  const [credBannerDismissed, setCredBannerDismissed] = useState(false);
  const [showBannerPassword, setShowBannerPassword] = useState(false);
  const [credCopied, setCredCopied] = useState(false);
  const [credCurrentPassword, setCredCurrentPassword] = useState('');
  const [credNewUsername, setCredNewUsername] = useState(user.username ?? '');
  const [credNewPassword, setCredNewPassword] = useState('');
  const [credBusy, setCredBusy] = useState(false);
  const [credError, setCredError] = useState<string | null>(null);
  const [credSuccess, setCredSuccess] = useState<string | null>(null);

  useEffect(() => {
    setCredNewUsername(user.username ?? '');
  }, [user.username]);

  const studentExportCred: ExportableCredential = useMemo(
    () => ({
      name: user.name,
      roleLabel: 'Оқушы',
      grade: user.grade,
      school: user.school,
      username: user.username ?? user.email,
      email: user.email,
      password: initialPassword ?? undefined,
    }),
    [user.name, user.grade, user.school, user.username, user.email, initialPassword],
  );

  const handleCopyStudentCreds = async () => {
    const lines = [
      `Аты-жөні: ${user.name}`,
      `Логин: ${user.username ?? user.email}`,
      `Email: ${user.email}`,
      ...(initialPassword ? [`Құпиясөз: ${initialPassword}`] : []),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCredCopied(true);
      setTimeout(() => setCredCopied(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted iframes
    }
  };

  const handleUpdateOwnCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setCredError(null);
    setCredSuccess(null);
    const nextUsername = credNewUsername.trim();
    const nextPassword = credNewPassword;
    const isUsernameChanged = nextUsername.length > 0 && nextUsername !== (user.username ?? '');

    if (!credCurrentPassword) {
      setCredError('Қазіргі құпиясөзді енгізіңіз.');
      return;
    }
    if (!isUsernameChanged && nextPassword.length === 0) {
      setCredError('Жаңа логин немесе жаңа құпиясөз енгізіңіз.');
      return;
    }
    if (nextPassword.length > 0 && nextPassword.length < 6) {
      setCredError('Жаңа құпиясөз кемінде 6 таңбадан тұруы керек.');
      return;
    }

    setCredBusy(true);
    try {
      const res = await api.updateMyCredentials({
        currentPassword: credCurrentPassword,
        username: isUsernameChanged ? nextUsername : undefined,
        newPassword: nextPassword.length > 0 ? nextPassword : undefined,
      });
      onUserUpdated(res.user);
      const effectivePassword = nextPassword.length > 0 ? nextPassword : credCurrentPassword;
      onSessionPasswordChange?.(effectivePassword);
      setCredBannerDismissed(false);
      setCredCurrentPassword('');
      setCredNewPassword('');
      setCredSuccess('Логин мен құпиясөз жаңартылды! Енді TXT немесе CSV жүктеп алуға болады.');
    } catch (err) {
      setCredError(err instanceof Error ? err.message : 'Деректерді жаңарту сәтсіз болды.');
    } finally {
      setCredBusy(false);
    }
  };

  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [selectedProject, setSelectedProject] = useState<ProjectWork | null>(null);
  const [isSubmitProjectOpen, setIsSubmitProjectOpen] = useState(false);

  // Assignment submission modal state
  const [submittingAssignment, setSubmittingAssignment] = useState<Assignment | null>(null);
  const [subSummary, setSubSummary] = useState('');
  const [subCodeLang, setSubCodeLang] = useState<'cpp' | 'python' | 'blockly'>('blockly');
  const [subCode, setSubCode] = useState('');
  const [subQuizAnswers, setSubQuizAnswers] = useState<number[]>([]);
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});
  const [subResultBanner, setSubResultBanner] = useState<string | null>(null);
  const [subBusy, setSubBusy] = useState(false);

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => setToast(null), 3200);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [coursesRes, projectsRes, assignmentsRes, submissionsRes, annRes] = await Promise.all([
        api.getCourses('all'),
        api.getProjects(),
        api.getAssignments('all'),
        api.getSubmissions(),
        api.getAnnouncements(),
      ]);
      setCourses(coursesRes.courses);
      setProjects(projectsRes.projects);
      setAssignments(assignmentsRes.assignments);
      setSubmissions(submissionsRes.submissions);
      setAnnouncements(annRes.announcements);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Деректерді жүктеу мүмкін болмады.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const submissionByAssignment = useMemo(() => {
    const map = new Map<string, AssignmentSubmission>();
    submissions.forEach((s) => map.set(s.assignmentId, s));
    return map;
  }, [submissions]);

  const filteredAssignments = useMemo(() => {
    return assignments.filter((a) => {
      const gradeOk =
        selectedGrade === 'all' || a.gradeCategory === 'all' || a.gradeCategory === selectedGrade;
      const quarterOk =
        selectedQuarter === 'all' || a.title.startsWith(`${selectedQuarter}-тоқсан`);
      return gradeOk && quarterOk;
    });
  }, [assignments, selectedGrade, selectedQuarter]);

  const myProjects = useMemo(
    () => projects.filter((p) => p.ownerUserId === user.id),
    [projects, user.id],
  );

  const handleCompleteLesson = async (lessonId: string, courseId: string) => {
    try {
      const res = await api.completeLesson(courseId, lessonId);
      onUserUpdated(res.user);
      showToast('Сабақ аяқталды! Прогресс серверде сақталды (+50 XP).');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Сабақты сақтау сәтсіз болды.');
    }
  };

  const handleToggleLike = async (projectId: string) => {
    try {
      const res = await api.toggleProjectLike(projectId);
      setProjects((prev) => prev.map((p) => (p.id === projectId ? res.project : p)));
      setSelectedProject((prev) => (prev && prev.id === projectId ? res.project : prev));
      onUserUpdated(res.user);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ұнату сақталмады.');
    }
  };

  const handleCreateProject = async (projectData: ProjectWork) => {
    try {
      const res = await api.createProject(projectData);
      setProjects((prev) => [res.project, ...prev]);
      onUserUpdated(res.user);
      setActiveTab('projects');
      showToast('Жоба серверге жіберілді! Мұғалім тексерген соң жарияланады (+100 XP).');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Жобаны жіберу сәтсіз болды.');
    }
  };

  const openAssignmentSubmission = (assignment: Assignment) => {
    const existing = submissionByAssignment.get(assignment.id);
    const isEv3 = assignment.platformName.toLowerCase().includes('ev3');
    setSubmittingAssignment(assignment);
    setSubSummary(existing?.summary ?? '');
    setSubCodeLang(existing?.codeLanguage ?? (isEv3 ? 'blockly' : 'cpp'));
    setSubCode(existing?.codeSnippet ?? '');
    const qLen = assignment.questions?.length ?? 0;
    const initAnswers = Array.from({ length: qLen }, (_, idx) => existing?.quizAnswers?.[idx] ?? -1);
    setSubQuizAnswers(initAnswers);
    setCheckedSteps({});
    setSubResultBanner(null);
  };

  const handleSubmitAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submittingAssignment) return;
    setSubBusy(true);
    setSubResultBanner(null);
    try {
      const hasQuestions = (submittingAssignment.questions?.length ?? 0) > 0;
      const res = await api.submitAssignment(submittingAssignment.id, {
        summary: subSummary,
        codeLanguage: subCodeLang,
        codeSnippet: subCode,
        ...(hasQuestions ? { quizAnswers: subQuizAnswers } : {}),
      });
      setSubmissions((prev) => {
        const filtered = prev.filter((s) => s.assignmentId !== submittingAssignment.id);
        return [res.submission, ...filtered];
      });
      if (res.assignment) {
        const revealed = res.assignment;
        setAssignments((prev) => prev.map((a) => (a.id === revealed.id ? revealed : a)));
        setSubmittingAssignment(revealed);
      }
      onUserUpdated(res.user);
      if (typeof res.submission.quizTotal === 'number' && res.submission.quizTotal > 0) {
        const msg = `Жұмыс жіберілді! Тест нәтижесі: ${res.submission.quizScore ?? 0}/${res.submission.quizTotal}`;
        setSubResultBanner(msg);
        showToast(msg);
      } else {
        setSubmittingAssignment(null);
        showToast('Тапсырма мұғалімге тексеруге жіберілді!');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Тапсырманы жіберу мүмкін болмады.');
    } finally {
      setSubBusy(false);
    }
  };

  const level = Math.floor(user.xp / 100) + 1;
  const currentLevelXp = user.xp % 100;
  const gradedSubmissions = submissions.filter((s) => s.status === 'graded' && typeof s.score === 'number');

  const badges = [
    {
      id: 'first-step',
      name: 'Алғашқы қадам',
      desc: 'Алғашқы робототехника сабағын аяқтадыңыз',
      unlocked: user.completedLessons.length >= 1,
    },
    {
      id: 'schematic-pro',
      name: 'Схемотехник',
      desc: 'Кемінде 3 сабақты сәтті меңгердіңіз',
      unlocked: user.completedLessons.length >= 3,
    },
    {
      id: 'project-creator',
      name: 'Жас өнертапқыш',
      desc: 'Серверге өз жобалық жұмысыңызды жүктедіңіз',
      unlocked: myProjects.length >= 1,
    },
    {
      id: 'master-builder',
      name: 'Робо-шебер',
      desc: '300-ден астам XP ұпайын жинадыңыз',
      unlocked: user.xp >= 300,
    },
  ];

  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-100 flex flex-col">
      {/* 3-zone Header */}
      <header className="sticky top-0 z-40 w-full bg-[#0f172a]/95 backdrop-blur border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setActiveTab('courses')}
            className="flex items-center gap-2.5 shrink-0"
          >
            <div className="w-9 h-9 rounded-lg bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <Bot className="w-5 h-5" />
            </div>
            <span className="text-lg font-bold tracking-tight text-white whitespace-nowrap">
              RoboBilim
            </span>
          </button>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium">
            {[
              { id: 'courses' as const, label: 'Курстар', icon: BookOpen },
              { id: 'assignments' as const, label: 'Тапсырмалар', icon: ClipboardCheck },
              { id: 'projects' as const, label: 'Жобалар', icon: Cpu },
              { id: 'simulator' as const, label: 'Зертхана', icon: Bot },
              { id: 'drive' as const, label: 'Drive', icon: HardDrive },
              { id: 'achievements' as const, label: 'Жетістіктер', icon: Award },
            ].map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-1.5 pb-0.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-indigo-400 border-indigo-400'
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
              onClick={() => setIsSubmitProjectOpen(true)}
              className="hidden sm:flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg transition-colors whitespace-nowrap"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Жоба ұсыну</span>
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-slate-800/80 hover:bg-slate-800 border border-slate-700 rounded-lg transition-colors whitespace-nowrap"
              title="Шығу"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Шығу</span>
            </button>
          </div>
        </div>

        {/* Mobile nav */}
        <div className="lg:hidden flex items-center justify-around border-t border-slate-800/70 px-2 py-2 text-xs overflow-x-auto gap-1">
          {[
            { id: 'courses' as const, label: 'Курстар' },
            { id: 'assignments' as const, label: 'Тапсырма' },
            { id: 'projects' as const, label: 'Жобалар' },
            { id: 'simulator' as const, label: 'Зертхана' },
            { id: 'drive' as const, label: 'Drive' },
            { id: 'achievements' as const, label: 'Бейін' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`px-2.5 py-1 rounded whitespace-nowrap ${
                activeTab === item.id ? 'text-indigo-400 font-semibold' : 'text-slate-400'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      {/* Student Identity Strip */}
      <div className="bg-slate-900/60 border-b border-slate-800/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-white font-semibold">{user.name}</span>
            <span aria-hidden="true">·</span>
            <span>Оқушы</span>
            <span aria-hidden="true">·</span>
            <span>{user.grade ?? '7 сынып'}</span>
            {user.username && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-indigo-300">{user.username}</span>
              </>
            )}
            {user.school && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate max-w-[200px]">{user.school}</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-3 font-mono tabular-nums text-slate-300">
            <span>{user.xp} XP</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span>{user.completedLessons.length} сабақ</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span>{submissions.length} тапсырылған жұмыс</span>
          </div>
        </div>
      </div>

      {/* One-time post-registration / post-update credentials banner */}
      {initialPassword && !credBannerDismissed && (
        <div className="bg-indigo-950/60 border-b border-indigo-700/60">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-start gap-3 text-xs">
              <KeyRound className="w-4 h-4 text-indigo-300 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="font-semibold text-white">
                  Кіру деректеріңізді сақтап алыңыз (қауіпсіздік үшін тек осы сессияда көрсетіледі)
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-indigo-200">
                  <span>
                    Логин: <strong className="text-white select-all">{user.username ?? user.email}</strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    Құпиясөз:{' '}
                    <strong className="text-amber-300 select-all">
                      {showBannerPassword ? initialPassword : '••••••••'}
                    </strong>
                    <button
                      type="button"
                      onClick={() => setShowBannerPassword((prev) => !prev)}
                      className="text-indigo-300 hover:text-white"
                      aria-label={showBannerPassword ? 'Жасыру' : 'Көрсету'}
                    >
                      {showBannerPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void handleCopyStudentCreds()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 hover:bg-slate-800 text-xs font-semibold text-slate-200"
              >
                {credCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{credCopied ? 'Көшірілді' : 'Көшіру'}</span>
              </button>
              <button
                type="button"
                onClick={() => downloadCredentialsTxt([studentExportCred], 'robobilim_login')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>TXT жүктеу</span>
              </button>
              <button
                type="button"
                onClick={() => downloadCredentialsCsv([studentExportCred], 'robobilim_login')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV жүктеу</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('achievements')}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white"
              >
                Өзгерту
              </button>
              <button
                type="button"
                onClick={() => setCredBannerDismissed(true)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg"
                aria-label="Жабу"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 border border-indigo-500/50 text-white text-xs font-medium px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      <main className="flex-1">
        {error && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
            <div className="flex items-center justify-between gap-3 p-4 rounded-xl bg-rose-950/50 border border-rose-800/70 text-xs text-rose-200">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{error}</span>
              </div>
              <button
                type="button"
                onClick={loadData}
                className="px-3 py-1 bg-rose-900/70 hover:bg-rose-800 rounded-lg font-semibold text-white whitespace-nowrap"
              >
                Қайта жүктеу
              </button>
            </div>
          </div>
        )}

        {activeTab === 'courses' && (
          <>
            <HeroBanner
              selectedGrade={selectedGrade}
              onSelectGrade={setSelectedGrade}
              onExploreCourses={() => window.scrollTo({ top: 430, behavior: 'smooth' })}
              onExploreProjects={() => setActiveTab('projects')}
            />
            {announcements.length > 0 && (
              <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
                <div className="bg-indigo-950/30 border border-indigo-800/40 rounded-xl p-4 flex items-start gap-3">
                  <Bell className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <div className="text-xs font-semibold text-white">{announcements[0].title}</div>
                    <p className="text-xs text-slate-300 leading-relaxed">{announcements[0].body}</p>
                    <div className="text-[11px] text-slate-500 pt-1">
                      {announcements[0].authorName} · {formatDateKk(announcements[0].createdAt)}
                    </div>
                  </div>
                </div>
              </section>
            )}
            {loading ? (
              <div className="py-16 text-center text-sm text-slate-400">Курстар жүктелуде...</div>
            ) : (
              <CoursesSection
                courses={courses}
                selectedGrade={selectedGrade}
                onSelectCourse={(c) => setSelectedCourse(c)}
                completedLessonIds={user.completedLessons}
              />
            )}
          </>
        )}

        {activeTab === 'assignments' && (
          <section className="py-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-indigo-400 mb-1">
                  2026–2027 · 8в, 9в, 10в · LEGO EV3 · Spike · ЖИ · Arduino
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  Интерактивті тапсырмалар
                </h1>
                <p className="text-sm text-slate-400 mt-1 max-w-2xl">
                  Факультативтік күнтізбелік-жоспар бойынша қадамдық тапсырмаларды орындап, тест сұрақтарына жауап беріңіз және нәтижеңізді мұғалімге жіберіңіз.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-lg self-start">
                {(
                  [
                    { id: 'all', label: 'Барлығы' },
                    { id: 'grade_5_6', label: '5–6 сынып' },
                    { id: 'grade_7_8', label: '7–8 сынып' },
                    { id: 'grade_9_11', label: '9–11 сынып' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSelectedGrade(tab.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      selectedGrade === tab.id
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Quarter filter bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: 'Барлық тоқсан' },
                    { id: '1', label: '1-тоқсан · EV3 / Алгоритм' },
                    { id: '2', label: '2-тоқсан · Жарыс / Spike' },
                    { id: '3', label: '3-тоқсан · ЖИ (AI)' },
                    { id: '4', label: '4-тоқсан · Arduino' },
                  ] as const
                ).map((q) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setSelectedQuarter(q.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                      selectedQuarter === q.id
                        ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/50'
                        : 'bg-slate-900/70 text-slate-400 border-slate-800 hover:text-white hover:border-slate-700'
                    }`}
                  >
                    {q.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 font-mono tabular-nums">
                <span>Көрсетілгені: {filteredAssignments.length}</span>
                <span aria-hidden="true" className="text-slate-700">·</span>
                <span>Тапсырылды: {submissions.length}</span>
                <span aria-hidden="true" className="text-slate-700">·</span>
                <span>Бағаланды: {gradedSubmissions.length}</span>
              </div>
            </div>

            {filteredAssignments.length === 0 ? (
              <div className="py-14 text-center border border-dashed border-slate-800 rounded-2xl text-sm text-slate-400">
                Бұл сынып санаты бойынша әзірге тапсырмалар жоқ.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {filteredAssignments.map((asg) => {
                  const sub = submissionByAssignment.get(asg.id);
                  const statusLabel = !sub
                    ? 'Тапсырылмаған'
                    : sub.status === 'graded'
                      ? `Бағаланды: ${sub.score}/${asg.maxPoints}`
                      : sub.status === 'returned'
                        ? 'Түзетуге қайтарылды'
                        : 'Тексерілуде';
                  const stepCount = asg.steps?.length ?? 0;
                  const quizCount = asg.questions?.length ?? 0;

                  return (
                    <div
                      key={asg.id}
                      className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-indigo-700/60 transition-colors"
                    >
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                          <span className="font-semibold text-indigo-400">{gradeLabel(asg.gradeCategory)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{asg.platformName}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">Макс: {asg.maxPoints} балл</span>
                        </div>
                        <h3 className="text-base font-bold text-white leading-snug">
                          {asg.title}
                        </h3>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {asg.description}
                        </p>

                        {(asg.ev3Ports || stepCount > 0 || quizCount > 0) && (
                          <div className="pt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-400">
                            {asg.ev3Ports && (
                              <span className="text-cyan-300/90 font-mono">{asg.ev3Ports}</span>
                            )}
                            {asg.ev3Ports && (stepCount > 0 || quizCount > 0) && (
                              <span aria-hidden="true" className="text-slate-600">·</span>
                            )}
                            {stepCount > 0 && (
                              <span className="font-mono tabular-nums">{stepCount} қадам</span>
                            )}
                            {stepCount > 0 && quizCount > 0 && (
                              <span aria-hidden="true" className="text-slate-600">·</span>
                            )}
                            {quizCount > 0 && (
                              <span className="font-mono tabular-nums">{quizCount} тест сұрағы</span>
                            )}
                          </div>
                        )}

                        {sub?.teacherFeedback && (
                          <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800 text-xs space-y-1">
                            <div className="font-semibold text-emerald-400">Мұғалім пікірі:</div>
                            <p className="text-slate-300">{sub.teacherFeedback}</p>
                          </div>
                        )}
                      </div>

                      <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
                        <div className="text-xs space-y-0.5">
                          <div className="flex items-center gap-1.5 text-slate-400">
                            <Clock className="w-3.5 h-3.5" />
                            <span className="font-mono tabular-nums">Мерзімі: {formatDateKk(asg.dueDate)}</span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`font-semibold ${
                                !sub
                                  ? 'text-slate-400'
                                  : sub.status === 'graded'
                                    ? 'text-emerald-400'
                                    : sub.status === 'returned'
                                      ? 'text-amber-400'
                                      : 'text-cyan-400'
                              }`}
                            >
                              {statusLabel}
                            </span>
                            {typeof sub?.quizTotal === 'number' && sub.quizTotal > 0 && (
                              <span className="text-[11px] font-mono tabular-nums text-indigo-300">
                                · Тест: {sub.quizScore ?? 0}/{sub.quizTotal}
                              </span>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => openAssignmentSubmission(asg)}
                          className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg transition-colors whitespace-nowrap"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>{sub ? 'Қарау / жаңарту' : 'Орындау'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {activeTab === 'projects' && (
          <>
            {myProjects.length > 0 && (
              <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
                <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-5 space-y-3">
                  <h3 className="text-sm font-bold text-white">
                    Менің жіберген жобаларым ({myProjects.length})
                  </h3>
                  <div className="divide-y divide-slate-800">
                    {myProjects.map((p) => (
                      <div key={p.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div>
                          <div className="font-semibold text-slate-200">{p.title}</div>
                          {p.teacherFeedback && (
                            <div className="text-slate-400 mt-0.5">Мұғалім пікірі: {p.teacherFeedback}</div>
                          )}
                        </div>
                        <div className="flex items-center gap-3 font-mono tabular-nums">
                          {typeof p.gradeScore === 'number' && (
                            <span className="text-white">{p.gradeScore}/100</span>
                          )}
                          <span
                            className={`font-sans font-semibold ${
                              p.status === 'approved'
                                ? 'text-emerald-400'
                                : p.status === 'rejected'
                                  ? 'text-rose-400'
                                  : 'text-amber-400'
                            }`}
                          >
                            {p.status === 'approved'
                              ? 'Бекітілді'
                              : p.status === 'rejected'
                                ? 'Түзетуге қайтарылды'
                                : 'Тексерілуде'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )}
            <ProjectsSection
              projects={projects}
              selectedGrade={selectedGrade}
              onSelectProject={(p) => setSelectedProject(p)}
              onOpenSubmitModal={() => setIsSubmitProjectOpen(true)}
              onToggleLike={handleToggleLike}
              likedProjectIds={user.likedProjects}
            />
          </>
        )}

        {activeTab === 'simulator' && <VirtualRoboLab />}

        {activeTab === 'achievements' && (
          <section className="py-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="bg-gradient-to-r from-indigo-950/70 via-slate-900 to-slate-900 border border-indigo-900/50 rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-indigo-600/25 border border-indigo-500/50 flex flex-col items-center justify-center">
                  <span className="text-[10px] font-semibold text-indigo-300">Деңгей</span>
                  <span className="text-2xl font-bold text-white font-mono tabular-nums">{level}</span>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="text-xl font-bold text-white">{user.name}</h1>
                    <Flame className="w-4 h-4 text-amber-400" />
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    {user.grade} · {user.school} · {user.email}
                  </div>
                </div>
              </div>
              <div className="w-full md:w-64">
                <div className="flex justify-between text-xs text-slate-300 font-mono tabular-nums mb-1.5">
                  <span>{user.xp} XP</span>
                  <span>Келесі деңгейге: {100 - currentLevelXp} XP</span>
                </div>
                <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-500 rounded-full transition-all"
                    style={{ width: `${currentLevelXp}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Badges */}
              <div className="lg:col-span-5 space-y-3">
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber-400" />
                  <span>Марапаттар</span>
                </h2>
                <div className="space-y-2.5">
                  {badges.map((b) => (
                    <div
                      key={b.id}
                      className={`p-4 rounded-xl border flex items-start justify-between gap-3 ${
                        b.unlocked
                          ? 'bg-slate-900 border-indigo-800/60'
                          : 'bg-slate-950/40 border-slate-800/60 opacity-60'
                      }`}
                    >
                      <div>
                        <div className="text-sm font-semibold text-white">{b.name}</div>
                        <div className="text-xs text-slate-400 mt-0.5">{b.desc}</div>
                      </div>
                      <span
                        className={`text-xs font-semibold shrink-0 ${
                          b.unlocked ? 'text-emerald-400' : 'text-slate-500'
                        }`}
                      >
                        {b.unlocked ? 'Ашылды' : 'Жабық'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Grades table + announcements */}
              <div className="lg:col-span-7 space-y-6">
                <div className="space-y-3">
                  <h2 className="text-base font-bold text-white">Бағалар журналы</h2>
                  <div className="bg-slate-900/80 border border-slate-800 rounded-xl overflow-hidden">
                    {submissions.length === 0 ? (
                      <div className="p-6 text-xs text-slate-400 text-center">
                        Әзірге тапсырылған жұмыстар жоқ.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left">
                          <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                            <tr>
                              <th className="py-2.5 px-4">Тапсырма</th>
                              <th className="py-2.5 px-4">Мәртебе</th>
                              <th className="py-2.5 px-4 text-right">Балл</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/80">
                            {submissions.map((s) => (
                              <tr key={s.id}>
                                <td className="py-2.5 px-4 text-slate-200 font-medium">
                                  {s.assignmentTitle}
                                </td>
                                <td className="py-2.5 px-4 text-slate-400">
                                  {s.status === 'graded'
                                    ? 'Бағаланды'
                                    : s.status === 'returned'
                                      ? 'Қайтарылды'
                                      : 'Тексерілуде'}
                                </td>
                                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-white">
                                  {typeof s.score === 'number' ? `${s.score}/${s.maxPoints ?? 100}` : '—'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-3">
                  <h2 className="text-base font-bold text-white">Мұғалім хабарландырулары</h2>
                  {announcements.length === 0 ? (
                    <div className="p-6 text-xs text-slate-400 border border-slate-800 rounded-xl text-center">
                      Хабарландырулар жоқ.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {announcements.map((a) => (
                        <div key={a.id} className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1">
                          <div className="text-sm font-semibold text-white">{a.title}</div>
                          <p className="text-xs text-slate-300 leading-relaxed">{a.body}</p>
                          <div className="text-[11px] text-slate-500 pt-1">
                            {a.authorName} · {gradeLabel(a.gradeCategory)} · {formatDateKk(a.createdAt)}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Account Credentials Download & Edit Card */}
                <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-base font-bold text-white flex items-center gap-2">
                        <KeyRound className="w-4 h-4 text-indigo-400" />
                        <span>Логин және құпиясөз</span>
                      </h2>
                      <p className="text-xs text-slate-400 mt-1">
                        Логиніңіз: <span className="font-mono text-indigo-300 select-all">{user.username ?? '—'}</span> · Email: <span className="font-mono text-slate-300 select-all">{user.email}</span>
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => downloadCredentialsTxt([studentExportCred], 'robobilim_login')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>TXT жүктеу</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadCredentialsCsv([studentExportCred], 'robobilim_login')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>CSV жүктеу</span>
                      </button>
                    </div>
                  </div>

                  {!initialPassword && (
                    <p className="text-[11px] text-slate-500">
                      Қауіпсіздік үшін құпиясөз серверде шифрланған. Құпиясөзіңізбен бірге жүктеп алғыңыз келсе, төменде жаңа құпиясөз сақтаңыз.
                    </p>
                  )}

                  {credError && (
                    <div className="p-3 rounded-lg bg-rose-950/60 border border-rose-800 text-xs text-rose-200">
                      {credError}
                    </div>
                  )}
                  {credSuccess && (
                    <div className="p-3 rounded-lg bg-emerald-950/60 border border-emerald-800 text-xs text-emerald-200">
                      {credSuccess}
                    </div>
                  )}

                  <form onSubmit={handleUpdateOwnCredentials} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Қазіргі құпиясөз *</label>
                      <input
                        type="password"
                        required
                        value={credCurrentPassword}
                        onChange={(e) => setCredCurrentPassword(e.target.value)}
                        placeholder="Растау үшін енгізіңіз"
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Жаңа логин</label>
                      <input
                        type="text"
                        value={credNewUsername}
                        onChange={(e) => setCredNewUsername(e.target.value)}
                        placeholder="Мысалы: askar.8v"
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Жаңа құпиясөз</label>
                      <input
                        type="password"
                        value={credNewPassword}
                        onChange={(e) => setCredNewPassword(e.target.value)}
                        placeholder="Кемінде 6 таңба"
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div className="sm:col-span-3 flex justify-end">
                      <button
                        type="submit"
                        disabled={credBusy}
                        className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold disabled:opacity-50"
                      >
                        {credBusy ? 'Сақталуда...' : 'Логин/құпиясөзді өзгерту'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          </section>
        )}
        {activeTab === 'drive' && (
          <section className="py-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <GoogleDrivePanel
              theme="dark"
              heading="Google Drive"
              description="Өз робототехника жобаларыңыз, кодтарыңыз және презентацияларыңызды Google Drive-та сақтап басқарыңыз."
            />
          </section>
        )}
      </main>

      {/* Modals */}
      {selectedCourse && (
        <CourseDetailModal
          course={selectedCourse}
          onClose={() => setSelectedCourse(null)}
          onCompleteLesson={handleCompleteLesson}
          completedLessonIds={user.completedLessons}
          onOpenSimulatorWithTopic={() => setActiveTab('simulator')}
        />
      )}

      {selectedProject && (
        <ProjectDetailModal
          project={selectedProject}
          onClose={() => setSelectedProject(null)}
          onToggleLike={handleToggleLike}
          isLiked={user.likedProjects.includes(selectedProject.id)}
        />
      )}

      <SubmitProjectModal
        isOpen={isSubmitProjectOpen}
        onClose={() => setIsSubmitProjectOpen(false)}
        onSubmit={handleCreateProject}
      />

      {submittingAssignment && (() => {
        const existingSub = submissionByAssignment.get(submittingAssignment.id);
        const steps = submittingAssignment.steps ?? [];
        const questions = submittingAssignment.questions ?? [];
        const checkedCount = steps.filter((_, idx) => checkedSteps[idx]).length;

        return (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-[#0f172a] border border-slate-700 rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
              <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/90 shrink-0">
                <div className="min-w-0 pr-4">
                  <div className="text-[11px] text-indigo-400 font-semibold">
                    {gradeLabel(submittingAssignment.gradeCategory)} · {submittingAssignment.platformName} · {submittingAssignment.maxPoints} балл
                  </div>
                  <h2 className="text-base font-bold text-white truncate">
                    {submittingAssignment.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSubmittingAssignment(null)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmitAssignment} className="p-6 space-y-5 overflow-y-auto flex-1">
                {subResultBanner && (
                  <div className="p-3.5 rounded-xl bg-emerald-950/60 border border-emerald-700/60 flex items-center gap-2.5 text-xs text-emerald-200 font-medium">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{subResultBanner}</span>
                  </div>
                )}

                {existingSub && (existingSub.status === 'graded' || existingSub.status === 'returned') && (
                  <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-emerald-400">
                        {existingSub.status === 'graded'
                          ? `Мұғалім бағасы: ${existingSub.score}/${submittingAssignment.maxPoints}`
                          : 'Түзетуге қайтарылды'}
                      </span>
                      {typeof existingSub.quizTotal === 'number' && existingSub.quizTotal > 0 && (
                        <span className="font-mono tabular-nums text-indigo-300">
                          Тест: {existingSub.quizScore ?? 0}/{existingSub.quizTotal}
                        </span>
                      )}
                    </div>
                    {existingSub.teacherFeedback && (
                      <p className="text-slate-300">{existingSub.teacherFeedback}</p>
                    )}
                  </div>
                )}

                {(steps.length > 0 || questions.length > 0) && (() => {
                  const answeredCount = subQuizAnswers.filter((a) => a >= 0).length;
                  const totalItems = steps.length + questions.length;
                  const doneItems = checkedCount + answeredCount;
                  const pct = totalItems > 0 ? Math.round((doneItems / totalItems) * 100) : 0;
                  return (
                    <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono tabular-nums">
                        <span>Орындалу прогресі: {pct}%</span>
                        <span>
                          {steps.length > 0 ? `Қадам: ${checkedCount}/${steps.length}` : ''}
                          {steps.length > 0 && questions.length > 0 ? ' · ' : ''}
                          {questions.length > 0 ? `Тест: ${answeredCount}/${questions.length}` : ''}
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-indigo-500 transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })()}

                <p className="text-xs text-slate-300 leading-relaxed">
                  {submittingAssignment.description}
                </p>

                {submittingAssignment.ev3Ports && (
                  <div className="p-3.5 rounded-xl bg-slate-950 border border-cyan-900/50 flex items-start gap-2.5 text-xs">
                    <Cable className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold text-cyan-300 mb-0.5">
                        {submittingAssignment.platformName.toLowerCase().includes('ev3')
                          ? 'EV3 порттарын қосу сұлбасы'
                          : submittingAssignment.platformName.toLowerCase().includes('интеллект')
                            ? 'Қолданылатын ЖИ құралдары'
                            : 'Құрылғылар мен қосылу сұлбасы'}
                      </div>
                      <div className="text-slate-200 font-mono text-[11px]">{submittingAssignment.ev3Ports}</div>
                    </div>
                  </div>
                )}

                {steps.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-white flex items-center gap-1.5">
                        <ListChecks className="w-4 h-4 text-indigo-400" />
                        Орындау қадамдары
                      </span>
                      <span className="font-mono tabular-nums text-slate-400">
                        {checkedCount}/{steps.length}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {steps.map((stepText, idx) => {
                        const checked = Boolean(checkedSteps[idx]);
                        return (
                          <label
                            key={idx}
                            className={`flex items-start gap-2.5 p-2.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                              checked
                                ? 'bg-indigo-950/30 border-indigo-700/60 text-slate-300'
                                : 'bg-slate-950/60 border-slate-800 text-slate-200 hover:border-slate-700'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) =>
                                setCheckedSteps((prev) => ({ ...prev, [idx]: e.target.checked }))
                              }
                              className="mt-0.5 accent-indigo-500"
                            />
                            <span className={checked ? 'line-through text-slate-400' : ''}>
                              {idx + 1}. {stepText}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}

                {questions.length > 0 && (
                  <div className="space-y-3 pt-2 border-t border-slate-800">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-white flex items-center gap-1.5">
                        <HelpCircle className="w-4 h-4 text-indigo-400" />
                        Тексеру тест сұрақтары ({questions.length})
                      </span>
                      {existingSub && typeof existingSub.quizTotal === 'number' && (
                        <span className="font-mono tabular-nums text-emerald-400 font-semibold">
                          Нәтиже: {existingSub.quizScore ?? 0}/{existingSub.quizTotal}
                        </span>
                      )}
                    </div>
                    {questions.map((q, qIdx) => {
                      const chosen = subQuizAnswers[qIdx] ?? -1;
                      const isRevealed = Boolean(existingSub) && q.correctIndex >= 0;
                      const prevChosen = existingSub?.quizAnswers?.[qIdx] ?? -1;
                      return (
                        <div
                          key={q.id}
                          className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2.5"
                        >
                          <div className="text-xs font-semibold text-slate-100">
                            {qIdx + 1}. {q.question}
                          </div>
                          <div className="space-y-1.5">
                            {q.options.map((opt, optIdx) => {
                              const selected = chosen === optIdx;
                              const isCorrectOpt = isRevealed && q.correctIndex === optIdx;
                              const isWrongPrev =
                                isRevealed && prevChosen === optIdx && q.correctIndex !== optIdx && selected;
                              return (
                                <button
                                  key={optIdx}
                                  type="button"
                                  onClick={() =>
                                    setSubQuizAnswers((prev) => {
                                      const next = [...prev];
                                      next[qIdx] = optIdx;
                                      return next;
                                    })
                                  }
                                  className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition-colors flex items-center justify-between gap-2 ${
                                    isCorrectOpt
                                      ? 'bg-emerald-950/50 border-emerald-600/70 text-emerald-200'
                                      : isWrongPrev
                                        ? 'bg-rose-950/50 border-rose-700/70 text-rose-200'
                                        : selected
                                          ? 'bg-indigo-950/60 border-indigo-500 text-white'
                                          : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-700'
                                  }`}
                                >
                                  <span>{opt}</span>
                                  {isCorrectOpt && (
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                          {isRevealed && q.explanation && (
                            <p className="text-[11px] text-slate-400 pt-1">
                              Түсіндірме: {q.explanation}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="space-y-4 pt-2 border-t border-slate-800">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Орындау барысы / нәтиже сипаттамасы
                    </label>
                    <textarea
                      rows={3}
                      value={subSummary}
                      onChange={(e) => setSubSummary(e.target.value)}
                      placeholder="EV3 роботын қалай құрастырғаныңызды және қандай мәндерді баптағаныңызды жазыңыз..."
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3.5 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-semibold text-slate-300">Бағдарлама коды / алгоритм</label>
                      <select
                        value={subCodeLang}
                        onChange={(e) => setSubCodeLang(e.target.value as 'cpp' | 'python' | 'blockly')}
                        className="bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs text-slate-300"
                      >
                        <option value="blockly">EV3-G блоктары</option>
                        <option value="python">Python (ev3dev / Pybricks)</option>
                        <option value="cpp">C++ (Arduino)</option>
                      </select>
                    </div>
                    <textarea
                      rows={5}
                      value={subCode}
                      onChange={(e) => setSubCode(e.target.value)}
                      placeholder="Мысалы: MoveSteering(B+C, power=50, rotations=2.3) -> Turn90()"
                      className="w-full bg-[#090d16] border border-slate-700 rounded-lg p-3 text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setSubmittingAssignment(null)}
                    className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white"
                  >
                    Жабу
                  </button>
                  <button
                    type="submit"
                    disabled={subBusy}
                    className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{subBusy ? 'Жіберілуде...' : existingSub ? 'Жаңартып жіберу' : 'Мұғалімге жіберу'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      <Footer
        onSelectTab={(tab) => {
          if (tab === 'profile') setActiveTab('achievements');
          else setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    </div>
  );
};
