import React, { useMemo, useState } from 'react';
import {
  X,
  UserPlus,
  Users,
  KeyRound,
  Copy,
  Check,
  Download,
  Pencil,
  AlertCircle,
  FileText,
  Eye,
  EyeOff,
} from 'lucide-react';
import type { IssuedStudentCredential, StudentRosterItem } from '../types';
import {
  downloadCredentialsCsv,
  downloadCredentialsTxt,
  type ExportableCredential,
} from '../utils/credentialExport';

interface AddStudentModalProps {
  isOpen: boolean;
  defaultSchool: string;
  onClose: () => void;
  onCreate: (payload: {
    name: string;
    grade: string;
    school?: string;
    username?: string;
    password?: string;
  }) => Promise<void>;
}

const GRADE_PRESETS = [
  '5 А', '5 Ә', '5 Б',
  '6 А', '6 Ә', '6 Б',
  '7 А', '7 Ә', '7 Б',
  '8 А', '8 Ә', '8 Б',
  '9 А', '9 Ә', '9 Б',
  '10 А', '10 Б',
  '11 А', '11 Б',
];

export const AddStudentModal: React.FC<AddStudentModalProps> = ({
  isOpen,
  defaultSchool,
  onClose,
  onCreate,
}) => {
  const [name, setName] = useState('');
  const [grade, setGrade] = useState('7 А');
  const [school, setSchool] = useState(defaultSchool);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await onCreate({
        name,
        grade,
        school,
        username: username.trim() || undefined,
        password: password.trim() || undefined,
      });
      setName('');
      setUsername('');
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Аккаунт ашу сәтсіз болды.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#0f172a] border border-slate-700 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900">
          <div className="flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-emerald-400" />
            <div>
              <h2 className="text-base font-bold text-white">Жаңа оқушы аккаунтын ашу</h2>
              <p className="text-xs text-slate-400">Аты-жөні мен сыныбы бойынша логин және құпиясөз жасалады</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 text-slate-400 hover:text-white rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-rose-950/60 border border-rose-800 text-xs text-rose-200">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Оқушының аты-жөні *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Мысалы: Ахметова Аружан Ерланқызы"
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Сыныбы *
              </label>
              <input
                type="text"
                required
                list="grade-presets"
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                placeholder="Мысалы: 7 А"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
              <datalist id="grade-presets">
                {GRADE_PRESETS.map((g) => (
                  <option key={g} value={g} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Мектебі
              </label>
              <input
                type="text"
                value={school}
                onChange={(e) => setSchool(e.target.value)}
                placeholder="Мысалы: №24 мектеп-лицей"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-800 space-y-3">
            <div className="text-[11px] text-slate-400">
              Қалауыңыз бойынша өзіңіз логин/құпиясөз жазыңыз. Бос қалдырсаңыз жүйе автоматты жасайды.
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Логин (міндетті емес)
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Автоматты жасалады"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Құпиясөз (міндетті емес)
                </label>
                <input
                  type="text"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Кемінде 6 таңба"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-800">
            <button type="button" onClick={onClose} className="px-4 py-2 text-xs text-slate-400 hover:text-white">
              Болдырмау
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg disabled:opacity-50"
            >
              {busy ? 'Ашылуда...' : 'Аккаунт ашу және логин беру'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface BulkImportStudentsModalProps {
  isOpen: boolean;
  defaultSchool: string;
  onClose: () => void;
  onImport: (payload: {
    defaultGrade: string;
    defaultSchool?: string;
    students: { name: string; grade?: string; school?: string }[];
  }) => Promise<void>;
}

export const BulkImportStudentsModal: React.FC<BulkImportStudentsModalProps> = ({
  isOpen,
  defaultSchool,
  onClose,
  onImport,
}) => {
  const [defaultGrade, setDefaultGrade] = useState('7 А');
  const [school, setSchool] = useState(defaultSchool);
  const [rawList, setRawList] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parsedEntries = useMemo(() => {
    return rawList
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .map((line) => {
        const parts = line.split(/[;,\t]/).map((p) => p.trim()).filter(Boolean);
        return {
          name: parts[0] ?? '',
          grade: parts[1] || defaultGrade,
          school: parts[2] || school,
        };
      })
      .filter((item) => item.name.length >= 2);
  }, [rawList, defaultGrade, school]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (parsedEntries.length === 0) {
      setError('Кемінде бір оқушының аты-жөнін енгізіңіз.');
      return;
    }
    setBusy(true);
    try {
      await onImport({
        defaultGrade,
        defaultSchool: school,
        students: parsedEntries,
      });
      setRawList('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Тізіммен қосу сәтсіз болды.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#0f172a] border border-slate-700 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-emerald-400" />
            <div>
              <h2 className="text-base font-bold text-white">Сынып тізімімен жаппай аккаунт ашу</h2>
              <p className="text-xs text-slate-400">Әр жолға: Аты-жөні, Сыныбы (немесе тек Аты-жөні)</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 text-slate-400 hover:text-white rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-rose-950/60 border border-rose-800 text-xs text-rose-200">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Әдепкі сынып</label>
              <input
                type="text"
                list="grade-presets-bulk"
                value={defaultGrade}
                onChange={(e) => setDefaultGrade(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
              />
              <datalist id="grade-presets-bulk">
                {GRADE_PRESETS.map((g) => (
                  <option key={g} value={g} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Әдепкі мектеп</label>
              <input
                type="text"
                value={school}
                onChange={(e) => setSchool(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-slate-300">Оқушылар тізімі (бір ретте 100-ге дейін)</label>
              <span className="text-[11px] text-emerald-400 font-mono tabular-nums">
                Табылды: {parsedEntries.length} оқушы
              </span>
            </div>
            <textarea
              rows={8}
              value={rawList}
              onChange={(e) => setRawList(e.target.value)}
              placeholder={`Ахметова Аружан, 7 А\nСерікұлы Данияр, 7 А\nНұрланқызы Мәдина, 8 Б`}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-xs font-mono text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-800">
            <button type="button" onClick={onClose} className="px-4 py-2 text-xs text-slate-400 hover:text-white">
              Болдырмау
            </button>
            <button
              type="submit"
              disabled={busy || parsedEntries.length === 0}
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg disabled:opacity-50"
            >
              {busy ? 'Ашылуда...' : `${parsedEntries.length} аккаунт ашу`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface EditStudentModalProps {
  student: StudentRosterItem | null;
  onClose: () => void;
  onSave: (id: string, payload: { name: string; grade: string; school: string; username: string }) => Promise<void>;
}

export const EditStudentModal: React.FC<EditStudentModalProps> = ({
  student,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState(student?.name ?? '');
  const [grade, setGrade] = useState(student?.grade ?? '');
  const [school, setSchool] = useState(student?.school ?? '');
  const [username, setUsername] = useState(student?.username ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    if (student) {
      setName(student.name);
      setGrade(student.grade);
      setSchool(student.school);
      setUsername(student.username);
      setError(null);
    }
  }, [student]);

  if (!student) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await onSave(student.id, { name, grade, school, username });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Өзгерту сәтсіз болды.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#0f172a] border border-slate-700 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900">
          <div className="flex items-center gap-2">
            <Pencil className="w-4 h-4 text-emerald-400" />
            <h2 className="text-base font-bold text-white">Оқушы деректерін өңдеу</h2>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 text-slate-400 hover:text-white rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-rose-950/60 border border-rose-800 text-xs text-rose-200">
              {error}
            </div>
          )}
          <div>
            <label className="block text-xs text-slate-300 mb-1">Аты-жөні</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-300 mb-1">Сыныбы</label>
              <input
                type="text"
                required
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Логин</label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-white"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs text-slate-300 mb-1">Мектебі</label>
            <input
              type="text"
              value={school}
              onChange={(e) => setSchool(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
            <button type="button" onClick={onClose} className="px-4 py-2 text-xs text-slate-400 hover:text-white">
              Болдырмау
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg disabled:opacity-50"
            >
              {busy ? 'Сақталуда...' : 'Сақтау'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface ResetStudentPasswordModalProps {
  student: StudentRosterItem | null;
  onClose: () => void;
  onReset: (student: StudentRosterItem, customPassword?: string) => Promise<void>;
}

export const ResetStudentPasswordModal: React.FC<ResetStudentPasswordModalProps> = ({
  student,
  onClose,
  onReset,
}) => {
  const [password, setPassword] = useState('');
  const [revealed, setRevealed] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    if (student) {
      setPassword('');
      setError(null);
    }
  }, [student]);

  if (!student) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = password.trim();
    if (trimmed.length > 0 && trimmed.length < 6) {
      setError('Құпиясөз кемінде 6 таңбадан тұруы керек.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onReset(student, trimmed.length > 0 ? trimmed : undefined);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Құпиясөзді жаңарту сәтсіз болды.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#0f172a] border border-slate-700 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-amber-400" />
            <h2 className="text-base font-bold text-white">Құпиясөзді өзгерту</h2>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 text-slate-400 hover:text-white rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-rose-950/60 border border-rose-800 text-xs text-rose-200">
              {error}
            </div>
          )}
          <div className="text-xs text-slate-300">
            <strong className="text-white">{student.name}</strong> ({student.grade}) · Логин:{' '}
            <span className="font-mono text-cyan-300">{student.username}</span>
          </div>
          <div>
            <label className="block text-xs text-slate-300 mb-1.5">
              Жаңа құпиясөз (бос қалса автоматты жасалады)
            </label>
            <div className="relative">
              <input
                type={revealed ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Кемінде 6 таңба"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3.5 py-2.5 pr-10 text-sm font-mono text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
              <button
                type="button"
                onClick={() => setRevealed((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white"
              >
                {revealed ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
            <button type="button" onClick={onClose} className="px-4 py-2 text-xs text-slate-400 hover:text-white">
              Болдырмау
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg disabled:opacity-50"
            >
              {busy ? 'Жаңартылуда...' : 'Құпиясөз беру'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface CredentialsModalProps {
  title: string;
  credentials: IssuedStudentCredential[];
  onClose: () => void;
  onUpdateCredential?: (
    cred: IssuedStudentCredential,
    next: { username: string; password: string },
  ) => Promise<void>;
}

export const CredentialsModal: React.FC<CredentialsModalProps> = ({
  title,
  credentials,
  onClose,
  onUpdateCredential,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftUsername, setDraftUsername] = useState('');
  const [draftPassword, setDraftPassword] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [editError, setEditError] = useState<string | null>(null);

  if (credentials.length === 0) return null;

  const toExportable = (c: IssuedStudentCredential): ExportableCredential => ({
    name: c.name,
    grade: c.grade,
    school: c.school,
    username: c.username,
    password: c.password,
  });

  const formatSingle = (c: IssuedStudentCredential) =>
    `${c.name} (${c.grade})\nЛогин: ${c.username}\nҚұпиясөз: ${c.password}`;

  const handleCopyOne = (c: IssuedStudentCredential) => {
    void navigator.clipboard.writeText(formatSingle(c));
    setCopiedId(c.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleCopyAll = () => {
    const text = credentials.map(formatSingle).join('\n\n');
    void navigator.clipboard.writeText(text);
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 2000);
  };

  const startEdit = (c: IssuedStudentCredential) => {
    setEditingId(c.id);
    setDraftUsername(c.username);
    setDraftPassword(c.password);
    setEditError(null);
  };

  const handleSaveEdit = async (c: IssuedStudentCredential) => {
    if (!onUpdateCredential) return;
    const nextUsername = draftUsername.trim();
    const nextPassword = draftPassword.trim();
    if (nextUsername.length < 3) {
      setEditError('Логин кемінде 3 таңбадан тұруы керек.');
      return;
    }
    if (nextPassword.length > 0 && nextPassword.length < 6) {
      setEditError('Құпиясөз кемінде 6 таңбадан тұруы керек.');
      return;
    }
    setSavingId(c.id);
    setEditError(null);
    try {
      await onUpdateCredential(c, { username: nextUsername, password: nextPassword });
      setEditingId(null);
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'Өзгерту сәтсіз болды.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#0f172a] border border-emerald-700/60 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-emerald-950/30">
          <div className="flex items-center gap-2.5">
            <KeyRound className="w-5 h-5 text-emerald-400" />
            <div>
              <h2 className="text-base font-bold text-white">{title}</h2>
              <p className="text-xs text-slate-300">
                Құпиясөздер тек осы жолы көрсетіледі — қажет болса өзгертіп, TXT немесе CSV жүктеп алыңыз.
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 text-slate-400 hover:text-white rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 p-6 overflow-y-auto space-y-3">
          {editError && (
            <div className="p-3 rounded-lg bg-rose-950/60 border border-rose-800 text-xs text-rose-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{editError}</span>
            </div>
          )}

          <div className="overflow-x-auto border border-slate-800 rounded-xl">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2.5 px-3">Аты-жөні</th>
                  <th className="py-2.5 px-3">Сыныбы</th>
                  <th className="py-2.5 px-3">Логин</th>
                  <th className="py-2.5 px-3">Құпиясөз</th>
                  <th className="py-2.5 px-3 text-right">Әрекет</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 bg-slate-900/50">
                {credentials.map((c) => {
                  const isEditing = editingId === c.id;
                  return (
                    <tr key={c.id}>
                      <td className="py-2.5 px-3 text-white font-medium">{c.name}</td>
                      <td className="py-2.5 px-3 text-slate-300">{c.grade}</td>
                      <td className="py-2.5 px-3 font-mono text-cyan-300">
                        {isEditing ? (
                          <input
                            type="text"
                            value={draftUsername}
                            onChange={(e) => setDraftUsername(e.target.value)}
                            className="w-full min-w-[110px] bg-slate-950 border border-cyan-600 rounded px-2 py-1 text-xs font-mono text-white"
                          />
                        ) : (
                          <span className="select-all">{c.username}</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-amber-300">
                        {isEditing ? (
                          <input
                            type="text"
                            value={draftPassword}
                            onChange={(e) => setDraftPassword(e.target.value)}
                            placeholder="Бос = автоматты"
                            className="w-full min-w-[110px] bg-slate-950 border border-amber-500 rounded px-2 py-1 text-xs font-mono text-white"
                          />
                        ) : (
                          <span className="select-all">{c.password}</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        {isEditing ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={savingId === c.id}
                              onClick={() => void handleSaveEdit(c)}
                              className="px-2 py-1 text-[11px] font-semibold bg-emerald-600 hover:bg-emerald-500 text-white rounded disabled:opacity-50"
                            >
                              {savingId === c.id ? '...' : 'Сақтау'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(null);
                                setEditError(null);
                              }}
                              className="p-1 text-slate-400 hover:text-white rounded"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            {onUpdateCredential && (
                              <button
                                type="button"
                                onClick={() => startEdit(c)}
                                title="Логин немесе құпиясөзді өзгерту"
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] bg-slate-800 hover:bg-slate-700 text-slate-200 rounded"
                              >
                                <Pencil className="w-3 h-3" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleCopyOne(c)}
                              title="Көшіру"
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] bg-slate-800 hover:bg-slate-700 text-slate-200 rounded"
                            >
                              {copiedId === c.id ? (
                                <Check className="w-3 h-3 text-emerald-400" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-slate-800 bg-slate-900/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyAll}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-lg"
            >
              {copiedAll ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedAll ? 'Көшірілді' : 'Барлығын көшіру'}</span>
            </button>
            <button
              type="button"
              onClick={() => downloadCredentialsTxt(credentials.map(toExportable), 'robobilim_oqushylar_login')}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-cyan-200 bg-cyan-950/70 border border-cyan-700/60 hover:bg-cyan-900/70 rounded-lg"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>TXT жүктеу</span>
            </button>
            <button
              type="button"
              onClick={() => downloadCredentialsCsv(credentials.map(toExportable), 'robobilim_oqushylar_login')}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-200 bg-emerald-950/70 border border-emerald-700/60 hover:bg-emerald-900/70 rounded-lg"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV жүктеу</span>
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg"
          >
            Түсіндім, жабу
          </button>
        </div>
      </div>
    </div>
  );
};
