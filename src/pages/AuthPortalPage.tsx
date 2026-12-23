import React, { useCallback, useEffect, useState } from 'react';
import {
  Bot,
  ArrowRight,
  AlertCircle,
  Eye,
  EyeOff,
  Lock,
} from 'lucide-react';
import type { AuthStatus, AuthUser, GradeCategory } from '../types';
import { api } from '../api/client';

interface AuthPortalPageProps {
  initialRole?: 'student' | 'teacher';
  onAuthenticated: (token: string, user: AuthUser, initialPassword?: string) => void;
}

export const AuthPortalPage: React.FC<AuthPortalPageProps> = ({
  initialRole = 'student',
  onAuthenticated,
}) => {
  const [role, setRole] = useState<'student' | 'teacher'>(initialRole);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [status, setStatus] = useState<AuthStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  // Form fields
  const [name, setName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [grade, setGrade] = useState('7 сынып');
  const [gradeCategory, setGradeCategory] = useState<GradeCategory>('grade_7_8');
  const [school, setSchool] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshStatus = useCallback(async () => {
    try {
      const res = await api.getAuthStatus();
      setStatus(res);
      return res;
    } catch {
      setError('Сервермен байланыс орнату мүмкін болмады.');
      return null;
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  useEffect(() => {
    void refreshStatus();
  }, [refreshStatus]);

  const handleGradeChange = (val: string) => {
    setGrade(val);
    const num = Number(val.match(/\d+/)?.[0] ?? 7);
    if (num <= 6) setGradeCategory('grade_5_6');
    else if (num <= 8) setGradeCategory('grade_7_8');
    else setGradeCategory('grade_9_11');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (mode === 'register') {
        if (!email.trim()) {
          setError('Электронды пошта мекенжайын енгізіңіз.');
          setSubmitting(false);
          return;
        }
        const res = await api.register({
          role,
          name,
          email: email.trim(),
          password,
          grade: role === 'student' ? grade : undefined,
          gradeCategory: role === 'student' ? gradeCategory : undefined,
          school:
            role === 'student'
              ? school.trim() || 'Жалпы білім беретін мектеп'
              : 'Жалпы білім беретін мектеп',
        });
        onAuthenticated(res.token, res.user, role === 'student' ? password : undefined);
      } else {
        const res = await api.login({
          expectedRole: role,
          identifier: identifier.trim(),
          password,
        });
        onAuthenticated(res.token, res.user);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Қате орын алды.');
    } finally {
      setSubmitting(false);
    }
  };

  const isEmerald = role === 'teacher';

  const inputFocusClass = isEmerald
    ? 'focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15'
    : 'focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15';

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col studio-grid-bg-light relative overflow-x-clip">
      {/* Subtle role-reactive ambient wash at top */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[420px] transition-colors duration-300"
        style={{
          background: isEmerald
            ? 'radial-gradient(ellipse 65% 55% at 50% -10%, rgba(5, 150, 105, 0.09), transparent 70%)'
            : 'radial-gradient(ellipse 65% 55% at 50% -10%, rgba(37, 99, 235, 0.09), transparent 70%)',
        }}
      />

      {/* Clean light top bar with Wordmark + THE SINGLE role switcher */}
      <header className="w-full bg-white/90 backdrop-blur-md border-b border-slate-200/90 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <a
            href="#top"
            className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            <span
              className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors duration-200 ${
                isEmerald
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80'
                  : 'bg-blue-50 text-blue-700 border border-blue-200/80'
              }`}
            >
              <Bot className="w-5 h-5" />
            </span>
            <span>RoboBilim</span>
          </a>

          {/* THE ONLY occurrence of role labels on the entire initial page */}
          <div
            role="tablist"
            aria-label="Аккаунт түрі"
            className="inline-flex items-center p-1 bg-slate-100 border border-slate-200/90 rounded-xl shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={role === 'student'}
              onClick={() => {
                setRole('student');
                setError(null);
              }}
              className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-150 whitespace-nowrap shrink-0 ${
                role === 'student'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Оқушы
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={role === 'teacher'}
              onClick={() => {
                setRole('teacher');
                setError(null);
              }}
              className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-150 whitespace-nowrap shrink-0 ${
                role === 'teacher'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Мұғалім
            </button>
          </div>
        </div>
      </header>

      {/* Centered Stage */}
      <main
        id="top"
        className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 flex flex-col items-center gap-12"
      >
        {/* Concise Centered Headline */}
        <div className="text-center max-w-2xl space-y-3">
          <p
            className={`text-xs font-semibold tracking-wide transition-colors duration-200 ${
              isEmerald ? 'text-emerald-700' : 'text-blue-700'
            }`}
          >
            5–11 сынып · LEGO Mindstorms EV3 · Arduino · Python
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight leading-[1.15] text-balance">
            Робототехниканы тәжірибе арқылы үйрен
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl mx-auto">
            Онлайн курстар, практикалық тапсырмалар, жобалық жұмыстар және виртуалды зертхана — бір ортада.
          </p>
        </div>

        {/* Centered Pure-White Login / Registration Card */}
        <section
          aria-label="Кіру және тіркелу формасы"
          className="w-full max-w-[440px] bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 shadow-[0_12px_40px_-12px_rgba(15,23,42,0.08)]"
        >
          <div className="mb-5">
            <div className="flex items-center gap-2.5">
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
                {mode === 'register' ? 'Тіркелу' : 'Жүйеге кіру'}
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-1.5 leading-relaxed">
              {mode === 'register'
                ? 'Жаңа аккаунт ашу үшін аты-жөніңіз бен электронды поштаңызды енгізіңіз.'
                : 'Жеке логин немесе электронды пошта арқылы кіріңіз.'}
            </p>
          </div>

          {/* Unified Login / Register Tabs for student & teacher */}
          <div className="flex items-center gap-6 border-b border-slate-200 mb-6 text-xs sm:text-sm font-semibold">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`pb-2.5 border-b-2 transition-colors whitespace-nowrap ${
                mode === 'login'
                  ? isEmerald
                    ? 'text-emerald-700 border-emerald-600'
                    : 'text-blue-700 border-blue-600'
                  : 'text-slate-500 border-transparent hover:text-slate-800'
              }`}
            >
              Кіру
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`pb-2.5 border-b-2 transition-colors whitespace-nowrap ${
                mode === 'register'
                  ? isEmerald
                    ? 'text-emerald-700 border-emerald-600'
                    : 'text-blue-700 border-blue-600'
                  : 'text-slate-500 border-transparent hover:text-slate-800'
              }`}
            >
              Тіркелу
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700"
            >
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {loadingStatus && isEmerald ? (
            <div className="py-10 text-center text-xs text-slate-500">
              Жүктелуде...
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' ? (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Аты-жөні
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Мысалы: Әмина Серікқызы"
                      className={`w-full bg-slate-50 border border-slate-300/90 rounded-xl px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none transition-all ${inputFocusClass}`}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Email
                    </label>
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@school.kz"
                      className={`w-full bg-slate-50 border border-slate-300/90 rounded-xl px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none transition-all ${inputFocusClass}`}
                    />
                  </div>

                  {role === 'student' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          Сыныбы
                        </label>
                        <select
                          value={grade}
                          onChange={(e) => handleGradeChange(e.target.value)}
                          className={`w-full bg-slate-50 border border-slate-300/90 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:outline-none transition-all ${inputFocusClass}`}
                        >
                          {['5 сынып', '6 сынып', '7 сынып', '8 сынып', '9 сынып', '10 сынып', '11 сынып'].map(
                            (g) => (
                              <option key={g} value={g}>
                                {g}
                              </option>
                            ),
                          )}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          Мектебі
                        </label>
                        <input
                          type="text"
                          value={school}
                          onChange={(e) => setSchool(e.target.value)}
                          placeholder="№24 мектеп-лицей"
                          className={`w-full bg-slate-50 border border-slate-300/90 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none transition-all ${inputFocusClass}`}
                        />
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Логин немесе Email
                  </label>
                  <input
                    type="text"
                    required
                    autoComplete="username"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={isEmerald ? 'nurbolat.84 немесе name@school.kz' : 'ahmetova.aruzhan.7a'}
                    className={`w-full bg-slate-50 border border-slate-300/90 rounded-xl px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none transition-all ${inputFocusClass}`}
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Құпиясөз
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                    minLength={mode === 'register' ? 6 : 1}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'register' ? 'Кемінде 6 таңба' : '••••••••'}
                    className={`w-full bg-slate-50 border border-slate-300/90 rounded-xl pl-4 pr-11 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none transition-all ${inputFocusClass}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1"
                    aria-label={showPassword ? 'Жасыру' : 'Көрсету'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className={`w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold text-white transition-colors duration-150 disabled:opacity-50 mt-2 shadow-sm ${
                  isEmerald
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-blue-600 hover:bg-blue-700'
                }`}
              >
                <span>
                  {submitting
                    ? 'Тексерілуде...'
                    : mode === 'register'
                      ? 'Тіркелу және бастау'
                      : 'Кіру'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-2 text-[11px] text-slate-500">
            <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>Барлық деректер мен құпиясөздер серверде шифрланып сақталады.</span>
          </div>
        </section>

        {/* Clean Unboxed Quantitative Strip */}
        <section className="w-full max-w-4xl grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8 py-7 border-y border-slate-200/90 text-center">
          <div>
            <div className="text-3xl font-bold text-slate-900 font-mono tabular-nums">
              {status ? status.publicStats.courses : '—'}
            </div>
            <div className="text-xs text-slate-500 mt-1">Онлайн курс</div>
          </div>
          <div>
            <div className="text-3xl font-bold text-slate-900 font-mono tabular-nums">
              {status ? status.publicStats.assignments : '—'}
            </div>
            <div className="text-xs text-slate-500 mt-1">EV3 тапсырма</div>
          </div>
          <div>
            <div className="text-3xl font-bold text-slate-900 font-mono tabular-nums">
              {status ? status.publicStats.projects : '—'}
            </div>
            <div className="text-xs text-slate-500 mt-1">Бекітілген жоба</div>
          </div>
        </section>

        {/* Three Calm Editorial Capability Columns */}
        <section className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-1.5">
            <h3 className="text-sm font-bold text-slate-900">01. Онлайн курстар</h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              5–11 сыныпқа арналған құрылымды сабақтар, сұлбалар, үлгі кодтар және білім тексеру тесттері.
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-sm font-bold text-slate-900">02. EV3 тапсырмалар</h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Порт қосу нұсқаулығы, қадамдық чек-лист, авто-тест және сыныптық нәтижелер кестесі.
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-sm font-bold text-slate-900">03. Жобалар мен зертхана</h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Инженерлік жобаларды ұсыну мен бағалау, сонымен қатар браузердегі виртуалды робот симуляторы.
            </p>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-slate-200/80 bg-white/60 py-5">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <span>RoboBilim · 5–11 сынып робототехника платформасы</span>
          <span className="hidden sm:inline">LEGO Mindstorms EV3 · Arduino · Python · IoT</span>
        </div>
      </footer>
    </div>
  );
};
