import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  Users,
  BookOpen,
  ClipboardList,
  FolderGit2,
  FileCheck2,
  Megaphone,
  KeyRound,
  LogOut,
  Plus,
  Trash2,
  Edit3,
  Search,
  RefreshCw,
  Copy,
  Check,
  X,
  ShieldCheck,
  AlertCircle,
  Upload,
  Download,
  FileText,
  Eye,
  EyeOff,
  HardDrive,
} from 'lucide-react';
import type {
  AdminOverview,
  AdminUserRow,
  Announcement,
  Assignment,
  AssignmentSubmission,
  AuthUser,
  Course,
  GradeCategory,
  IssuedUserCredential,
  PlatformType,
  ProjectStatus,
  ProjectWork,
  UserRole,
} from '../types';
import { api } from '../api/client';
import {
  downloadCredentialsCsv,
  downloadCredentialsTxt,
  type ExportableCredential,
} from '../utils/credentialExport';
import { GoogleDrivePanel } from '../components/GoogleDrivePanel';

interface AdminPageProps {
  user: AuthUser;
  onUserUpdated: (user: AuthUser) => void;
  onLogout: () => void;
}

type AdminTab =
  | 'overview'
  | 'users'
  | 'courses'
  | 'assignments'
  | 'projects'
  | 'submissions'
  | 'announcements'
  | 'drive'
  | 'security';

const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Админ',
  teacher: 'Мұғалім',
  student: 'Оқушы',
};

const ROLE_BADGE_CLASS: Record<UserRole, string> = {
  admin: 'bg-slate-900 text-white border-slate-900',
  teacher: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  student: 'bg-blue-50 text-blue-700 border-blue-200',
};

const GRADE_OPTIONS: { value: GradeCategory; label: string }[] = [
  { value: 'all', label: 'Барлық сынып' },
  { value: 'grade_5_6', label: '5–6 сынып' },
  { value: 'grade_7_8', label: '7–8 сынып' },
  { value: 'grade_9_11', label: '9–11 сынып' },
];

const STUDENT_GRADES = [
  '5 сынып',
  '6 сынып',
  '7 сынып',
  '8 сынып',
  '9 сынып',
  '10 сынып',
  '11 сынып',
];

export const AdminPage: React.FC<AdminPageProps> = ({ user, onUserUpdated, onLogout }) => {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Server data
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [projects, setProjects] = useState<ProjectWork[]>([]);
  const [submissions, setSubmissions] = useState<AssignmentSubmission[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);

  // Filters
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');

  // Modals & Credentials
  const [issuedCred, setIssuedCred] = useState<IssuedUserCredential | null>(null);
  const [quickEditCred, setQuickEditCred] = useState<{
    cred: IssuedUserCredential;
    source: 'single' | 'bulk';
  } | null>(null);
  const [quickEditUsername, setQuickEditUsername] = useState('');
  const [quickEditPassword, setQuickEditPassword] = useState('');
  const [quickEditBusy, setQuickEditBusy] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUserRow | null>(null);
  const [resetUser, setResetUser] = useState<AdminUserRow | null>(null);
  const [showCreateCourse, setShowCreateCourse] = useState(false);
  const [showCreateAssignment, setShowCreateAssignment] = useState(false);
  const [reviewingProject, setReviewingProject] = useState<ProjectWork | null>(null);
  const [gradingSubmission, setGradingSubmission] = useState<AssignmentSubmission | null>(null);
  const [showCreateAnnouncement, setShowCreateAnnouncement] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<{
    label: string;
    onConfirm: () => Promise<void>;
  } | null>(null);

  // Create User form
  const [newUserName, setNewUserName] = useState('');
  const [newUserRole, setNewUserRole] = useState<UserRole>('student');
  const [newUserUsername, setNewUserUsername] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserGrade, setNewUserGrade] = useState('7 сынып');
  const [newUserSchool, setNewUserSchool] = useState('');

  // Bulk import state
  const [showBulkImport, setShowBulkImport] = useState(false);
  const [bulkRole, setBulkRole] = useState<'student' | 'teacher'>('student');
  const [bulkDefaultGrade, setBulkDefaultGrade] = useState('7 сынып');
  const [bulkDefaultSchool, setBulkDefaultSchool] = useState('');
  const [bulkText, setBulkText] = useState('');
  const [bulkSubmitting, setBulkSubmitting] = useState(false);
  const [bulkResult, setBulkResult] = useState<{
    createdCount: number;
    skipped: { line: string; reason: string }[];
    credentials: IssuedUserCredential[];
  } | null>(null);

  // Edit User form
  const [editName, setEditName] = useState('');
  const [editRole, setEditRole] = useState<UserRole>('student');
  const [editUsername, setEditUsername] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editGrade, setEditGrade] = useState('7 сынып');
  const [editSchool, setEditSchool] = useState('');

  // Reset password
  const [resetPasswordInput, setResetPasswordInput] = useState('');

  // Course form
  const [courseTitle, setCourseTitle] = useState('');
  const [courseDesc, setCourseDesc] = useState('');
  const [courseGradeLevel, setCourseGradeLevel] = useState<Course['gradeLevel']>('7-8 сынып');
  const [coursePlatform, setCoursePlatform] = useState<PlatformType>('lego');
  const [coursePlatformName, setCoursePlatformName] = useState('LEGO Mindstorms EV3');
  const [courseDifficulty, setCourseDifficulty] = useState<Course['difficulty']>('Орташа');
  const [courseHours, setCourseHours] = useState(12);
  const [courseLessonTitle, setCourseLessonTitle] = useState('Кіріспе сабақ');
  const [courseLessonTheory, setCourseLessonTheory] = useState('');

  // Assignment form
  const [asgTitle, setAsgTitle] = useState('');
  const [asgDesc, setAsgDesc] = useState('');
  const [asgGradeCat, setAsgGradeCat] = useState<GradeCategory>('grade_7_8');
  const [asgPlatform, setAsgPlatform] = useState('LEGO Mindstorms EV3');
  const [asgPorts, setAsgPorts] = useState('');
  const [asgDueDate, setAsgDueDate] = useState(() => {
    const d = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    return d.toISOString().slice(0, 10);
  });
  const [asgPoints, setAsgPoints] = useState(100);

  // Project review form
  const [projStatus, setProjStatus] = useState<ProjectStatus>('approved');
  const [projScore, setProjScore] = useState(95);
  const [projFeedback, setProjFeedback] = useState('');

  // Submission grade form
  const [subStatus, setSubStatus] = useState<'graded' | 'returned'>('graded');
  const [subScore, setSubScore] = useState(100);
  const [subFeedback, setSubFeedback] = useState('');

  // Announcement form
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annGradeCat, setAnnGradeCat] = useState<GradeCategory>('all');

  // Self Security form
  const [selfCurrentPassword, setSelfCurrentPassword] = useState('');
  const [selfUsername, setSelfUsername] = useState(user.username ?? 'admin');
  const [selfNewPassword, setSelfNewPassword] = useState('');
  const [selfBusy, setSelfBusy] = useState(false);

  const showNotice = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3200);
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ov, us, cs, asg, pr, sb, an] = await Promise.all([
        api.getAdminOverview(),
        api.getAdminUsers(),
        api.getCourses('all'),
        api.getAssignments('all'),
        api.getProjects(),
        api.getAdminSubmissions(),
        api.getAnnouncements(),
      ]);
      setOverview(ov.overview);
      setUsers(us.users);
      setCourses(cs.courses);
      setAssignments(asg.assignments);
      setProjects(pr.projects);
      setSubmissions(sb.submissions);
      setAnnouncements(an.announcements);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Деректерді жүктеу мүмкін болмады.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.school.toLowerCase().includes(q) ||
        u.grade.toLowerCase().includes(q)
      );
    });
  }, [users, roleFilter, userSearch]);

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((cur) => (cur === key ? null : cur)), 1800);
    } catch {
      // Ignore clipboard failures in restricted frames
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await api.createAdminUser({
        name: newUserName,
        role: newUserRole,
        username: newUserUsername.trim() || undefined,
        email: newUserEmail.trim() || undefined,
        password: newUserPassword.trim() || undefined,
        grade: newUserRole === 'student' ? newUserGrade : undefined,
        school: newUserSchool.trim() || undefined,
      });
      setShowCreateUser(false);
      setNewUserName('');
      setNewUserUsername('');
      setNewUserEmail('');
      setNewUserPassword('');
      setNewUserSchool('');
      setIssuedCred(res.credentials);
      showNotice('Жаңа аккаунт сәтті құрылды.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Аккаунт құру сәтсіз болды.');
    }
  };

  const openEditUser = (u: AdminUserRow) => {
    setEditingUser(u);
    setEditName(u.name);
    setEditRole(u.role);
    setEditUsername(u.username);
    setEditEmail(u.email);
    setEditGrade(u.grade || '7 сынып');
    setEditSchool(u.school);
  };

  const handleSaveEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setError(null);
    try {
      await api.updateAdminUser(editingUser.id, {
        name: editName,
        role: editRole,
        username: editUsername.trim() || undefined,
        email: editEmail.trim() || undefined,
        grade: editRole === 'student' ? editGrade : undefined,
        school: editSchool,
      });
      setEditingUser(null);
      showNotice('Пайдаланушы деректері жаңартылды.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Өзгерту сәтсіз болды.');
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetUser) return;
    setError(null);
    try {
      const res = await api.resetAdminUserPassword(
        resetUser.id,
        resetPasswordInput.trim() || undefined,
      );
      setResetUser(null);
      setResetPasswordInput('');
      setIssuedCred(res.credentials);
      showNotice('Құпиясөз жаңартылды.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Құпиясөзді жаңарту сәтсіз болды.');
    }
  };

  const openQuickEditCred = (cred: IssuedUserCredential, source: 'single' | 'bulk') => {
    setQuickEditCred({ cred, source });
    setQuickEditUsername(cred.username);
    setQuickEditPassword(cred.password);
    setError(null);
  };

  const handleSaveQuickEditCred = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickEditCred) return;
    const { cred, source } = quickEditCred;
    const nextUsername = quickEditUsername.trim();
    const nextPassword = quickEditPassword.trim();
    if (nextUsername.length < 3) {
      setError('Логин кемінде 3 таңбадан тұруы керек.');
      return;
    }
    if (nextPassword.length > 0 && nextPassword.length < 6) {
      setError('Құпиясөз кемінде 6 таңбадан тұруы керек.');
      return;
    }

    setQuickEditBusy(true);
    setError(null);
    try {
      let finalUsername = cred.username;
      let finalEmail = cred.email;
      let finalPassword = cred.password;

      if (nextUsername !== cred.username) {
        const updated = await api.updateAdminUser(cred.id, { username: nextUsername });
        finalUsername = updated.user.username;
        finalEmail = updated.user.email;
      }

      if (nextPassword !== cred.password) {
        const res = await api.resetAdminUserPassword(
          cred.id,
          nextPassword.length > 0 ? nextPassword : undefined,
        );
        finalPassword = res.credentials.password;
      }

      const nextCred: IssuedUserCredential = {
        ...cred,
        username: finalUsername,
        email: finalEmail,
        password: finalPassword,
      };

      if (source === 'single') {
        setIssuedCred(nextCred);
      } else {
        setBulkResult((prev) =>
          prev
            ? {
                ...prev,
                credentials: prev.credentials.map((item) =>
                  item.id === nextCred.id ? nextCred : item,
                ),
              }
            : prev,
        );
      }

      setQuickEditCred(null);
      showNotice('Логин мен құпиясөз жаңартылды — енді жүктеп алуға болады.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Логин немесе құпиясөзді өзгерту сәтсіз болды.');
    } finally {
      setQuickEditBusy(false);
    }
  };

  const toExportableAdminCred = (c: IssuedUserCredential): ExportableCredential => ({
    name: c.name,
    roleLabel: ROLE_LABELS[c.role],
    username: c.username,
    email: c.email,
    password: c.password,
  });

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api.createCourse({
        title: courseTitle,
        description: courseDesc,
        gradeLevel: courseGradeLevel,
        platform: coursePlatform,
        platformName: coursePlatformName,
        difficulty: courseDifficulty,
        durationHours: courseHours,
        iconType: coursePlatform === 'lego' ? 'lego' : coursePlatform === 'arduino' ? 'arduino' : 'code',
        learningOutcomes: ['Практикалық құрастыру және бағдарламалау'],
        prerequisites: 'Бастапқы деңгей',
        firstLessonTitle: courseLessonTitle,
        firstLessonTheory: courseLessonTheory || 'Бұл сабақта тақырыптың негізгі қағидалары қарастырылады.',
        firstLessonCode: '',
        firstLessonLanguage: coursePlatform === 'python' ? 'python' : 'blockly',
      });
      setShowCreateCourse(false);
      setCourseTitle('');
      setCourseDesc('');
      setCourseLessonTheory('');
      showNotice('Жаңа курс қосылды.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Курс қосу сәтсіз болды.');
    }
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api.createAssignment({
        title: asgTitle,
        description: asgDesc,
        gradeCategory: asgGradeCat,
        platformName: asgPlatform,
        ev3Ports: asgPorts.trim() || undefined,
        dueDate: asgDueDate,
        maxPoints: asgPoints,
      });
      setShowCreateAssignment(false);
      setAsgTitle('');
      setAsgDesc('');
      setAsgPorts('');
      showNotice('Жаңа тапсырма қосылды.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Тапсырма қосу сәтсіз болды.');
    }
  };

  const handleReviewProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewingProject) return;
    setError(null);
    try {
      await api.reviewProject(reviewingProject.id, {
        status: projStatus,
        gradeScore: projStatus === 'approved' ? projScore : undefined,
        teacherFeedback: projFeedback,
      });
      setReviewingProject(null);
      showNotice('Жоба мәртебесі жаңартылды.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Жобаны тексеру сәтсіз болды.');
    }
  };

  const handleGradeSubmission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gradingSubmission) return;
    setError(null);
    try {
      await api.gradeSubmission(gradingSubmission.id, {
        status: subStatus,
        score: subStatus === 'graded' ? subScore : undefined,
        teacherFeedback: subFeedback,
      });
      setGradingSubmission(null);
      showNotice('Баға сақталды.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Бағалау сәтсіз болды.');
    }
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api.createAnnouncement({
        title: annTitle,
        body: annBody,
        gradeCategory: annGradeCat,
      });
      setShowCreateAnnouncement(false);
      setAnnTitle('');
      setAnnBody('');
      showNotice('Хабарландыру жарияланды.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Хабарландыру жасау сәтсіз болды.');
    }
  };

  const handleSaveSelfCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setSelfBusy(true);
    setError(null);
    try {
      const res = await api.updateAdminSelfCredentials({
        currentPassword: selfCurrentPassword,
        username: selfUsername.trim() || undefined,
        newPassword: selfNewPassword.trim() || undefined,
      });
      onUserUpdated(res.user);
      setSelfCurrentPassword('');
      setSelfNewPassword('');
      showNotice('Админ логин/құпиясөзі жаңартылды.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Деректерді жаңарту сәтсіз болды.');
    } finally {
      setSelfBusy(false);
    }
  };

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'overview', label: 'Шолу', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'users', label: 'Пайдаланушылар', icon: <Users className="w-4 h-4" />, count: users.length },
    { id: 'courses', label: 'Курстар', icon: <BookOpen className="w-4 h-4" />, count: courses.length },
    { id: 'assignments', label: 'Тапсырмалар', icon: <ClipboardList className="w-4 h-4" />, count: assignments.length },
    { id: 'projects', label: 'Жобалар', icon: <FolderGit2 className="w-4 h-4" />, count: overview?.pendingProjects || undefined },
    { id: 'submissions', label: 'Жұмыстар', icon: <FileCheck2 className="w-4 h-4" />, count: overview?.ungradedSubmissions || undefined },
    { id: 'announcements', label: 'Хабарландыру', icon: <Megaphone className="w-4 h-4" />, count: announcements.length },
    { id: 'drive', label: 'Google Drive', icon: <HardDrive className="w-4 h-4" /> },
    { id: 'security', label: 'Қауіпсіздік', icon: <KeyRound className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/90">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <div className="text-sm sm:text-base font-extrabold tracking-tight text-slate-900 truncate">
                RoboBilim Админ
              </div>
              <div className="text-[11px] text-slate-500 font-mono truncate">
                {user.name} · @{user.username ?? 'admin'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void loadAll()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Жаңарту</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-white transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Шығу</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col lg:flex-row gap-6 flex-1">
        {/* Sidebar Navigation */}
        <aside className="lg:w-60 shrink-0">
          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto pb-2 lg:pb-0">
            {navItems.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-white hover:text-slate-900 border border-transparent hover:border-slate-200'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {item.count !== undefined && (
                    <span
                      className={`text-[11px] font-mono px-1.5 py-0.5 rounded-md ${
                        active ? 'bg-white/20 text-white' : 'bg-slate-200/80 text-slate-700'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-w-0 space-y-5">
          {toast && (
            <div className="px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs sm:text-sm font-medium text-emerald-800 flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{toast}</span>
            </div>
          )}

          {error && (
            <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700 flex items-start justify-between gap-2">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
              <button type="button" onClick={() => setError(null)} className="text-red-500 hover:text-red-800">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* TAB: OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Жалпы шолу</h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  Платформадағы барлық пайдаланушылар, курстар, EV3 тапсырмалар мен жобалар бойынша толық бақылау.
                </p>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Барлық пайдаланушы', value: overview?.totalUsers ?? '—', sub: `${overview?.totalStudents ?? 0} оқушы · ${overview?.totalTeachers ?? 0} мұғалім` },
                  { label: 'Курстар мен тапсырма', value: overview ? overview.totalCourses + overview.totalAssignments : '—', sub: `${overview?.totalCourses ?? 0} курс · ${overview?.totalAssignments ?? 0} тапсырма` },
                  { label: 'Жобалар', value: overview?.totalProjects ?? '—', sub: `${overview?.pendingProjects ?? 0} тексерісте` },
                  { label: 'Тапсырылған жұмыс', value: overview?.totalSubmissions ?? '—', sub: `${overview?.ungradedSubmissions ?? 0} бағаланбаған` },
                ].map((stat) => (
                  <div key={stat.label} className="bg-white border border-slate-200/90 rounded-2xl p-5">
                    <div className="text-xs font-medium text-slate-500">{stat.label}</div>
                    <div className="text-3xl font-extrabold text-slate-900 font-mono tabular-nums mt-1.5">
                      {stat.value}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1.5">{stat.sub}</div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                <div className="bg-white border border-slate-200/90 rounded-2xl p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-sm font-bold text-slate-900">Соңғы тіркелгендер</h2>
                    <button
                      type="button"
                      onClick={() => setTab('users')}
                      className="text-xs font-semibold text-blue-700 hover:underline"
                    >
                      Барлығы
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {(overview?.recentUsers ?? []).map((u) => (
                      <div key={u.id} className="py-2.5 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-900 truncate">{u.name}</div>
                          <div className="text-xs text-slate-500 font-mono truncate">@{u.username} · {u.email}</div>
                        </div>
                        <span className={`px-2 py-0.5 rounded-lg border text-[11px] font-semibold shrink-0 ${ROLE_BADGE_CLASS[u.role]}`}>
                          {ROLE_LABELS[u.role]}
                        </span>
                      </div>
                    ))}
                    {!loading && (overview?.recentUsers ?? []).length === 0 && (
                      <div className="text-xs text-slate-500 py-4 text-center">Дерек жоқ.</div>
                    )}
                  </div>
                </div>

                <div className="bg-white border border-slate-200/90 rounded-2xl p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-sm font-bold text-slate-900">Тексеруді күтетін жобалар</h2>
                    <button
                      type="button"
                      onClick={() => setTab('projects')}
                      className="text-xs font-semibold text-blue-700 hover:underline"
                    >
                      Барлығы
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {(overview?.recentPendingProjects ?? []).map((p) => (
                      <div key={p.id} className="py-2.5 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-900 truncate">{p.title}</div>
                          <div className="text-xs text-slate-500 truncate">{p.authorName} · {p.authorGrade}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setReviewingProject(p);
                            setProjStatus('approved');
                            setProjScore(p.gradeScore ?? 95);
                            setProjFeedback(p.teacherFeedback ?? '');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-xs font-semibold shrink-0"
                        >
                          Тексеру
                        </button>
                      </div>
                    ))}
                    {!loading && (overview?.recentPendingProjects ?? []).length === 0 && (
                      <div className="text-xs text-slate-500 py-4 text-center">Күтіп тұрған жоба жоқ.</div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB: USERS */}
          {tab === 'users' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Пайдаланушылар</h1>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1">
                    Оқушы, мұғалім және админ аккаунттарын құру, өңдеу, құпиясөзін қалпына келтіру.
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setShowBulkImport(true)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-xs sm:text-sm font-semibold"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Тізіммен қосу</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCreateUser(true)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Аккаунт қосу</span>
                  </button>
                </div>
              </div>

              <div className="bg-white border border-slate-200/90 rounded-2xl p-4 flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Аты-жөні, логин, email немесе мектеп бойынша іздеу..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs sm:text-sm focus:bg-white focus:outline-none focus:border-slate-900"
                  />
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {(['all', 'student', 'teacher', 'admin'] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRoleFilter(r)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                        roleFilter === r
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {r === 'all' ? 'Барлығы' : ROLE_LABELS[r]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-slate-200/90 rounded-2xl overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <tr>
                      <th className="px-4 py-3">Аты-жөні</th>
                      <th className="px-4 py-3">Логин / Email</th>
                      <th className="px-4 py-3">Рөлі</th>
                      <th className="px-4 py-3">Сыныбы / Мектебі</th>
                      <th className="px-4 py-3 text-right">Әрекет</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredUsers.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 font-semibold text-slate-900 whitespace-nowrap">
                          {u.name}
                          {u.id === user.id && (
                            <span className="ml-2 text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                              СІЗ
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-600">
                          <div>@{u.username}</div>
                          <div className="text-slate-400">{u.email}</div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className={`px-2 py-0.5 rounded-lg border text-[11px] font-semibold ${ROLE_BADGE_CLASS[u.role]}`}>
                            {ROLE_LABELS[u.role]}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          <div>{u.grade}</div>
                          <div className="text-slate-400 truncate max-w-[200px]">{u.school}</div>
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditUser(u)}
                              title="Өңдеу"
                              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setResetUser(u);
                                setResetPasswordInput('');
                              }}
                              title="Құпиясөзді ауыстыру"
                              className="p-2 rounded-lg text-slate-500 hover:text-blue-700 hover:bg-blue-50"
                            >
                              <KeyRound className="w-4 h-4" />
                            </button>
                            {u.id !== user.id && (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmDelete({
                                    label: `«${u.name}» аккаунтын өшіруді растайсыз ба?`,
                                    onConfirm: async () => {
                                      await api.deleteAdminUser(u.id);
                                      showNotice('Пайдаланушы өшірілді.');
                                      await loadAll();
                                    },
                                  })
                                }
                                title="Өшіру"
                                className="p-2 rounded-lg text-slate-500 hover:text-red-700 hover:bg-red-50"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredUsers.length === 0 && (
                  <div className="p-8 text-center text-xs text-slate-500">Пайдаланушылар табылмады.</div>
                )}
              </div>
            </div>
          )}

          {/* TAB: COURSES */}
          {tab === 'courses' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Курстар</h1>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1">Платформадағы барлық онлайн курстарды басқару.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCreateCourse(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold"
                >
                  <Plus className="w-4 h-4" />
                  <span>Курс қосу</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {courses.map((c) => (
                  <div key={c.id} className="bg-white border border-slate-200/90 rounded-2xl p-5 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-base font-bold text-slate-900">{c.title}</h3>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDelete({
                              label: `«${c.title}» курсын өшіруді растайсыз ба?`,
                              onConfirm: async () => {
                                await api.deleteCourse(c.id);
                                showNotice('Курс өшірілді.');
                                await loadAll();
                              },
                            })
                          }
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-700 hover:bg-red-50 shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-xs text-slate-600 mt-1.5 line-clamp-2">{c.description}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-slate-600">
                      <span className="px-2 py-1 rounded-lg bg-slate-100">{c.gradeLevel}</span>
                      <span className="px-2 py-1 rounded-lg bg-slate-100">{c.platformName}</span>
                      <span className="px-2 py-1 rounded-lg bg-slate-100">{c.difficulty}</span>
                      <span className="px-2 py-1 rounded-lg bg-slate-100 font-mono">{c.totalLessons} сабақ</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: ASSIGNMENTS */}
          {tab === 'assignments' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Тапсырмалар</h1>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1">EV3 және басқа практикалық тапсырмалар тізімі.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCreateAssignment(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold"
                >
                  <Plus className="w-4 h-4" />
                  <span>Тапсырма қосу</span>
                </button>
              </div>

              <div className="bg-white border border-slate-200/90 rounded-2xl overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <tr>
                      <th className="px-4 py-3">Атауы</th>
                      <th className="px-4 py-3">Платформа / Порт</th>
                      <th className="px-4 py-3">Мерзімі</th>
                      <th className="px-4 py-3">Балл</th>
                      <th className="px-4 py-3 text-right">Әрекет</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {assignments.map((a) => (
                      <tr key={a.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-900">{a.title}</div>
                          <div className="text-xs text-slate-500">{a.createdByName}</div>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          <div>{a.platformName}</div>
                          {a.ev3Ports && <div className="font-mono text-slate-400">{a.ev3Ports}</div>}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-600 whitespace-nowrap">{a.dueDate}</td>
                        <td className="px-4 py-3 font-mono font-semibold text-slate-900 whitespace-nowrap">{a.maxPoints}</td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDelete({
                                label: `«${a.title}» тапсырмасын өшіруді растайсыз ба?`,
                                onConfirm: async () => {
                                  await api.deleteAssignment(a.id);
                                  showNotice('Тапсырма өшірілді.');
                                  await loadAll();
                                },
                              })
                            }
                            className="p-2 rounded-lg text-slate-500 hover:text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: PROJECTS */}
          {tab === 'projects' && (
            <div className="space-y-4">
              <div>
                <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Жобалар</h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">Оқушы жобаларын бекіту, кері байланыс беру және өшіру.</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {projects.map((p) => {
                  const st = p.status ?? 'approved';
                  return (
                    <div key={p.id} className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-sm sm:text-base font-bold text-slate-900">{p.title}</h3>
                          <div className="text-xs text-slate-500 mt-0.5">{p.authorName} · {p.authorGrade}</div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold border shrink-0 ${
                            st === 'approved'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : st === 'rejected'
                                ? 'bg-red-50 text-red-700 border-red-200'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}
                        >
                          {st === 'approved' ? 'Бекітілді' : st === 'rejected' ? 'Қайтарылды' : 'Күтуде'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 line-clamp-2">{p.summary}</p>
                      <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => {
                            setReviewingProject(p);
                            setProjStatus(st);
                            setProjScore(p.gradeScore ?? 95);
                            setProjFeedback(p.teacherFeedback ?? '');
                          }}
                          className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                        >
                          Тексеру / Бағалау
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDelete({
                              label: `«${p.title}» жобасын өшіруді растайсыз ба?`,
                              onConfirm: async () => {
                                await api.deleteProject(p.id);
                                showNotice('Жоба өшірілді.');
                                await loadAll();
                              },
                            })
                          }
                          className="p-2 rounded-lg text-slate-400 hover:text-red-700 hover:bg-red-50"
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

          {/* TAB: SUBMISSIONS */}
          {tab === 'submissions' && (
            <div className="space-y-4">
              <div>
                <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Тапсырылған жұмыстар</h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">Барлық сыныптар бойынша жіберілген тапсырма жауаптары.</p>
              </div>
              <div className="bg-white border border-slate-200/90 rounded-2xl overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <tr>
                      <th className="px-4 py-3">Оқушы</th>
                      <th className="px-4 py-3">Тапсырма</th>
                      <th className="px-4 py-3">Тест / Баға</th>
                      <th className="px-4 py-3">Мәртебе</th>
                      <th className="px-4 py-3 text-right">Әрекет</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {submissions.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-900">{s.studentName}</div>
                          <div className="text-xs text-slate-500">{s.studentGrade}</div>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-700">{s.assignmentTitle}</td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-700">
                          {s.quizTotal ? `Тест: ${s.quizScore ?? 0}/${s.quizTotal} · ` : ''}
                          {s.score !== undefined ? `${s.score}/${s.maxPoints ?? 100}` : '—'}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold border ${
                              s.status === 'graded'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : s.status === 'returned'
                                  ? 'bg-red-50 text-red-700 border-red-200'
                                  : 'bg-amber-50 text-amber-700 border-amber-200'
                            }`}
                          >
                            {s.status === 'graded' ? 'Бағаланды' : s.status === 'returned' ? 'Қайтарылды' : 'Күтуде'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              setGradingSubmission(s);
                              setSubStatus(s.status === 'returned' ? 'returned' : 'graded');
                              setSubScore(s.score ?? s.maxPoints ?? 100);
                              setSubFeedback(s.teacherFeedback ?? '');
                            }}
                            className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-xs font-semibold mr-1"
                          >
                            Бағалау
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDelete({
                                label: `Бұл жұмысты өшіруді растайсыз ба?`,
                                onConfirm: async () => {
                                  await api.deleteAdminSubmission(s.id);
                                  showNotice('Жұмыс өшірілді.');
                                  await loadAll();
                                },
                              })
                            }
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-700 hover:bg-red-50 align-middle"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {submissions.length === 0 && (
                  <div className="p-8 text-center text-xs text-slate-500">Жіберілген жұмыс жоқ.</div>
                )}
              </div>
            </div>
          )}

          {/* TAB: ANNOUNCEMENTS */}
          {tab === 'announcements' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Хабарландырулар</h1>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1">Оқушыларға арналған жалпы немесе сыныптық хабарламалар.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCreateAnnouncement(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold"
                >
                  <Plus className="w-4 h-4" />
                  <span>Жариялау</span>
                </button>
              </div>
              <div className="space-y-3">
                {announcements.map((a) => (
                  <div key={a.id} className="bg-white border border-slate-200/90 rounded-2xl p-5 flex items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm sm:text-base font-bold text-slate-900">{a.title}</h3>
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-[11px] font-semibold text-slate-600">
                          {GRADE_OPTIONS.find((g) => g.value === a.gradeCategory)?.label ?? 'Барлық сынып'}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-600 mt-1.5">{a.body}</p>
                      <div className="text-[11px] text-slate-400 mt-2">{a.authorName} · {a.createdAt.slice(0, 10)}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDelete({
                          label: `«${a.title}» хабарландыруын өшіруді растайсыз ба?`,
                          onConfirm: async () => {
                            await api.deleteAnnouncement(a.id);
                            showNotice('Хабарландыру өшірілді.');
                            await loadAll();
                          },
                        })
                      }
                      className="p-2 rounded-lg text-slate-400 hover:text-red-700 hover:bg-red-50 shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                {announcements.length === 0 && (
                  <div className="bg-white border border-slate-200/90 rounded-2xl p-8 text-center text-xs text-slate-500">
                    Хабарландыру жоқ.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB: SECURITY */}
          {tab === 'security' && (
            <div className="space-y-4 max-w-xl">
              <div>
                <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Админ логин және құпиясөзі</h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  Өз админ логиніңіз бен құпиясөзіңізді қауіпсіз түрде жаңартыңыз.
                </p>
              </div>
              <form
                onSubmit={handleSaveSelfCredentials}
                className="bg-white border border-slate-200/90 rounded-2xl p-6 space-y-4"
              >
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Қазіргі құпиясөз
                  </label>
                  <input
                    type="password"
                    required
                    value={selfCurrentPassword}
                    onChange={(e) => setSelfCurrentPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm focus:bg-white focus:outline-none focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Жаңа логин
                  </label>
                  <input
                    type="text"
                    value={selfUsername}
                    onChange={(e) => setSelfUsername(e.target.value)}
                    placeholder="admin"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-mono focus:bg-white focus:outline-none focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Жаңа құпиясөз (өзгерту қажет болса)
                  </label>
                  <input
                    type="password"
                    minLength={6}
                    value={selfNewPassword}
                    onChange={(e) => setSelfNewPassword(e.target.value)}
                    placeholder="Кемінде 6 таңба"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm focus:bg-white focus:outline-none focus:border-slate-900"
                  />
                </div>
                <button
                  type="submit"
                  disabled={selfBusy}
                  className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold disabled:opacity-50"
                >
                  {selfBusy ? 'Сақталуда...' : 'Өзгерістерді сақтау'}
                </button>
              </form>
            </div>
          )}

          {/* TAB: GOOGLE DRIVE */}
          {tab === 'drive' && (
            <GoogleDrivePanel
              theme="light"
              heading="Google Drive"
              description="Платформа материалдарын, оқушы тізімдерін және есептерді Google Drive-та сақтап басқарыңыз."
            />
          )}
        </main>
      </div>

      {/* Modal: One-time issued credentials */}
      {issuedCred && (
        <Modal title="Аккаунт логині мен құпиясөзі" onClose={() => setIssuedCred(null)}>
          <div className="space-y-3 text-sm">
            <p className="text-xs text-slate-500">
              Құпиясөз қауіпсіздік үшін тек осы жолы көрсетіледі. Қажет болса, өзгертіп, көшіріп немесе файл ретінде жүктеп алыңыз.
            </p>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 font-mono text-xs">
              <div><span className="text-slate-500">Аты-жөні:</span> <span className="font-sans font-semibold text-slate-900">{issuedCred.name}</span></div>
              <div><span className="text-slate-500">Рөлі:</span> <span className="font-sans font-semibold text-slate-900">{ROLE_LABELS[issuedCred.role]}</span></div>
              <div><span className="text-slate-500">Логин:</span> <span className="font-bold text-slate-900 select-all">{issuedCred.username}</span></div>
              <div><span className="text-slate-500">Email:</span> <span className="text-slate-900 select-all">{issuedCred.email}</span></div>
              <div><span className="text-slate-500">Құпиясөз:</span> <span className="font-bold text-blue-700 select-all">{issuedCred.password}</span></div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => openQuickEditCred(issuedCred, 'single')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Өзгерту</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void handleCopy(
                      `Логин: ${issuedCred.username}\nEmail: ${issuedCred.email}\nҚұпиясөз: ${issuedCred.password}`,
                      'cred',
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {copiedKey === 'cred' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === 'cred' ? 'Көшірілді' : 'Көшіру'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadCredentialsTxt([toExportableAdminCred(issuedCred)], 'robobilim_account')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>TXT</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadCredentialsCsv([toExportableAdminCred(issuedCred)], 'robobilim_account')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>CSV</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => setIssuedCred(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold"
              >
                Жабу
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal: Quick Edit Newly Issued Login & Password */}
      {quickEditCred && (
        <Modal title={`Логин/құпиясөзді өзгерту: ${quickEditCred.cred.name}`} onClose={() => setQuickEditCred(null)}>
          <form onSubmit={handleSaveQuickEditCred} className="space-y-3">
            <p className="text-xs text-slate-500">
              Логин немесе құпиясөзді өзгертіп сақтаңыз. Құпиясөзді бос қалдырсаңыз, жаңа қауіпсіз құпиясөз автоматты жасалады.
            </p>
            <InputField
              label="Логин"
              required
              mono
              value={quickEditUsername}
              onChange={setQuickEditUsername}
              placeholder="Мысалы: askar.7v"
            />
            <InputField
              label="Құпиясөз"
              type="password"
              value={quickEditPassword}
              onChange={setQuickEditPassword}
              placeholder="Кемінде 6 таңба (бос қалса автоматты)"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setQuickEditCred(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
              >
                Бас тарту
              </button>
              <button
                type="submit"
                disabled={quickEditBusy}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-50"
              >
                {quickEditBusy ? 'Сақталуда...' : 'Сақтау'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Create User */}
      {showCreateUser && (
        <Modal title="Жаңа аккаунт қосу" onClose={() => setShowCreateUser(false)}>
          <form onSubmit={handleCreateUser} className="space-y-3">
            <InputField label="Аты-жөні" required value={newUserName} onChange={setNewUserName} placeholder="Мысалы: Асқар Болатұлы" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Рөлі</label>
                <select
                  value={newUserRole}
                  onChange={(e) => setNewUserRole(e.target.value as UserRole)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm"
                >
                  <option value="student">Оқушы</option>
                  <option value="teacher">Мұғалім</option>
                  <option value="admin">Админ</option>
                </select>
              </div>
              {newUserRole === 'student' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Сыныбы</label>
                  <select
                    value={newUserGrade}
                    onChange={(e) => setNewUserGrade(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm"
                  >
                    {STUDENT_GRADES.map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <InputField label="Логин (бос қалса автоматты)" value={newUserUsername} onChange={setNewUserUsername} placeholder="askar.7a" mono />
              <InputField label="Email (міндетті емес)" type="email" value={newUserEmail} onChange={setNewUserEmail} placeholder="user@school.kz" />
            </div>
            <InputField label="Мектебі" value={newUserSchool} onChange={setNewUserSchool} placeholder="№24 мектеп-лицей" />
            <InputField label="Құпиясөз (бос қалса автоматты)" type="password" value={newUserPassword} onChange={setNewUserPassword} placeholder="Кемінде 6 таңба" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowCreateUser(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Бас тарту</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold">Құру</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Bulk Import Students or Teachers */}
      {showBulkImport && (() => {
        const parsedLines = parseBulkUserList(bulkText, bulkRole);
        const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
          const file = e.target.files?.[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === 'string') {
              setBulkText(reader.result);
            }
          };
          reader.readAsText(file, 'utf-8');
          e.target.value = '';
        };
        const handleSubmitBulk = async (e: React.FormEvent) => {
          e.preventDefault();
          if (parsedLines.length === 0) {
            setError('Тізімнен бірде-бір жарамды есім табылмады.');
            return;
          }
          setBulkSubmitting(true);
          setError(null);
          try {
            const res = await api.bulkCreateAdminUsers({
              role: bulkRole,
              defaultGrade: bulkRole === 'student' ? bulkDefaultGrade : undefined,
              defaultSchool: bulkDefaultSchool.trim() || undefined,
              entries: parsedLines,
            });
            setShowBulkImport(false);
            setBulkText('');
            setBulkResult(res);
            showNotice(`${res.createdCount} аккаунт сәтті енгізілді.`);
            await loadAll();
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Тізіммен қосу сәтсіз болды.');
          } finally {
            setBulkSubmitting(false);
          }
        };

        return (
          <Modal title="Тізім арқылы аккаунттар қосу" onClose={() => setShowBulkImport(false)}>
            <form onSubmit={handleSubmitBulk} className="space-y-4">
              <div className="inline-flex items-center p-1 bg-slate-100 border border-slate-200 rounded-xl w-full">
                <button
                  type="button"
                  onClick={() => setBulkRole('student')}
                  className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    bulkRole === 'student' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Оқушылар тізімі
                </button>
                <button
                  type="button"
                  onClick={() => setBulkRole('teacher')}
                  className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    bulkRole === 'teacher' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Мұғалімдер тізімі
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {bulkRole === 'student' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Әдепкі сыныбы</label>
                    <select
                      value={bulkDefaultGrade}
                      onChange={(e) => setBulkDefaultGrade(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm"
                    >
                      {STUDENT_GRADES.map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                  </div>
                )}
                <div className={bulkRole === 'teacher' ? 'sm:col-span-2' : ''}>
                  <InputField
                    label="Әдепкі мектебі"
                    value={bulkDefaultSchool}
                    onChange={setBulkDefaultSchool}
                    placeholder="№24 мектеп-лицей"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-700">
                    Тізім (әр жолға бір адам)
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>CSV / TXT жүктеу</span>
                    <input
                      type="file"
                      accept=".csv,.txt,text/csv,text/plain"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>
                <textarea
                  rows={6}
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder={
                    bulkRole === 'student'
                      ? 'Мысалы:\nӘмина Серікқызы; 7 сынып\nАрман Болатұлы; 8 сынып; arman@school.kz\nАйсұлу Маратқызы'
                      : 'Мысалы:\nНұрболат Сағындық; nurbolat@school.kz; №24 мектеп\nГүлнар Әлібекқызы; gulnar@school.kz\nБауыржан Ерланұлы'
                  }
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-mono text-slate-900 focus:bg-white focus:outline-none focus:border-slate-900"
                />
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>Бөлгіштер: <code className="font-mono">;</code>, <code className="font-mono">,</code> немесе Tab</span>
                  <span className="font-semibold text-slate-800">
                    Табылды: {parsedLines.length} адам
                  </span>
                </div>
              </div>

              {parsedLines.length > 0 && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 max-h-36 overflow-y-auto">
                  <div className="text-[11px] font-semibold text-slate-500 mb-1.5">Алдын ала қарау (ең көбі 6 жол):</div>
                  <div className="space-y-1 text-xs">
                    {parsedLines.slice(0, 6).map((item, idx) => (
                      <div key={`${item.name}-${idx}`} className="flex items-center justify-between gap-2 text-slate-700">
                        <span className="font-medium truncate">{idx + 1}. {item.name}</span>
                        <span className="text-[11px] text-slate-500 font-mono truncate">
                          {item.grade || (bulkRole === 'student' ? bulkDefaultGrade : 'Мұғалім')}
                          {item.email ? ` · ${item.email}` : ''}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowBulkImport(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                >
                  Бас тарту
                </button>
                <button
                  type="submit"
                  disabled={bulkSubmitting || parsedLines.length === 0}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-50"
                >
                  {bulkSubmitting ? 'Енгізілуде...' : `Тізімді енгізу (${parsedLines.length})`}
                </button>
              </div>
            </form>
          </Modal>
        );
      })()}

      {/* Modal: Bulk Import Credentials Result */}
      {bulkResult && (
        <Modal
          title={`Енгізілді: ${bulkResult.createdCount} аккаунт`}
          onClose={() => setBulkResult(null)}
        >
          <div className="space-y-3">
            <p className="text-xs text-slate-500">
              Құпиясөздер қауіпсіздік үшін тек осы жолы көрсетіледі. Кез келген жолды өзгертіп, содан соң TXT немесе CSV файл ретінде жүктеп алыңыз.
            </p>
            <div className="border border-slate-200 rounded-xl overflow-x-auto max-h-72 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold sticky top-0">
                  <tr>
                    <th className="px-3 py-2">Аты-жөні</th>
                    <th className="px-3 py-2">Рөлі</th>
                    <th className="px-3 py-2">Логин</th>
                    <th className="px-3 py-2">Құпиясөз</th>
                    <th className="px-3 py-2 text-right">Өзгерту</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bulkResult.credentials.map((c) => (
                    <tr key={c.id}>
                      <td className="px-3 py-2 font-medium text-slate-900">{c.name}</td>
                      <td className="px-3 py-2 text-slate-600">{ROLE_LABELS[c.role]}</td>
                      <td className="px-3 py-2 font-mono text-slate-800 select-all">{c.username}</td>
                      <td className="px-3 py-2 font-mono font-bold text-blue-700 select-all">{c.password}</td>
                      <td className="px-3 py-2 text-right">
                        <button
                          type="button"
                          onClick={() => openQuickEditCred(c, 'bulk')}
                          title="Логин/құпиясөзді өзгерту"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {bulkResult.skipped.length > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800 space-y-1">
                <div className="font-semibold">Өткізіліп кеткен жолдар ({bulkResult.skipped.length}):</div>
                {bulkResult.skipped.slice(0, 5).map((s, idx) => (
                  <div key={idx}>• {s.line}: {s.reason}</div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() =>
                  void handleCopy(
                    bulkResult.credentials
                      .map((c) => `${c.name} (${ROLE_LABELS[c.role]}) — Логин: ${c.username}, Email: ${c.email}, Құпиясөз: ${c.password}`)
                      .join('\n'),
                    'bulk',
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                {copiedKey === 'bulk' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'bulk' ? 'Көшірілді' : 'Барлығын көшіру'}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadCredentialsTxt(
                    bulkResult.credentials.map(toExportableAdminCred),
                    'robobilim_accounts',
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>TXT жүктеу</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadCredentialsCsv(
                    bulkResult.credentials.map(toExportableAdminCred),
                    'robobilim_accounts',
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV жүктеу</span>
              </button>
              <button
                type="button"
                onClick={() => setBulkResult(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold"
              >
                Жабу
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal: Edit User */}
      {editingUser && (
        <Modal title="Пайдаланушыны өңдеу" onClose={() => setEditingUser(null)}>
          <form onSubmit={handleSaveEditUser} className="space-y-3">
            <InputField label="Аты-жөні" required value={editName} onChange={setEditName} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Рөлі</label>
                <select
                  value={editRole}
                  disabled={editingUser.id === user.id}
                  onChange={(e) => setEditRole(e.target.value as UserRole)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm disabled:opacity-60"
                >
                  <option value="student">Оқушы</option>
                  <option value="teacher">Мұғалім</option>
                  <option value="admin">Админ</option>
                </select>
              </div>
              {editRole === 'student' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Сыныбы</label>
                  <select
                    value={editGrade}
                    onChange={(e) => setEditGrade(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm"
                  >
                    {STUDENT_GRADES.map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <InputField label="Логин" value={editUsername} onChange={setEditUsername} mono />
              <InputField label="Email" type="email" value={editEmail} onChange={setEditEmail} />
            </div>
            <InputField label="Мектебі" value={editSchool} onChange={setEditSchool} />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingUser(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Бас тарту</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold">Сақтау</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Reset User Password */}
      {resetUser && (
        <Modal title={`Құпиясөзді жаңарту: ${resetUser.name}`} onClose={() => setResetUser(null)}>
          <form onSubmit={handleResetPassword} className="space-y-3">
            <p className="text-xs text-slate-500">
              Бос қалдырсаңыз, қауіпсіз жаңа құпиясөз автоматты түрде жасалады.
            </p>
            <InputField label="Жаңа құпиясөз" type="password" value={resetPasswordInput} onChange={setResetPasswordInput} placeholder="Кемінде 6 таңба" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setResetUser(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Бас тарту</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold">Жаңарту</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Create Course */}
      {showCreateCourse && (
        <Modal title="Жаңа курс қосу" onClose={() => setShowCreateCourse(false)}>
          <form onSubmit={handleCreateCourse} className="space-y-3">
            <InputField label="Курс атауы" required value={courseTitle} onChange={setCourseTitle} placeholder="EV3 датчиктік роботтар" />
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Сипаттама</label>
              <textarea required value={courseDesc} onChange={(e) => setCourseDesc(e.target.value)} rows={2} className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Сынып</label>
                <select value={courseGradeLevel} onChange={(e) => setCourseGradeLevel(e.target.value as Course['gradeLevel'])} className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm">
                  <option value="5-6 сынып">5-6 сынып</option>
                  <option value="7-8 сынып">7-8 сынып</option>
                  <option value="9-11 сынып">9-11 сынып</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Платформа</label>
                <select
                  value={coursePlatform}
                  onChange={(e) => {
                    const p = e.target.value as PlatformType;
                    setCoursePlatform(p);
                    setCoursePlatformName(p === 'lego' ? 'LEGO Mindstorms EV3' : p === 'arduino' ? 'Arduino Uno' : p === 'python' ? 'Python' : p.toUpperCase());
                  }}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm"
                >
                  <option value="lego">LEGO EV3</option>
                  <option value="arduino">Arduino</option>
                  <option value="python">Python</option>
                  <option value="iot">IoT</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Деңгей</label>
                <select value={courseDifficulty} onChange={(e) => setCourseDifficulty(e.target.value as Course['difficulty'])} className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm">
                  <option value="Бастапқы">Бастапқы</option>
                  <option value="Орташа">Орташа</option>
                  <option value="Күрделі">Күрделі</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <InputField label="Сағат саны" type="number" value={String(courseHours)} onChange={(v) => setCourseHours(Number(v) || 12)} />
              <InputField label="Алғашқы сабақ атауы" value={courseLessonTitle} onChange={setCourseLessonTitle} />
            </div>
            <InputField label="Сабақ теориясы" value={courseLessonTheory} onChange={setCourseLessonTheory} placeholder="Қысқаша мазмұны..." />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowCreateCourse(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Бас тарту</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold">Қосу</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Create Assignment */}
      {showCreateAssignment && (
        <Modal title="Жаңа тапсырма қосу" onClose={() => setShowCreateAssignment(false)}>
          <form onSubmit={handleCreateAssignment} className="space-y-3">
            <InputField label="Тапсырма атауы" required value={asgTitle} onChange={setAsgTitle} />
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Сипаттама</label>
              <textarea required value={asgDesc} onChange={(e) => setAsgDesc(e.target.value)} rows={2} className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Сынып</label>
                <select value={asgGradeCat} onChange={(e) => setAsgGradeCat(e.target.value as GradeCategory)} className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm">
                  {GRADE_OPTIONS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
                </select>
              </div>
              <InputField label="Платформа" value={asgPlatform} onChange={setAsgPlatform} />
            </div>
            <InputField label="EV3 порттары (міндетті емес)" value={asgPorts} onChange={setAsgPorts} placeholder="B, C — моторлар; 3 — түс датчигі" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <InputField label="Мерзімі" type="date" value={asgDueDate} onChange={setAsgDueDate} />
              <InputField label="Макс балл" type="number" value={String(asgPoints)} onChange={(v) => setAsgPoints(Number(v) || 100)} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowCreateAssignment(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Бас тарту</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold">Қосу</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Review Project */}
      {reviewingProject && (
        <Modal title={`Жобаны тексеру: ${reviewingProject.title}`} onClose={() => setReviewingProject(null)}>
          <form onSubmit={handleReviewProject} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Мәртебе</label>
                <select value={projStatus} onChange={(e) => setProjStatus(e.target.value as ProjectStatus)} className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm">
                  <option value="approved">Бекіту</option>
                  <option value="pending">Күтуде</option>
                  <option value="rejected">Қайтару</option>
                </select>
              </div>
              {projStatus === 'approved' && (
                <InputField label="Баға (0–100)" type="number" value={String(projScore)} onChange={(v) => setProjScore(Number(v) || 0)} />
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Пікір</label>
              <textarea value={projFeedback} onChange={(e) => setProjFeedback(e.target.value)} rows={3} className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setReviewingProject(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Бас тарту</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold">Сақтау</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Grade Submission */}
      {gradingSubmission && (
        <Modal title={`Жұмысты бағалау: ${gradingSubmission.studentName}`} onClose={() => setGradingSubmission(null)}>
          <form onSubmit={handleGradeSubmission} className="space-y-3">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700">
              <div className="font-semibold text-slate-900 mb-1">{gradingSubmission.assignmentTitle}</div>
              <div>{gradingSubmission.summary}</div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Мәртебе</label>
                <select value={subStatus} onChange={(e) => setSubStatus(e.target.value as 'graded' | 'returned')} className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm">
                  <option value="graded">Бағаланды</option>
                  <option value="returned">Қайта тапсыруға</option>
                </select>
              </div>
              {subStatus === 'graded' && (
                <InputField label="Балл" type="number" value={String(subScore)} onChange={(v) => setSubScore(Number(v) || 0)} />
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Кері байланыс</label>
              <textarea value={subFeedback} onChange={(e) => setSubFeedback(e.target.value)} rows={2} className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setGradingSubmission(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Бас тарту</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold">Сақтау</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Create Announcement */}
      {showCreateAnnouncement && (
        <Modal title="Хабарландыру жариялау" onClose={() => setShowCreateAnnouncement(false)}>
          <form onSubmit={handleCreateAnnouncement} className="space-y-3">
            <InputField label="Тақырыбы" required value={annTitle} onChange={setAnnTitle} />
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Мәтіні</label>
              <textarea required value={annBody} onChange={(e) => setAnnBody(e.target.value)} rows={3} className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Мақсатты сынып</label>
              <select value={annGradeCat} onChange={(e) => setAnnGradeCat(e.target.value as GradeCategory)} className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm">
                {GRADE_OPTIONS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowCreateAnnouncement(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Бас тарту</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold">Жариялау</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Confirm Delete */}
      {confirmDelete && (
        <Modal title="Растау" onClose={() => setConfirmDelete(null)}>
          <div className="space-y-4">
            <p className="text-sm text-slate-700">{confirmDelete.label}</p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setConfirmDelete(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Бас тарту</button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await confirmDelete.onConfirm();
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Өшіру сәтсіз болды.');
                  } finally {
                    setConfirmDelete(null);
                  }
                }}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
              >
                Өшіру
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

const Modal: React.FC<{ title: string; onClose: () => void; children: React.ReactNode }> = ({
  title,
  onClose,
  children,
}) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
    <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 shadow-xl">
      <div className="flex items-center justify-between gap-3 mb-4">
        <h3 className="text-base font-bold text-slate-900">{title}</h3>
        <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100">
          <X className="w-4 h-4" />
        </button>
      </div>
      {children}
    </div>
  </div>
);

const InputField: React.FC<{
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
  placeholder?: string;
  mono?: boolean;
}> = ({ label, value, onChange, type = 'text', required, placeholder, mono }) => {
  const [revealed, setRevealed] = useState(false);
  const isPassword = type === 'password';
  const effectiveType = isPassword && revealed ? 'text' : type;

  return (
    <div>
      <label className="block text-xs font-semibold text-slate-700 mb-1">{label}</label>
      <div className="relative">
        <input
          type={effectiveType}
          required={required}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-slate-900 ${
            mono || isPassword ? 'font-mono' : ''
          } ${isPassword ? 'pr-10' : ''}`}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setRevealed((prev) => !prev)}
            aria-label={revealed ? 'Құпиясөзді жасыру' : 'Құпиясөзді көрсету'}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
          >
            {revealed ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        )}
      </div>
    </div>
  );
};

function parseBulkUserList(
  rawText: string,
  role: 'student' | 'teacher',
): { name: string; grade?: string; email?: string; school?: string }[] {
  const lines = rawText.split(/\r?\n/);
  const result: { name: string; grade?: string; email?: string; school?: string }[] = [];

  for (const rawLine of lines) {
    const cleaned = rawLine.trim();
    if (!cleaned) continue;
    // Skip obvious CSV header row
    const lower = cleaned.toLowerCase();
    if (
      (lower.includes('аты-жөні') || lower.startsWith('name;') || lower.startsWith('name,')) &&
      result.length === 0
    ) {
      continue;
    }

    const parts = cleaned
      .split(/[;\t,]+/)
      .map((p) => p.trim())
      .filter((p) => p.length > 0);
    if (parts.length === 0) continue;

    // Strip leading numbering like "1." or "1)"
    const name = parts[0].replace(/^\d+[.)]\s*/, '').trim();
    if (name.length < 2) continue;

    let grade: string | undefined;
    let email: string | undefined;
    let school: string | undefined;

    for (const token of parts.slice(1)) {
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(token)) {
        email = token.toLowerCase();
      } else if (role === 'student' && !grade && /\d/.test(token) && token.length <= 20) {
        grade = token;
      } else if (!school) {
        school = token;
      }
    }

    result.push({ name, grade, email, school });
  }

  return result;
}
