import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { createServer as createViteServer } from 'vite';
import type {
  AdminOverview,
  AdminUserRow,
  Announcement,
  Assignment,
  AssignmentSubmission,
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
} from './src/types/index.ts';
import {
  createSession,
  db,
  destroySession,
  destroyUserSessions,
  destroyOtherUserSessions,
  generateReadablePassword,
  getSessionUser,
  hashPassword,
  safeCompareText,
  sanitizeUser,
  transliterateToSlug,
  verifyPassword,
} from './server/store.ts';
import type { StoredUser } from './server/store.ts';

interface AuthedRequest extends Request {
  authUser?: StoredUser;
  authToken?: string;
}

const VALID_GRADES = new Set<GradeCategory>(['all', 'grade_5_6', 'grade_7_8', 'grade_9_11']);
const VALID_PLATFORMS = new Set<PlatformType>(['lego', 'arduino', 'raspberry', 'python', 'cpp', 'iot']);
const VALID_PROJECT_CATEGORIES = new Set<ProjectWork['category']>([
  'Автоматтандыру',
  'Мобильді роботтар',
  'ЖИ және Көру',
  'IoT және Экология',
  'Жарыс роботтары',
]);
const VALID_CODE_LANGUAGES = new Set<'cpp' | 'python' | 'blockly'>(['cpp', 'python', 'blockly']);
const VALID_ICON_TYPES = new Set<Course['iconType']>(['lego', 'arduino', 'chip', 'code', 'robot']);
const VALID_DIFFICULTIES = new Set<Course['difficulty']>(['Бастапқы', 'Орташа', 'Күрделі']);
const VALID_GRADE_LEVELS = new Set<Course['gradeLevel']>(['5-6 сынып', '7-8 сынып', '9-11 сынып']);
const VALID_PROJECT_STATUSES = new Set<ProjectStatus>(['pending', 'approved', 'rejected']);

function getEnvTeacherCode(): string {
  return (process.env.TEACHER_ACCESS_CODE ?? '').trim();
}

function getEnvAdminLogin(): string {
  return (process.env.ADMIN_LOGIN ?? '').trim();
}

function getEnvAdminPassword(): string {
  return (process.env.ADMIN_PASSWORD ?? '').trim();
}

// Lightweight in-memory rate limiter for failed admin login attempts (per IP)
const adminLoginFailures = new Map<string, { count: number; resetAt: number }>();
const ADMIN_MAX_FAILURES = 10;
const ADMIN_WINDOW_MS = 15 * 60 * 1000;

function checkAdminRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = adminLoginFailures.get(ip);
  if (!entry || now > entry.resetAt) return true;
  return entry.count < ADMIN_MAX_FAILURES;
}

function recordAdminLoginFailure(ip: string): void {
  const now = Date.now();
  const entry = adminLoginFailures.get(ip);
  if (!entry || now > entry.resetAt) {
    adminLoginFailures.set(ip, { count: 1, resetAt: now + ADMIN_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

function clearAdminLoginFailures(ip: string): void {
  adminLoginFailures.delete(ip);
}

const VALID_ROLES = new Set<UserRole>(['admin', 'teacher', 'student']);

function asCleanString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 160;
}

function extractBearerToken(req: Request): string | undefined {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return undefined;
  const token = header.slice('Bearer '.length).trim();
  return token.length > 0 ? token : undefined;
}

function attachOptionalAuth(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (token) {
    const user = getSessionUser(token);
    if (user) {
      req.authUser = user;
      req.authToken = token;
    }
  }
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  const user = getSessionUser(token);
  if (!user) {
    res.status(401).json({ error: 'Авторизация қажет. Қайта жүйеге кіріңіз.' });
    return;
  }
  req.authUser = user;
  req.authToken = token;
  next();
}

function requireTeacher(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  const user = getSessionUser(token);
  if (!user) {
    res.status(401).json({ error: 'Авторизация қажет.' });
    return;
  }
  if (user.role !== 'teacher' && user.role !== 'admin') {
    res.status(403).json({ error: 'Бұл әрекет тек мұғалімге немесе админге рұқсат етілген.' });
    return;
  }
  req.authUser = user;
  req.authToken = token;
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  const user = getSessionUser(token);
  if (!user) {
    res.status(401).json({ error: 'Авторизация қажет.' });
    return;
  }
  if (user.role !== 'admin') {
    res.status(403).json({ error: 'Бұл әрекет тек администраторға рұқсат етілген.' });
    return;
  }
  req.authUser = user;
  req.authToken = token;
  next();
}

function mapGradeLevelToCategory(gradeLevel: Course['gradeLevel']): GradeCategory {
  if (gradeLevel === '5-6 сынып') return 'grade_5_6';
  if (gradeLevel === '7-8 сынып') return 'grade_7_8';
  return 'grade_9_11';
}

function deriveGradeCategoryFromText(gradeText: string): GradeCategory {
  const numMatch = gradeText.match(/\d+/);
  const num = numMatch ? Number(numMatch[0]) : 7;
  if (num <= 6) return 'grade_5_6';
  if (num <= 8) return 'grade_7_8';
  return 'grade_9_11';
}

async function createApp(): Promise<express.Express> {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '512kb' }));

  // Basic security headers (avoiding X-Frame-Options because AI Studio runs in an iframe)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'robobilim-server', timestamp: new Date().toISOString() });
  });

  // Auth status & public overview stats
  app.get('/api/auth/status', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const store = db.read();
    const envPasscodeActive = getEnvTeacherCode().length > 0;
    const teacherConfigured = db.hasTeacherAccount() || envPasscodeActive;
    const teacherClaimRequired = !db.hasTeacherAccount() && !envPasscodeActive;
    const envAdminLogin = getEnvAdminLogin();
    const envAdminPassword = getEnvAdminPassword();
    const envAdminActive = envAdminLogin.length > 0 && envAdminPassword.length > 0;
    const adminConfigured = db.hasAdminAccount() || envAdminActive;

    res.json({
      teacherConfigured,
      teacherClaimRequired,
      envPasscodeActive,
      adminConfigured,
      adminClaimRequired: false,
      envAdminActive,
      publicStats: {
        courses: store.courses.length,
        projects: store.projects.filter((p) => (p.status ?? 'approved') === 'approved').length,
        assignments: store.assignments.length,
        students: store.users.filter((u) => u.role === 'student').length,
      },
    });
  });

  // One-time teacher account bootstrap when TEACHER_ACCESS_CODE is unset and no teacher exists
  app.post('/api/auth/teacher-setup', (req, res) => {
    if (getEnvTeacherCode().length > 0) {
      res.status(403).json({
        error: 'Серверде TEACHER_ACCESS_CODE орнатылған. Сол кіру кодымен кіріңіз.',
      });
      return;
    }
    if (db.hasTeacherAccount()) {
      res.status(409).json({ error: 'Мұғалім аккаунты бұрын бапталған.' });
      return;
    }

    const name = asCleanString(req.body?.name, 100);
    const email = asCleanString(req.body?.email, 160).toLowerCase();
    const school = asCleanString(req.body?.school, 140) || 'RoboBilim Оқу орталығы';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (name.length < 2) {
      res.status(400).json({ error: 'Аты-жөніңізді толық енгізіңіз (кемінде 2 таңба).' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Дұрыс электронды пошта мекенжайын енгізіңіз.' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Құпиясөз кемінде 6 таңбадан тұруы керек.' });
      return;
    }
    if (db.findUserByEmail(email)) {
      res.status(409).json({ error: 'Бұл email бұрын тіркелген.' });
      return;
    }

    const usernameRaw = asCleanString(req.body?.username, 32);
    const usernameSlug = usernameRaw ? transliterateToSlug(usernameRaw) : '';
    if (usernameRaw && usernameSlug.length < 3) {
      res.status(400).json({ error: 'Логин кемінде 3 латын әрпінен немесе саннан тұруы керек.' });
      return;
    }
    if (usernameSlug && (db.findUserByUsername(usernameSlug) || db.findUserByEmail(usernameSlug))) {
      res.status(409).json({ error: 'Бұл логин бос емес. Басқа логин таңдаңыз.' });
      return;
    }

    const teacher = db.createUser({
      name,
      username: usernameSlug || undefined,
      email,
      password,
      role: 'teacher',
      school,
      grade: 'Мұғалім',
      gradeCategory: 'all',
    });

    const token = createSession(teacher.id);
    res.status(201).json({ token, user: sanitizeUser(teacher) });
  });

  // General registration (supports student and teacher without registration code)
  app.post('/api/auth/register', (req, res) => {
    const requestedRole = req.body?.role === 'teacher' ? 'teacher' : 'student';

    const name = asCleanString(req.body?.name, 100);
    const emailRaw = asCleanString(req.body?.email, 160).toLowerCase();
    const usernameRaw = asCleanString(req.body?.username, 32);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const grade =
      requestedRole === 'teacher'
        ? 'Мұғалім'
        : asCleanString(req.body?.grade, 40) || '7 сынып';
    const school = asCleanString(req.body?.school, 140) || 'Мектеп';
    const rawCat = req.body?.gradeCategory;
    const gradeCategory: GradeCategory =
      requestedRole === 'teacher'
        ? 'all'
        : typeof rawCat === 'string' && VALID_GRADES.has(rawCat as GradeCategory) && rawCat !== 'all'
          ? (rawCat as GradeCategory)
          : deriveGradeCategoryFromText(grade);

    if (name.length < 2) {
      res.status(400).json({ error: 'Аты-жөніңізді толық енгізіңіз.' });
      return;
    }

    if (emailRaw.length === 0 && usernameRaw.length === 0) {
      res.status(400).json({ error: 'Логин немесе электронды пошта енгізіңіз.' });
      return;
    }

    let usernameSlug: string | undefined;
    if (usernameRaw.length > 0) {
      const slug = transliterateToSlug(usernameRaw);
      if (slug.length < 3) {
        res.status(400).json({ error: 'Логин кемінде 3 латын әрпінен немесе саннан тұруы керек.' });
        return;
      }
      if (db.findUserByUsername(slug) || db.findUserByEmail(slug)) {
        res.status(409).json({ error: 'Бұл логин бос емес. Басқа логин таңдаңыз.' });
        return;
      }
      usernameSlug = slug;
    }

    if (emailRaw.length > 0) {
      if (!isValidEmail(emailRaw)) {
        res.status(400).json({ error: 'Дұрыс электронды пошта мекенжайын енгізіңіз.' });
        return;
      }
      if (db.findUserByEmail(emailRaw)) {
        res.status(409).json({ error: 'Бұл email бойынша аккаунт бұрыннан бар.' });
        return;
      }
    }

    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Құпиясөз кемінде 6 таңбадан тұруы керек.' });
      return;
    }

    const user = db.createUser({
      name,
      username: usernameSlug,
      email: emailRaw || undefined,
      password,
      role: requestedRole,
      grade,
      gradeCategory,
      school,
    });

    const token = createSession(user.id);
    res.status(201).json({ token, user: sanitizeUser(user) });
  });

  // Login for both Student (username or email) and Teacher (email or accessCode)
  app.post('/api/auth/login', (req, res) => {
    const rawIdentifier =
      typeof req.body?.identifier === 'string' && req.body.identifier.trim().length > 0
        ? req.body.identifier
        : req.body?.email;
    const identifier = asCleanString(rawIdentifier, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const expectedRole: UserRole =
      req.body?.expectedRole === 'admin'
        ? 'admin'
        : req.body?.expectedRole === 'teacher'
          ? 'teacher'
          : 'student';
    const accessCode = typeof req.body?.accessCode === 'string' ? req.body.accessCode.trim() : '';

    // Teacher login override ONLY when accessCode is explicitly supplied and TEACHER_ACCESS_CODE is set
    const envTeacherCode = getEnvTeacherCode();
    if (expectedRole === 'teacher' && envTeacherCode.length > 0 && accessCode.length > 0) {
      if (!safeCompareText(accessCode, envTeacherCode)) {
        res.status(401).json({ error: 'Кіру коды қате.' });
        return;
      }
      let teacher = db.read().users.find((u) => u.role === 'teacher');
      if (!teacher) {
        teacher = db.createUser({
          name: asCleanString(req.body?.name, 100) || 'Бас мұғалім',
          email: isValidEmail(identifier) ? identifier : 'teacher@robobilim.local',
          password: crypto.randomBytes(24).toString('hex'),
          role: 'teacher',
          school: asCleanString(req.body?.school, 140) || 'RoboBilim Оқу орталығы',
          grade: 'Мұғалім',
          gradeCategory: 'all',
        });
      }
      const token = createSession(teacher.id);
      res.json({ token, user: sanitizeUser(teacher) });
      return;
    }

    if (identifier.length === 0 || password.length === 0) {
      res.status(400).json({ error: 'Логин (немесе Email) және құпиясөзді енгізіңіз.' });
      return;
    }

    // Dedicated admin sign-in (env-configured ADMIN_LOGIN/ADMIN_PASSWORD or existing DB admin)
    if (expectedRole === 'admin') {
      const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
      if (!checkAdminRateLimit(clientIp)) {
        res.status(429).json({
          error: 'Тым көп сәтсіз әрекет. 15 минуттан кейін қайталап көріңіз.',
        });
        return;
      }

      const envAdminLogin = getEnvAdminLogin();
      const envAdminPassword = getEnvAdminPassword();
      const envAdminConfigured = envAdminLogin.length > 0 && envAdminPassword.length > 0;
      const hasDbAdmin = db.hasAdminAccount();

      if (!envAdminConfigured && !hasDbAdmin) {
        res.status(403).json({
          error: 'Админ кіру деректері серверде орнатылмаған. ADMIN_LOGIN және ADMIN_PASSWORD параметрлерін орнатыңыз.',
        });
        return;
      }

      if (envAdminConfigured) {
        const loginMatched = safeCompareText(identifier, envAdminLogin.toLowerCase());
        const passwordMatched = safeCompareText(password, envAdminPassword);
        if (loginMatched && passwordMatched) {
          clearAdminLoginFailures(clientIp);
          const slug = transliterateToSlug(envAdminLogin) || 'admin';
          let adminUser =
            db.findUserByIdentifier(identifier) ??
            db.read().users.find((u) => u.role === 'admin');
          if (!adminUser) {
            adminUser = db.createUser({
              name: 'Бас администратор',
              username: slug,
              email: isValidEmail(envAdminLogin)
                ? envAdminLogin.toLowerCase()
                : `${slug}@admin.robobilim.local`,
              password: crypto.randomBytes(24).toString('hex'),
              role: 'admin',
              school: 'RoboBilim Басқару орталығы',
              grade: 'Администратор',
              gradeCategory: 'all',
            });
          } else if (adminUser.role !== 'admin') {
            recordAdminLoginFailure(clientIp);
            res.status(403).json({ error: 'Бұл аккаунтта администратор құқығы жоқ.' });
            return;
          }
          const token = createSession(adminUser.id);
          res.json({ token, user: sanitizeUser(adminUser) });
          return;
        }
      }

      const dbUser = db.findUserByIdentifier(identifier);
      if (dbUser && dbUser.role === 'admin' && verifyPassword(password, dbUser.salt, dbUser.passwordHash)) {
        clearAdminLoginFailures(clientIp);
        const token = createSession(dbUser.id);
        res.json({ token, user: sanitizeUser(dbUser) });
        return;
      }

      recordAdminLoginFailure(clientIp);
      res.status(401).json({ error: 'Логин немесе құпиясөз қате.' });
      return;
    }

    const user = db.findUserByIdentifier(identifier);
    if (!user || !verifyPassword(password, user.salt, user.passwordHash)) {
      res.status(401).json({ error: 'Логин немесе құпиясөз қате.' });
      return;
    }

    if (expectedRole === 'teacher' && user.role !== 'teacher' && user.role !== 'admin') {
      res.status(403).json({ error: 'Бұл аккаунт оқушыға тиесілі. Оқушы кабинеті арқылы кіріңіз.' });
      return;
    }
    if (expectedRole === 'student' && user.role !== 'student') {
      res.status(403).json({
        error:
          user.role === 'admin'
            ? 'Бұл аккаунт администраторға тиесілі. Бөлек админ сілтемесі арқылы кіріңіз.'
            : 'Бұл аккаунт мұғалімге тиесілі. Мұғалім кабинеті арқылы кіріңіз.',
      });
      return;
    }

    const token = createSession(user.id);
    res.json({ token, user: sanitizeUser(user) });
  });

  app.post('/api/auth/logout', (req, res) => {
    destroySession(extractBearerToken(req));
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    res.json({ user: sanitizeUser(req.authUser!) });
  });

  app.patch('/api/auth/me/credentials', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const nextUsernameRaw = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const nextPasswordRaw = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (currentPassword.length === 0) {
      res.status(400).json({ error: 'Қазіргі құпиясөзді енгізіңіз.' });
      return;
    }

    if (!verifyPassword(currentPassword, user.salt, user.passwordHash)) {
      res.status(401).json({ error: 'Қазіргі құпиясөз қате.' });
      return;
    }

    if (nextUsernameRaw.length === 0 && nextPasswordRaw.length === 0) {
      res.status(400).json({ error: 'Жаңа логин немесе жаңа құпиясөз енгізіңіз.' });
      return;
    }

    if (nextUsernameRaw.length > 0) {
      const slug = transliterateToSlug(asCleanString(nextUsernameRaw, 32));
      if (slug.length < 3) {
        res.status(400).json({ error: 'Логин кемінде 3 латын әрпінен немесе саннан тұруы керек.' });
        return;
      }
      const existing = db.findUserByUsername(slug);
      if (existing && existing.id !== user.id) {
        res.status(409).json({ error: 'Бұл логин бос емес. Басқа логин таңдаңыз.' });
        return;
      }
      user.username = slug;
    }

    if (nextPasswordRaw.length > 0) {
      if (nextPasswordRaw.length < 6 || nextPasswordRaw.length > 128) {
        res.status(400).json({ error: 'Жаңа құпиясөз кемінде 6 таңбадан тұруы керек.' });
        return;
      }
      const { hash, salt } = hashPassword(nextPasswordRaw);
      user.passwordHash = hash;
      user.salt = salt;
      destroyOtherUserSessions(user.id, extractBearerToken(req));
    }

    db.save();
    res.json({ user: sanitizeUser(user) });
  });

  // --- COURSES ---
  app.get('/api/courses', (req, res) => {
    const grade = typeof req.query.grade === 'string' ? req.query.grade : 'all';
    const all = db.read().courses;
    const courses =
      grade !== 'all' && VALID_GRADES.has(grade as GradeCategory)
        ? all.filter((c) => c.gradeCategory === grade)
        : all;
    res.json({ courses });
  });

  app.post('/api/courses', requireTeacher, (req: AuthedRequest, res) => {
    const title = asCleanString(req.body?.title, 140);
    const description = asCleanString(req.body?.description, 800);
    const platformName = asCleanString(req.body?.platformName, 80);
    const prerequisites = asCleanString(req.body?.prerequisites, 240) || 'Бастапқы деңгей жеткілікті.';
    const gradeLevelRaw = req.body?.gradeLevel;
    const gradeLevel: Course['gradeLevel'] =
      typeof gradeLevelRaw === 'string' && VALID_GRADE_LEVELS.has(gradeLevelRaw as Course['gradeLevel'])
        ? (gradeLevelRaw as Course['gradeLevel'])
        : '7-8 сынып';
    const platformRaw = req.body?.platform;
    const platform: PlatformType =
      typeof platformRaw === 'string' && VALID_PLATFORMS.has(platformRaw as PlatformType)
        ? (platformRaw as PlatformType)
        : 'arduino';
    const difficultyRaw = req.body?.difficulty;
    const difficulty: Course['difficulty'] =
      typeof difficultyRaw === 'string' && VALID_DIFFICULTIES.has(difficultyRaw as Course['difficulty'])
        ? (difficultyRaw as Course['difficulty'])
        : 'Орташа';
    const iconRaw = req.body?.iconType;
    const iconType: Course['iconType'] =
      typeof iconRaw === 'string' && VALID_ICON_TYPES.has(iconRaw as Course['iconType'])
        ? (iconRaw as Course['iconType'])
        : 'arduino';
    const durationHoursRaw = Number(req.body?.durationHours);
    const durationHours = Number.isFinite(durationHoursRaw)
      ? Math.max(1, Math.min(200, Math.round(durationHoursRaw)))
      : 12;

    if (title.length < 4 || description.length < 10) {
      res.status(400).json({ error: 'Курс атауы мен сипаттамасын толық енгізіңіз.' });
      return;
    }

    const rawOutcomes = Array.isArray(req.body?.learningOutcomes) ? req.body.learningOutcomes : [];
    const learningOutcomes = rawOutcomes
      .map((item: unknown) => asCleanString(item, 200))
      .filter((s: string) => s.length > 0)
      .slice(0, 6);

    const firstLessonTitle = asCleanString(req.body?.firstLessonTitle, 140) || 'Кіріспе сабақ';
    const firstLessonTheory =
      asCleanString(req.body?.firstLessonTheory, 2000) || description;
    const firstLessonCode = asCleanString(req.body?.firstLessonCode, 4000);
    const codeLangRaw = req.body?.firstLessonLanguage;
    const codeLang: 'cpp' | 'python' | 'blockly' =
      typeof codeLangRaw === 'string' && VALID_CODE_LANGUAGES.has(codeLangRaw as 'cpp' | 'python' | 'blockly')
        ? (codeLangRaw as 'cpp' | 'python' | 'blockly')
        : 'cpp';

    const courseId = `course-${crypto.randomUUID().slice(0, 8)}`;
    const firstLesson: Lesson = {
      id: `les-${crypto.randomUUID().slice(0, 8)}`,
      title: firstLessonTitle,
      durationMinutes: 45,
      theory: firstLessonTheory,
      ...(firstLessonCode
        ? {
            sampleCode: {
              language: codeLang,
              code: firstLessonCode,
              explanation: 'Мұғалім ұсынған бастапқы бағдарлама коды.',
            },
          }
        : {}),
    };

    const newCourse: Course = {
      id: courseId,
      title,
      gradeLevel,
      gradeCategory: mapGradeLevelToCategory(gradeLevel),
      platform,
      platformName: platformName || platform.toUpperCase(),
      difficulty,
      totalLessons: 1,
      durationHours,
      description,
      learningOutcomes:
        learningOutcomes.length > 0
          ? learningOutcomes
          : ['Негізгі робототехника ұғымдарын меңгеру', 'Практикалық тапсырмалар орындау'],
      prerequisites,
      iconType,
      createdByName: req.authUser!.name,
      modules: [
        {
          id: `mod-${crypto.randomUUID().slice(0, 8)}`,
          title: '1-модуль: Негізгі бөлім',
          lessons: [firstLesson],
        },
      ],
    };

    db.read().courses.unshift(newCourse);
    db.save();
    res.status(201).json({ course: newCourse });
  });

  app.post('/api/courses/:courseId/lessons', requireTeacher, (req: AuthedRequest, res) => {
    const course = db.read().courses.find((c) => c.id === req.params.courseId);
    if (!course) {
      res.status(404).json({ error: 'Курс табылмады.' });
      return;
    }

    const title = asCleanString(req.body?.title, 160);
    const theory = asCleanString(req.body?.theory, 4000);
    const durationRaw = Number(req.body?.durationMinutes);
    const durationMinutes = Number.isFinite(durationRaw)
      ? Math.max(5, Math.min(240, Math.round(durationRaw)))
      : 45;
    const sampleCode = asCleanString(req.body?.sampleCode, 5000);
    const sampleExplanation = asCleanString(req.body?.sampleExplanation, 500);
    const codeLangRaw = req.body?.codeLanguage;
    const codeLanguage: 'cpp' | 'python' | 'blockly' =
      typeof codeLangRaw === 'string' && VALID_CODE_LANGUAGES.has(codeLangRaw as 'cpp' | 'python' | 'blockly')
        ? (codeLangRaw as 'cpp' | 'python' | 'blockly')
        : 'cpp';

    if (title.length < 3 || theory.length < 10) {
      res.status(400).json({ error: 'Сабақ тақырыбы мен теориясын толық енгізіңіз.' });
      return;
    }

    const lesson: Lesson = {
      id: `les-${crypto.randomUUID().slice(0, 8)}`,
      title,
      durationMinutes,
      theory,
      ...(sampleCode
        ? {
            sampleCode: {
              language: codeLanguage,
              code: sampleCode,
              explanation: sampleExplanation || 'Мұғалім қосқан бағдарлама үлгісі.',
            },
          }
        : {}),
    };

    if (course.modules.length === 0) {
      course.modules.push({
        id: `mod-${crypto.randomUUID().slice(0, 8)}`,
        title: '1-модуль: Негізгі бөлім',
        lessons: [],
      });
    }
    course.modules[course.modules.length - 1].lessons.push(lesson);
    course.totalLessons = course.modules.reduce((acc, m) => acc + m.lessons.length, 0);
    db.save();

    res.status(201).json({ course, lesson });
  });

  app.delete('/api/courses/:courseId', requireTeacher, (req, res) => {
    const store = db.read();
    const idx = store.courses.findIndex((c) => c.id === req.params.courseId);
    if (idx === -1) {
      res.status(404).json({ error: 'Курс табылмады.' });
      return;
    }
    store.courses.splice(idx, 1);
    db.save();
    res.json({ ok: true });
  });

  app.post('/api/courses/:courseId/lessons/:lessonId/complete', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const course = db.read().courses.find((c) => c.id === req.params.courseId);
    if (!course) {
      res.status(404).json({ error: 'Курс табылмады.' });
      return;
    }
    const courseLessons = course.modules.flatMap((m) => m.lessons);
    const lessonExists = courseLessons.some((l) => l.id === req.params.lessonId);
    if (!lessonExists) {
      res.status(404).json({ error: 'Сабақ табылмады.' });
      return;
    }

    if (!user.completedLessons.includes(req.params.lessonId)) {
      user.completedLessons.push(req.params.lessonId);
      user.xp += 50;
      const allDone = courseLessons.every((l) => user.completedLessons.includes(l.id));
      if (allDone && !user.completedCourses.includes(course.id)) {
        user.completedCourses.push(course.id);
        user.xp += 100;
      }
      db.save();
    }

    res.json({ user: sanitizeUser(user) });
  });

  // --- PROJECTS ---
  app.get('/api/projects', attachOptionalAuth, (req: AuthedRequest, res) => {
    const user = req.authUser;
    const all = db.read().projects;
    const visible =
      user?.role === 'teacher'
        ? all
        : all.filter(
            (p) =>
              (p.status ?? 'approved') === 'approved' ||
              (user && p.ownerUserId === user.id),
          );
    res.json({ projects: visible });
  });

  app.post('/api/projects', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const title = asCleanString(req.body?.title, 160);
    const summary = asCleanString(req.body?.summary, 1000);
    if (title.length < 4 || summary.length < 10) {
      res.status(400).json({ error: 'Жоба атауы мен қысқаша сипаттамасын енгізіңіз.' });
      return;
    }

    const gradeRaw = req.body?.gradeCategory;
    const gradeCategory: GradeCategory =
      typeof gradeRaw === 'string' && VALID_GRADES.has(gradeRaw as GradeCategory) && gradeRaw !== 'all'
        ? (gradeRaw as GradeCategory)
        : user.gradeCategory && user.gradeCategory !== 'all'
          ? user.gradeCategory
          : 'grade_7_8';
    const platformRaw = req.body?.platform;
    const platform: PlatformType =
      typeof platformRaw === 'string' && VALID_PLATFORMS.has(platformRaw as PlatformType)
        ? (platformRaw as PlatformType)
        : 'arduino';
    const categoryRaw = req.body?.category;
    const category: ProjectWork['category'] =
      typeof categoryRaw === 'string' && VALID_PROJECT_CATEGORIES.has(categoryRaw as ProjectWork['category'])
        ? (categoryRaw as ProjectWork['category'])
        : 'Автоматтандыру';
    const langRaw = req.body?.codeLanguage;
    const codeLanguage: 'cpp' | 'python' | 'blockly' =
      typeof langRaw === 'string' && VALID_CODE_LANGUAGES.has(langRaw as 'cpp' | 'python' | 'blockly')
        ? (langRaw as 'cpp' | 'python' | 'blockly')
        : 'cpp';

    const platformNames: Record<PlatformType, string> = {
      lego: 'LEGO Spike Prime',
      arduino: 'Arduino Uno / C++',
      raspberry: 'Raspberry Pi / Linux',
      python: 'Python 3',
      cpp: 'C++ / AVR',
      iot: 'ESP32 / IoT',
    };

    const rawComponents = Array.isArray(req.body?.components) ? req.body.components : [];
    const components = rawComponents
      .slice(0, 25)
      .map((c: unknown) => {
        const obj = typeof c === 'object' && c !== null ? (c as Record<string, unknown>) : {};
        return {
          name: asCleanString(obj.name, 120),
          quantity: asCleanString(obj.quantity, 40) || '1 дана',
          purpose: asCleanString(obj.purpose, 200),
        };
      })
      .filter((c: { name: string }) => c.name.length > 0);

    const rawTags = Array.isArray(req.body?.tags) ? req.body.tags : [];
    const tags = rawTags
      .map((t: unknown) => asCleanString(t, 40))
      .filter((t: string) => t.length > 0)
      .slice(0, 8);

    const newProject: ProjectWork = {
      id: `proj-${crypto.randomUUID().slice(0, 8)}`,
      title,
      authorName: asCleanString(req.body?.authorName, 120) || user.name,
      authorGrade: asCleanString(req.body?.authorGrade, 120) || `${user.grade ?? '7 сынып'}, ${user.school ?? ''}`.trim(),
      gradeCategory,
      platform,
      platformName: platformNames[platform],
      category,
      summary,
      problemStatement: asCleanString(req.body?.problemStatement, 1000) || 'Робототехникалық шешімді практикада қолдану.',
      hypothesis: asCleanString(req.body?.hypothesis, 1000) || 'Автоматтандыру жүйе тиімділігін арттырады.',
      objectives: [
        'Сұлбаны құрастыру және компоненттерді тестілеу',
        'Бағдарламалық кодты оңтайландыру',
        'Тәжірибелік прототип жасау',
      ],
      components: components.length > 0 ? components : [{ name: 'Негізгі контроллер', quantity: '1 дана', purpose: 'Басқару' }],
      circuitDescription: asCleanString(req.body?.circuitDescription, 1000) || 'Бақылаушы пиндер микроконтроллерге жалғанған.',
      codeSnippet: asCleanString(req.body?.codeSnippet, 8000) || '// Бастапқы код',
      codeLanguage,
      resultsSummary: asCleanString(req.body?.resultsSummary, 800) || 'Прототип тестілеуге дайын.',
      tags: tags.length > 0 ? tags : ['Робототехника'],
      likes: 0,
      isUserSubmitted: true,
      ownerUserId: user.id,
      status: user.role === 'teacher' ? 'approved' : 'pending',
      createdAt: new Date().toISOString(),
    };

    db.read().projects.unshift(newProject);
    if (user.role === 'student') {
      user.xp += 100;
    }
    db.save();

    res.status(201).json({ project: newProject, user: sanitizeUser(user) });
  });

  app.post('/api/projects/:id/like', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const project = db.read().projects.find((p) => p.id === req.params.id);
    if (!project) {
      res.status(404).json({ error: 'Жоба табылмады.' });
      return;
    }

    const exists = user.likedProjects.includes(project.id);
    if (exists) {
      user.likedProjects = user.likedProjects.filter((id) => id !== project.id);
      project.likes = Math.max(0, project.likes - 1);
    } else {
      user.likedProjects.push(project.id);
      project.likes += 1;
      user.xp += 5;
    }
    db.save();

    res.json({ project, user: sanitizeUser(user) });
  });

  app.patch('/api/projects/:id/review', requireTeacher, (req, res) => {
    const project = db.read().projects.find((p) => p.id === req.params.id);
    if (!project) {
      res.status(404).json({ error: 'Жоба табылмады.' });
      return;
    }

    const statusRaw = req.body?.status;
    if (typeof statusRaw !== 'string' || !VALID_PROJECT_STATUSES.has(statusRaw as ProjectStatus)) {
      res.status(400).json({ error: 'Жарамсыз мәртебе (status).' });
      return;
    }
    const status = statusRaw as ProjectStatus;
    const scoreNum = Number(req.body?.gradeScore);
    const gradeScore = Number.isFinite(scoreNum)
      ? Math.max(0, Math.min(100, Math.round(scoreNum)))
      : undefined;
    const teacherFeedback = asCleanString(req.body?.teacherFeedback, 1000);

    const previouslyApproved = project.status === 'approved';
    project.status = status;
    project.gradeScore = gradeScore;
    project.teacherFeedback = teacherFeedback;
    project.reviewedAt = new Date().toISOString();

    if (status === 'approved' && !previouslyApproved && project.ownerUserId) {
      const owner = db.findUserById(project.ownerUserId);
      if (owner) {
        owner.xp += 50;
      }
    }

    db.save();
    res.json({ project });
  });

  app.delete('/api/projects/:id', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const store = db.read();
    const idx = store.projects.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Жоба табылмады.' });
      return;
    }
    const target = store.projects[idx];
    if (user.role !== 'teacher' && target.ownerUserId !== user.id) {
      res.status(403).json({ error: 'Бұл жобаны өшіруге рұқсатыңыз жоқ.' });
      return;
    }
    store.projects.splice(idx, 1);
    db.save();
    res.json({ ok: true });
  });

  // --- ASSIGNMENTS ---
  const sanitizeAssignmentForStudent = (assignment: Assignment, revealAnswers: boolean): Assignment => {
    if (revealAnswers || !assignment.questions || assignment.questions.length === 0) {
      return assignment;
    }
    return {
      ...assignment,
      questions: assignment.questions.map((q) => ({
        ...q,
        correctIndex: -1,
        explanation: '',
      })),
    };
  };

  app.get('/api/assignments', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const store = db.read();
    const grade = typeof req.query.grade === 'string' ? req.query.grade : 'all';
    const filtered =
      grade !== 'all' && VALID_GRADES.has(grade as GradeCategory)
        ? store.assignments.filter((a) => a.gradeCategory === 'all' || a.gradeCategory === grade)
        : store.assignments;

    if (user.role === 'teacher') {
      res.json({ assignments: filtered });
      return;
    }

    const submittedIds = new Set(
      store.submissions.filter((s) => s.studentId === user.id).map((s) => s.assignmentId),
    );
    const assignments = filtered.map((a) => sanitizeAssignmentForStudent(a, submittedIds.has(a.id)));
    res.json({ assignments });
  });

  app.post('/api/assignments', requireTeacher, (req: AuthedRequest, res) => {
    const title = asCleanString(req.body?.title, 160);
    const description = asCleanString(req.body?.description, 2000);
    const platformName = asCleanString(req.body?.platformName, 80) || 'LEGO Mindstorms EV3';
    const ev3Ports = asCleanString(req.body?.ev3Ports, 200);
    const dueDate = asCleanString(req.body?.dueDate, 30) || new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
    const maxPtsRaw = Number(req.body?.maxPoints);
    const maxPoints = Number.isFinite(maxPtsRaw) ? Math.max(10, Math.min(200, Math.round(maxPtsRaw))) : 100;
    const gradeRaw = req.body?.gradeCategory;
    const gradeCategory: GradeCategory =
      typeof gradeRaw === 'string' && VALID_GRADES.has(gradeRaw as GradeCategory)
        ? (gradeRaw as GradeCategory)
        : 'all';

    if (title.length < 4 || description.length < 10) {
      res.status(400).json({ error: 'Тапсырма атауы мен шартын толық енгізіңіз.' });
      return;
    }

    const rawSteps = Array.isArray(req.body?.steps) ? req.body.steps : [];
    const steps = rawSteps
      .map((s: unknown) => asCleanString(s, 300))
      .filter((s: string) => s.length > 0)
      .slice(0, 10);

    const rawQuestions = Array.isArray(req.body?.questions) ? req.body.questions : [];
    const questions: QuizQuestion[] = [];
    for (const qItem of rawQuestions.slice(0, 10)) {
      const obj = typeof qItem === 'object' && qItem !== null ? (qItem as Record<string, unknown>) : {};
      const qText = asCleanString(obj.question, 400);
      const rawOpts = Array.isArray(obj.options) ? obj.options : [];
      const options = rawOpts
        .map((o: unknown) => asCleanString(o, 200))
        .filter((o: string) => o.length > 0)
        .slice(0, 6);
      if (qText.length < 3 || options.length < 2) continue;
      const rawCorrect = Number(obj.correctIndex);
      const correctIndex =
        Number.isInteger(rawCorrect) && rawCorrect >= 0 && rawCorrect < options.length
          ? rawCorrect
          : 0;
      const explanation = asCleanString(obj.explanation, 400);
      questions.push({
        id: `aq-${crypto.randomUUID().slice(0, 8)}`,
        question: qText,
        options,
        correctIndex,
        explanation,
      });
    }

    const assignment: Assignment = {
      id: `asg-${crypto.randomUUID().slice(0, 8)}`,
      title,
      description,
      gradeCategory,
      platformName,
      ...(ev3Ports ? { ev3Ports } : {}),
      ...(steps.length > 0 ? { steps } : {}),
      ...(questions.length > 0 ? { questions } : {}),
      dueDate,
      maxPoints,
      createdById: req.authUser!.id,
      createdByName: req.authUser!.name,
      createdAt: new Date().toISOString(),
    };

    db.read().assignments.unshift(assignment);
    db.save();
    res.status(201).json({ assignment });
  });

  app.delete('/api/assignments/:id', requireTeacher, (req, res) => {
    const store = db.read();
    const idx = store.assignments.findIndex((a) => a.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Тапсырма табылмады.' });
      return;
    }
    store.assignments.splice(idx, 1);
    store.submissions = store.submissions.filter((s) => s.assignmentId !== req.params.id);
    db.save();
    res.json({ ok: true });
  });

  // --- SUBMISSIONS ---
  app.get('/api/submissions', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const store = db.read();
    const assignmentMap = new Map(store.assignments.map((a) => [a.id, a]));
    const rows =
      user.role === 'teacher'
        ? store.submissions
        : store.submissions.filter((s) => s.studentId === user.id);

    const enriched = rows.map((s) => {
      const asg = assignmentMap.get(s.assignmentId);
      return {
        ...s,
        assignmentTitle: asg?.title ?? 'Тапсырма',
        maxPoints: asg?.maxPoints ?? 100,
      };
    });
    res.json({ submissions: enriched });
  });

  app.post('/api/assignments/:id/submit', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const store = db.read();
    const assignment = store.assignments.find((a) => a.id === req.params.id);
    if (!assignment) {
      res.status(404).json({ error: 'Тапсырма табылмады.' });
      return;
    }

    const summary = asCleanString(req.body?.summary, 2000);
    const codeSnippet = asCleanString(req.body?.codeSnippet, 8000);
    const langRaw = req.body?.codeLanguage;
    const codeLanguage: 'cpp' | 'python' | 'blockly' =
      typeof langRaw === 'string' && VALID_CODE_LANGUAGES.has(langRaw as 'cpp' | 'python' | 'blockly')
        ? (langRaw as 'cpp' | 'python' | 'blockly')
        : 'blockly';

    // Server-side quiz grading (never trusts client-supplied score)
    const questions = assignment.questions ?? [];
    let quizAnswers: number[] | undefined;
    let quizScore: number | undefined;
    let quizTotal: number | undefined;
    let hasQuizAnswer = false;

    if (questions.length > 0) {
      const rawAnswers = Array.isArray(req.body?.quizAnswers) ? req.body.quizAnswers : [];
      let correct = 0;
      quizAnswers = questions.map((q, idx) => {
        const val = rawAnswers[idx];
        const parsed = typeof val === 'number' && Number.isInteger(val) && val >= 0 && val < q.options.length ? val : -1;
        if (parsed >= 0) hasQuizAnswer = true;
        if (parsed === q.correctIndex) correct += 1;
        return parsed;
      });
      quizScore = correct;
      quizTotal = questions.length;
    }

    if (summary.length < 5 && codeSnippet.length < 5 && !hasQuizAnswer) {
      res.status(400).json({ error: 'Жауап сипаттамасын, кодты немесе тест жауаптарын енгізіңіз.' });
      return;
    }

    // Update existing submission if student already submitted for this assignment
    const existing = store.submissions.find(
      (s) => s.assignmentId === assignment.id && s.studentId === user.id,
    );

    let submission: AssignmentSubmission;
    if (existing) {
      existing.summary = summary;
      existing.codeLanguage = codeLanguage;
      existing.codeSnippet = codeSnippet;
      if (quizAnswers !== undefined) {
        existing.quizAnswers = quizAnswers;
        existing.quizScore = quizScore;
        existing.quizTotal = quizTotal;
      }
      existing.status = 'submitted';
      existing.submittedAt = new Date().toISOString();
      submission = existing;
    } else {
      submission = {
        id: `sub-${crypto.randomUUID().slice(0, 8)}`,
        assignmentId: assignment.id,
        studentId: user.id,
        studentName: user.name,
        studentGrade: user.grade ?? '7 сынып',
        summary,
        codeLanguage,
        codeSnippet,
        ...(quizAnswers !== undefined ? { quizAnswers, quizScore, quizTotal } : {}),
        status: 'submitted',
        submittedAt: new Date().toISOString(),
      };
      store.submissions.unshift(submission);
      if (user.role === 'student') {
        user.xp += 30 + (quizScore ?? 0) * 5;
      }
    }

    db.save();
    res.status(201).json({
      submission: {
        ...submission,
        assignmentTitle: assignment.title,
        maxPoints: assignment.maxPoints,
      },
      assignment,
      user: sanitizeUser(user),
    });
  });

  app.patch('/api/submissions/:id/grade', requireTeacher, (req, res) => {
    const store = db.read();
    const submission = store.submissions.find((s) => s.id === req.params.id);
    if (!submission) {
      res.status(404).json({ error: 'Жұмыс табылмады.' });
      return;
    }
    const assignment = store.assignments.find((a) => a.id === submission.assignmentId);
    const maxPts = assignment?.maxPoints ?? 100;

    const statusRaw = req.body?.status === 'returned' ? 'returned' : 'graded';
    const scoreNum = Number(req.body?.score);
    const score = Number.isFinite(scoreNum)
      ? Math.max(0, Math.min(maxPts, Math.round(scoreNum)))
      : 0;
    const teacherFeedback = asCleanString(req.body?.teacherFeedback, 1200);

    const wasGraded = submission.status === 'graded';
    submission.status = statusRaw;
    submission.score = statusRaw === 'graded' ? score : undefined;
    submission.teacherFeedback = teacherFeedback;
    submission.gradedAt = new Date().toISOString();

    if (statusRaw === 'graded' && !wasGraded) {
      const student = db.findUserById(submission.studentId);
      if (student) {
        student.xp += Math.max(10, Math.round((score / maxPts) * 60));
      }
    }

    db.save();
    res.json({
      submission: {
        ...submission,
        assignmentTitle: assignment?.title ?? 'Тапсырма',
        maxPoints: maxPts,
      },
    });
  });

  // --- TEACHER ANALYTICS & ROSTER ---
  app.get('/api/teacher/overview', requireTeacher, (_req, res) => {
    const store = db.read();
    const students = store.users.filter((u) => u.role === 'student');
    const pendingProjectsList = store.projects.filter((p) => p.status === 'pending');
    const ungradedSubmissionsList = store.submissions.filter((s) => s.status === 'submitted');
    const gradedSubmissions = store.submissions.filter(
      (s) => s.status === 'graded' && typeof s.score === 'number',
    );
    const assignmentMap = new Map(store.assignments.map((a) => [a.id, a]));

    let averageSubmissionScore: number | null = null;
    if (gradedSubmissions.length > 0) {
      const totalPct = gradedSubmissions.reduce((acc, s) => {
        const max = assignmentMap.get(s.assignmentId)?.maxPoints ?? 100;
        return acc + ((s.score ?? 0) / max) * 100;
      }, 0);
      averageSubmissionScore = Math.round(totalPct / gradedSubmissions.length);
    }

    const overview: TeacherOverview = {
      totalStudents: students.length,
      totalCourses: store.courses.length,
      totalProjects: store.projects.length,
      pendingProjects: pendingProjectsList.length,
      totalAssignments: store.assignments.length,
      ungradedSubmissions: ungradedSubmissionsList.length,
      averageSubmissionScore,
      recentSubmissions: store.submissions.slice(0, 6).map((s) => ({
        ...s,
        assignmentTitle: assignmentMap.get(s.assignmentId)?.title ?? 'Тапсырма',
        maxPoints: assignmentMap.get(s.assignmentId)?.maxPoints ?? 100,
      })),
      recentPendingProjects: pendingProjectsList.slice(0, 6),
    };
    res.json({ overview });
  });

  app.get('/api/teacher/tracking', requireTeacher, (req, res) => {
    const store = db.read();
    const rawGrade = typeof req.query.grade === 'string' ? req.query.grade : 'all';
    const gradeCategory: GradeCategory = VALID_GRADES.has(rawGrade as GradeCategory)
      ? (rawGrade as GradeCategory)
      : 'all';

    const students = store.users
      .filter(
        (u) =>
          u.role === 'student' &&
          (gradeCategory === 'all' || (u.gradeCategory ?? 'grade_7_8') === gradeCategory),
      )
      .map((u) => ({
        id: u.id,
        name: u.name,
        username: u.username ?? u.email.split('@')[0],
        grade: u.grade ?? '7 сынып',
        gradeCategory: (u.gradeCategory ?? 'grade_7_8') as GradeCategory,
      }))
      .sort((a, b) => a.grade.localeCompare(b.grade, 'kk') || a.name.localeCompare(b.name, 'kk'));

    const assignments = store.assignments.filter(
      (a) => gradeCategory === 'all' || a.gradeCategory === 'all' || a.gradeCategory === gradeCategory,
    );

    const studentIds = new Set(students.map((s) => s.id));
    const assignmentMap = new Map(assignments.map((a) => [a.id, a]));

    const submissions = store.submissions
      .filter((s) => studentIds.has(s.studentId) && assignmentMap.has(s.assignmentId))
      .map((s) => {
        const asg = assignmentMap.get(s.assignmentId)!;
        return {
          ...s,
          assignmentTitle: asg.title,
          maxPoints: asg.maxPoints,
        };
      });

    const uniqueSubmitted = new Set(submissions.map((s) => `${s.studentId}::${s.assignmentId}`));
    const gradedSubs = submissions.filter((s) => s.status === 'graded' && typeof s.score === 'number');
    const possiblePairs = students.length * assignments.length;
    const completionPercent =
      possiblePairs > 0 ? Math.round((uniqueSubmitted.size / possiblePairs) * 100) : 0;

    let averageScorePercent: number | null = null;
    if (gradedSubs.length > 0) {
      const sumPct = gradedSubs.reduce((acc, s) => {
        const max = assignmentMap.get(s.assignmentId)?.maxPoints ?? 100;
        return acc + ((s.score ?? 0) / max) * 100;
      }, 0);
      averageScorePercent = Math.round(sumPct / gradedSubs.length);
    }

    const report: ClassTrackingReport = {
      gradeCategory,
      assignments,
      students,
      submissions,
      summary: {
        totalStudents: students.length,
        totalAssignments: assignments.length,
        submittedPairs: uniqueSubmitted.size,
        gradedPairs: gradedSubs.length,
        completionPercent,
        averageScorePercent,
      },
    };

    res.json({ report });
  });

  app.get('/api/teacher/students', requireTeacher, (_req, res) => {
    const store = db.read();
    const assignmentMap = new Map(store.assignments.map((a) => [a.id, a]));
    const students: StudentRosterItem[] = store.users
      .filter((u) => u.role === 'student')
      .map((student) => {
        const studentProjects = store.projects.filter((p) => p.ownerUserId === student.id);
        const studentSubs = store.submissions.filter((s) => s.studentId === student.id);
        const graded = studentSubs.filter((s) => s.status === 'graded' && typeof s.score === 'number');
        const averageScore =
          graded.length > 0
            ? Math.round(
                graded.reduce((acc, s) => {
                  const max = assignmentMap.get(s.assignmentId)?.maxPoints ?? 100;
                  return acc + ((s.score ?? 0) / max) * 100;
                }, 0) / graded.length,
              )
            : null;
        return {
          id: student.id,
          name: student.name,
          username: student.username ?? student.email.split('@')[0],
          email: student.email,
          grade: student.grade ?? '7 сынып',
          gradeCategory: student.gradeCategory ?? 'grade_7_8',
          school: student.school ?? 'Мектеп',
          xp: student.xp,
          completedLessonsCount: student.completedLessons.length,
          completedCoursesCount: student.completedCourses.length,
          submittedProjectsCount: studentProjects.length,
          submissionsCount: studentSubs.length,
          gradedCount: graded.length,
          averageScore,
          createdAt: student.createdAt,
        };
      })
      .sort((a, b) => a.grade.localeCompare(b.grade, 'kk') || a.name.localeCompare(b.name, 'kk'));

    res.json({ students });
  });

  // Create a single student account by name & grade, issuing login + password once
  app.post('/api/teacher/students', requireTeacher, (req: AuthedRequest, res) => {
    const name = asCleanString(req.body?.name, 100);
    const grade = asCleanString(req.body?.grade, 40) || '7 сынып';
    const school = asCleanString(req.body?.school, 140) || req.authUser!.school || 'Мектеп';
    const customUsernameRaw = asCleanString(req.body?.username, 32);
    const customPasswordRaw = typeof req.body?.password === 'string' ? req.body.password.trim() : '';

    if (name.length < 2) {
      res.status(400).json({ error: 'Оқушының аты-жөнін толық енгізіңіз.' });
      return;
    }
    if (customPasswordRaw.length > 0 && (customPasswordRaw.length < 6 || customPasswordRaw.length > 64)) {
      res.status(400).json({ error: 'Құпиясөз 6–64 таңба аралығында болуы керек.' });
      return;
    }

    let username: string;
    if (customUsernameRaw.length > 0) {
      const slug = transliterateToSlug(customUsernameRaw);
      if (slug.length < 3) {
        res.status(400).json({ error: 'Логин кемінде 3 латын әрпінен немесе саннан тұруы керек.' });
        return;
      }
      if (db.findUserByUsername(slug) || db.findUserByEmail(slug)) {
        res.status(409).json({ error: 'Бұл логин бос емес. Басқа логин таңдаңыз.' });
        return;
      }
      username = slug;
    } else {
      username = db.generateUniqueUsername(name, grade);
    }

    const plainPassword = customPasswordRaw.length >= 6 ? customPasswordRaw : generateReadablePassword(8);
    const student = db.createUser({
      name,
      username,
      password: plainPassword,
      role: 'student',
      grade,
      gradeCategory: deriveGradeCategoryFromText(grade),
      school,
    });

    const credentials: IssuedStudentCredential = {
      id: student.id,
      name: student.name,
      grade: student.grade ?? grade,
      school: student.school ?? school,
      username: student.username ?? username,
      password: plainPassword,
    };

    res.status(201).json({
      student: sanitizeUser(student),
      credentials,
    });
  });

  // Bulk import students from a class list (max 100 per request)
  app.post('/api/teacher/students/bulk', requireTeacher, (req: AuthedRequest, res) => {
    const rawEntries = Array.isArray(req.body?.students) ? req.body.students : [];
    const defaultSchool = asCleanString(req.body?.defaultSchool, 140) || req.authUser!.school || 'Мектеп';
    const defaultGrade = asCleanString(req.body?.defaultGrade, 40) || '7 сынып';

    if (rawEntries.length === 0) {
      res.status(400).json({ error: 'Қосатын оқушылар тізімі бос.' });
      return;
    }
    if (rawEntries.length > 100) {
      res.status(400).json({ error: 'Бір ретте ең көбі 100 оқушы қосуға болады.' });
      return;
    }

    const credentials: IssuedStudentCredential[] = [];
    for (const entry of rawEntries) {
      const obj = typeof entry === 'object' && entry !== null ? (entry as Record<string, unknown>) : {};
      const name = asCleanString(obj.name, 100);
      if (name.length < 2) continue;
      const grade = asCleanString(obj.grade, 40) || defaultGrade;
      const school = asCleanString(obj.school, 140) || defaultSchool;
      const username = db.generateUniqueUsername(name, grade);
      const plainPassword = generateReadablePassword(8);

      const student = db.createUser({
        name,
        username,
        password: plainPassword,
        role: 'student',
        grade,
        gradeCategory: deriveGradeCategoryFromText(grade),
        school,
      });

      credentials.push({
        id: student.id,
        name: student.name,
        grade: student.grade ?? grade,
        school: student.school ?? school,
        username: student.username ?? username,
        password: plainPassword,
      });
    }

    if (credentials.length === 0) {
      res.status(400).json({ error: 'Жарамды оқушы жазбасы табылмады.' });
      return;
    }

    res.status(201).json({
      createdCount: credentials.length,
      credentials,
    });
  });

  // Update student profile details (name, grade, school, username)
  app.patch('/api/teacher/students/:id', requireTeacher, (req, res) => {
    const student = db.findUserById(req.params.id);
    if (!student || student.role !== 'student') {
      res.status(404).json({ error: 'Оқушы табылмады.' });
      return;
    }

    const name = asCleanString(req.body?.name, 100);
    const grade = asCleanString(req.body?.grade, 40);
    const school = asCleanString(req.body?.school, 140);
    const usernameRaw = asCleanString(req.body?.username, 32);

    if (name.length >= 2) student.name = name;
    if (grade.length > 0) {
      student.grade = grade;
      student.gradeCategory = deriveGradeCategoryFromText(grade);
    }
    if (school.length > 0) student.school = school;
    if (usernameRaw.length > 0) {
      const slug = transliterateToSlug(usernameRaw);
      if (slug.length < 3) {
        res.status(400).json({ error: 'Логин кемінде 3 таңбадан тұруы керек.' });
        return;
      }
      const existing = db.findUserByUsername(slug);
      if (existing && existing.id !== student.id) {
        res.status(409).json({ error: 'Бұл логин басқа оқушыға тиесілі.' });
        return;
      }
      student.username = slug;
    }

    db.save();
    res.json({ student: sanitizeUser(student) });
  });

  // Reset / reissue a student's password and invalidate their old sessions
  app.patch('/api/teacher/students/:id/password', requireTeacher, (req, res) => {
    const student = db.findUserById(req.params.id);
    if (!student || student.role !== 'student') {
      res.status(404).json({ error: 'Оқушы табылмады.' });
      return;
    }

    const customPasswordRaw = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    if (customPasswordRaw.length > 0 && (customPasswordRaw.length < 6 || customPasswordRaw.length > 64)) {
      res.status(400).json({ error: 'Құпиясөз 6–64 таңба аралығында болуы керек.' });
      return;
    }

    const plainPassword = customPasswordRaw.length >= 6 ? customPasswordRaw : generateReadablePassword(8);
    const { hash, salt } = hashPassword(plainPassword);
    student.passwordHash = hash;
    student.salt = salt;
    if (!student.username) {
      student.username = db.generateUniqueUsername(student.name, student.grade);
    }

    destroyUserSessions(student.id);
    db.save();

    const credentials: IssuedStudentCredential = {
      id: student.id,
      name: student.name,
      grade: student.grade ?? '7 сынып',
      school: student.school ?? 'Мектеп',
      username: student.username,
      password: plainPassword,
    };

    res.json({ credentials });
  });

  // Delete a student account from the database
  app.delete('/api/teacher/students/:id', requireTeacher, (req, res) => {
    const student = db.findUserById(req.params.id);
    if (!student || student.role !== 'student') {
      res.status(404).json({ error: 'Оқушы табылмады.' });
      return;
    }
    destroyUserSessions(student.id);
    db.deleteUserById(student.id);
    res.json({ ok: true });
  });

  // --- ANNOUNCEMENTS ---
  app.get('/api/announcements', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const all = db.read().announcements;
    const announcements =
      user.role === 'teacher'
        ? all
        : all.filter(
            (a) =>
              a.gradeCategory === 'all' ||
              !user.gradeCategory ||
              user.gradeCategory === 'all' ||
              a.gradeCategory === user.gradeCategory,
          );
    res.json({ announcements });
  });

  app.post('/api/announcements', requireTeacher, (req: AuthedRequest, res) => {
    const title = asCleanString(req.body?.title, 140);
    const body = asCleanString(req.body?.body, 1500);
    const gradeRaw = req.body?.gradeCategory;
    const gradeCategory: GradeCategory =
      typeof gradeRaw === 'string' && VALID_GRADES.has(gradeRaw as GradeCategory)
        ? (gradeRaw as GradeCategory)
        : 'all';

    if (title.length < 3 || body.length < 5) {
      res.status(400).json({ error: 'Хабарландыру тақырыбы мен мәтінін толтырыңыз.' });
      return;
    }

    const announcement: Announcement = {
      id: `ann-${crypto.randomUUID().slice(0, 8)}`,
      title,
      body,
      gradeCategory,
      authorName: req.authUser!.name,
      createdAt: new Date().toISOString(),
    };
    db.read().announcements.unshift(announcement);
    db.save();
    res.status(201).json({ announcement });
  });

  app.delete('/api/announcements/:id', requireTeacher, (req, res) => {
    const store = db.read();
    const idx = store.announcements.findIndex((a) => a.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Хабарландыру табылмады.' });
      return;
    }
    store.announcements.splice(idx, 1);
    db.save();
    res.json({ ok: true });
  });

  // --- ADMIN PANEL ENDPOINTS (strictly requireAdmin) ---
  function buildAdminUserRow(u: StoredUser): AdminUserRow {
    const store = db.read();
    const submissionsCount = store.submissions.filter((s) => s.studentId === u.id).length;
    const projectsCount = store.projects.filter((p) => p.ownerUserId === u.id).length;
    return {
      id: u.id,
      name: u.name,
      username: u.username ?? '',
      email: u.email,
      role: u.role,
      grade: u.grade ?? (u.role === 'admin' ? 'Администратор' : u.role === 'teacher' ? 'Мұғалім' : '7 сынып'),
      gradeCategory: u.gradeCategory ?? (u.role === 'student' ? 'grade_7_8' : 'all'),
      school: u.school ?? 'Жалпы білім беретін мектеп',
      xp: u.xp ?? 0,
      completedLessonsCount: u.completedLessons?.length ?? 0,
      submissionsCount,
      projectsCount,
      createdAt: u.createdAt,
    };
  }

  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const store = db.read();
    const totalAdmins = store.users.filter((u) => u.role === 'admin').length;
    const totalTeachers = store.users.filter((u) => u.role === 'teacher').length;
    const totalStudents = store.users.filter((u) => u.role === 'student').length;
    const pendingProjectsList = store.projects.filter((p) => (p.status ?? 'approved') === 'pending');
    const approvedProjects = store.projects.filter((p) => (p.status ?? 'approved') === 'approved').length;
    const ungradedSubmissions = store.submissions.filter((s) => s.status === 'submitted').length;

    const overview: AdminOverview = {
      totalUsers: store.users.length,
      totalAdmins,
      totalTeachers,
      totalStudents,
      totalCourses: store.courses.length,
      totalAssignments: store.assignments.length,
      totalProjects: store.projects.length,
      pendingProjects: pendingProjectsList.length,
      approvedProjects,
      totalSubmissions: store.submissions.length,
      ungradedSubmissions,
      totalAnnouncements: store.announcements.length,
      recentUsers: [...store.users]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 6)
        .map(buildAdminUserRow),
      recentSubmissions: [...store.submissions]
        .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
        .slice(0, 6),
      recentPendingProjects: pendingProjectsList.slice(0, 6),
    };

    res.json({ overview });
  });

  app.get('/api/admin/users', requireAdmin, (_req, res) => {
    const store = db.read();
    const users = [...store.users]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(buildAdminUserRow);
    res.json({ users });
  });

  app.post('/api/admin/users', requireAdmin, (req, res) => {
    const name = asCleanString(req.body?.name, 100);
    const roleRaw = req.body?.role;
    const role: UserRole =
      typeof roleRaw === 'string' && VALID_ROLES.has(roleRaw as UserRole)
        ? (roleRaw as UserRole)
        : 'student';
    const usernameRaw = asCleanString(req.body?.username, 32);
    const emailRaw = asCleanString(req.body?.email, 160).toLowerCase();
    const customPassword = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    const grade =
      role === 'admin'
        ? 'Администратор'
        : role === 'teacher'
          ? 'Мұғалім'
          : asCleanString(req.body?.grade, 40) || '7 сынып';
    const school = asCleanString(req.body?.school, 140) || 'Жалпы білім беретін мектеп';

    if (name.length < 2) {
      res.status(400).json({ error: 'Аты-жөнін толық енгізіңіз (кемінде 2 таңба).' });
      return;
    }

    let resolvedUsername: string | undefined;
    if (usernameRaw.length > 0) {
      const slug = transliterateToSlug(usernameRaw);
      if (slug.length < 3) {
        res.status(400).json({ error: 'Логин кемінде 3 латын әрпінен немесе саннан тұруы керек.' });
        return;
      }
      if (db.findUserByUsername(slug) || db.findUserByEmail(slug)) {
        res.status(409).json({ error: 'Бұл логин бос емес.' });
        return;
      }
      resolvedUsername = slug;
    }

    if (emailRaw.length > 0) {
      if (!isValidEmail(emailRaw)) {
        res.status(400).json({ error: 'Дұрыс email мекенжайын енгізіңіз.' });
        return;
      }
      if (db.findUserByEmail(emailRaw)) {
        res.status(409).json({ error: 'Бұл email бұрын тіркелген.' });
        return;
      }
    }

    const password = customPassword.length > 0 ? customPassword : generateReadablePassword();
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Құпиясөз кемінде 6 таңбадан тұруы керек.' });
      return;
    }

    const created = db.createUser({
      name,
      username: resolvedUsername,
      email: emailRaw || undefined,
      password,
      role,
      grade,
      gradeCategory: role === 'student' ? deriveGradeCategoryFromText(grade) : 'all',
      school,
    });

    const credentials: IssuedUserCredential = {
      id: created.id,
      name: created.name,
      role: created.role,
      username: created.username ?? '',
      email: created.email,
      password,
    };

    res.status(201).json({ user: buildAdminUserRow(created), credentials });
  });

  app.post('/api/admin/users/bulk', requireAdmin, (req: AuthedRequest, res) => {
    const role: 'student' | 'teacher' = req.body?.role === 'teacher' ? 'teacher' : 'student';
    const rawEntries = Array.isArray(req.body?.entries) ? req.body.entries : [];
    const defaultSchool = asCleanString(req.body?.defaultSchool, 140) || 'Жалпы білім беретін мектеп';
    const defaultGrade = asCleanString(req.body?.defaultGrade, 40) || '7 сынып';

    if (rawEntries.length === 0) {
      res.status(400).json({ error: 'Қосатын тізім бос.' });
      return;
    }
    if (rawEntries.length > 200) {
      res.status(400).json({ error: 'Бір ретте ең көбі 200 жазба енгізуге болады.' });
      return;
    }

    const credentials: IssuedUserCredential[] = [];
    const skipped: { line: string; reason: string }[] = [];

    for (const entry of rawEntries) {
      const obj = typeof entry === 'object' && entry !== null ? (entry as Record<string, unknown>) : {};
      const name = asCleanString(obj.name, 100);
      if (name.length < 2) {
        skipped.push({ line: name || '(бос жол)', reason: 'Аты-жөні тым қысқа' });
        continue;
      }

      const emailRaw = asCleanString(obj.email, 160).toLowerCase();
      if (emailRaw.length > 0) {
        if (!isValidEmail(emailRaw)) {
          skipped.push({ line: name, reason: `Email қате: ${emailRaw}` });
          continue;
        }
        if (db.findUserByEmail(emailRaw)) {
          skipped.push({ line: name, reason: `Email бұрын тіркелген: ${emailRaw}` });
          continue;
        }
      }

      const usernameRaw = asCleanString(obj.username, 32);
      let resolvedUsername: string | undefined;
      if (usernameRaw.length > 0) {
        const slug = transliterateToSlug(usernameRaw);
        if (slug.length >= 3 && !db.findUserByUsername(slug) && !db.findUserByEmail(slug)) {
          resolvedUsername = slug;
        }
      }

      const grade =
        role === 'teacher'
          ? 'Мұғалім'
          : asCleanString(obj.grade, 40) || defaultGrade;
      const school = asCleanString(obj.school, 140) || defaultSchool;
      const finalUsername = resolvedUsername ?? db.generateUniqueUsername(name, role === 'student' ? grade : undefined);
      const plainPassword = generateReadablePassword(8);

      const created = db.createUser({
        name,
        username: finalUsername,
        email: emailRaw || undefined,
        password: plainPassword,
        role,
        grade,
        gradeCategory: role === 'student' ? deriveGradeCategoryFromText(grade) : 'all',
        school,
      });

      credentials.push({
        id: created.id,
        name: created.name,
        role: created.role,
        username: created.username ?? finalUsername,
        email: created.email,
        password: plainPassword,
      });
    }

    if (credentials.length === 0) {
      res.status(400).json({
        error: skipped.length > 0 ? 'Бірде-бір жарамды жаңа жазба қосылмады.' : 'Тізімде жарамды есімдер табылмады.',
        skipped,
      });
      return;
    }

    res.status(201).json({
      createdCount: credentials.length,
      skipped,
      credentials,
    });
  });

  app.patch('/api/admin/users/:id', requireAdmin, (req: AuthedRequest, res) => {
    const user = db.findUserById(req.params.id);
    if (!user) {
      res.status(404).json({ error: 'Пайдаланушы табылмады.' });
      return;
    }

    if (typeof req.body?.name === 'string') {
      const cleanName = asCleanString(req.body.name, 100);
      if (cleanName.length < 2) {
        res.status(400).json({ error: 'Аты-жөні кемінде 2 таңбадан тұруы керек.' });
        return;
      }
      user.name = cleanName;
    }

    if (typeof req.body?.role === 'string' && VALID_ROLES.has(req.body.role as UserRole)) {
      const nextRole = req.body.role as UserRole;
      if (user.id === req.authUser!.id && nextRole !== 'admin') {
        res.status(400).json({ error: 'Өзіңіздің админ құқығыңызды алып тастай алмайсыз.' });
        return;
      }
      user.role = nextRole;
      if (nextRole !== 'student') {
        user.grade = nextRole === 'admin' ? 'Администратор' : 'Мұғалім';
        user.gradeCategory = 'all';
      }
    }

    if (typeof req.body?.username === 'string' && req.body.username.trim().length > 0) {
      const slug = transliterateToSlug(asCleanString(req.body.username, 32));
      if (slug.length < 3) {
        res.status(400).json({ error: 'Логин кемінде 3 латын әрпінен немесе саннан тұруы керек.' });
        return;
      }
      const existing = db.findUserByUsername(slug);
      if (existing && existing.id !== user.id) {
        res.status(409).json({ error: 'Бұл логин басқа аккаунтқа тиесілі.' });
        return;
      }
      user.username = slug;
    }

    if (typeof req.body?.email === 'string' && req.body.email.trim().length > 0) {
      const cleanEmail = asCleanString(req.body.email, 160).toLowerCase();
      if (!isValidEmail(cleanEmail)) {
        res.status(400).json({ error: 'Дұрыс email мекенжайын енгізіңіз.' });
        return;
      }
      const existing = db.findUserByEmail(cleanEmail);
      if (existing && existing.id !== user.id) {
        res.status(409).json({ error: 'Бұл email басқа аккаунтқа тиесілі.' });
        return;
      }
      user.email = cleanEmail;
    }

    if (user.role === 'student' && typeof req.body?.grade === 'string') {
      const cleanGrade = asCleanString(req.body.grade, 40) || '7 сынып';
      user.grade = cleanGrade;
      user.gradeCategory = deriveGradeCategoryFromText(cleanGrade);
    }

    if (typeof req.body?.school === 'string') {
      user.school = asCleanString(req.body.school, 140) || 'Жалпы білім беретін мектеп';
    }

    db.save();
    res.json({ user: buildAdminUserRow(user) });
  });

  app.patch('/api/admin/users/:id/password', requireAdmin, (req, res) => {
    const user = db.findUserById(req.params.id);
    if (!user) {
      res.status(404).json({ error: 'Пайдаланушы табылмады.' });
      return;
    }
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    const newPassword = rawPassword.length > 0 ? rawPassword : generateReadablePassword();
    if (newPassword.length < 6 || newPassword.length > 128) {
      res.status(400).json({ error: 'Құпиясөз кемінде 6 таңбадан тұруы керек.' });
      return;
    }

    const { hash, salt } = hashPassword(newPassword);
    user.passwordHash = hash;
    user.salt = salt;
    destroyUserSessions(user.id);
    db.save();

    const credentials: IssuedUserCredential = {
      id: user.id,
      name: user.name,
      role: user.role,
      username: user.username ?? '',
      email: user.email,
      password: newPassword,
    };
    res.json({ credentials });
  });

  app.delete('/api/admin/users/:id', requireAdmin, (req: AuthedRequest, res) => {
    const targetId = req.params.id;
    if (targetId === req.authUser!.id) {
      res.status(400).json({ error: 'Өзіңіздің ағымдағы админ аккаунтыңызды өшіре алмайсыз.' });
      return;
    }
    const user = db.findUserById(targetId);
    if (!user) {
      res.status(404).json({ error: 'Пайдаланушы табылмады.' });
      return;
    }

    destroyUserSessions(user.id);
    const store = db.read();
    store.submissions = store.submissions.filter((s) => s.studentId !== user.id);
    db.deleteUserById(user.id);
    res.json({ ok: true });
  });

  app.patch('/api/admin/self/credentials', requireAdmin, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const isDbPasswordMatch = verifyPassword(currentPassword, user.salt, user.passwordHash);

    if (!isDbPasswordMatch) {
      res.status(401).json({ error: 'Қазіргі құпиясөз қате.' });
      return;
    }

    if (typeof req.body?.username === 'string' && req.body.username.trim().length > 0) {
      const slug = transliterateToSlug(asCleanString(req.body.username, 32));
      if (slug.length < 3) {
        res.status(400).json({ error: 'Жаңа логин кемінде 3 латын әрпінен немесе саннан тұруы керек.' });
        return;
      }
      const existing = db.findUserByUsername(slug);
      if (existing && existing.id !== user.id) {
        res.status(409).json({ error: 'Бұл логин бос емес.' });
        return;
      }
      user.username = slug;
    }

    if (typeof req.body?.newPassword === 'string' && req.body.newPassword.trim().length > 0) {
      const np = req.body.newPassword.trim();
      if (np.length < 6 || np.length > 128) {
        res.status(400).json({ error: 'Жаңа құпиясөз кемінде 6 таңбадан тұруы керек.' });
        return;
      }
      const { hash, salt } = hashPassword(np);
      user.passwordHash = hash;
      user.salt = salt;
    }

    db.save();
    res.json({ user: sanitizeUser(user) });
  });

  app.get('/api/admin/submissions', requireAdmin, (_req, res) => {
    const store = db.read();
    const assignmentMap = new Map(store.assignments.map((a) => [a.id, a]));
    const submissions = [...store.submissions]
      .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
      .map((s) => {
        const assignment = assignmentMap.get(s.assignmentId);
        return {
          ...s,
          assignmentTitle: assignment?.title ?? s.assignmentTitle ?? 'Тапсырма',
          maxPoints: assignment?.maxPoints ?? s.maxPoints ?? 100,
        };
      });
    res.json({ submissions });
  });

  app.delete('/api/admin/submissions/:id', requireAdmin, (req, res) => {
    const store = db.read();
    const idx = store.submissions.findIndex((s) => s.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Жіберілген жұмыс табылмады.' });
      return;
    }
    store.submissions.splice(idx, 1);
    db.save();
    res.json({ ok: true });
  });

  // Unknown API route handler
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API бағыты табылмады.' });
  });

  // Frontend middleware / static production serving
  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(process.cwd(), 'dist');

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get(/^(?!\/api(?:\/|$)).*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  // Error handler
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Server error:', err);
    res.status(500).json({ error: 'Серверлік қате орын алды.' });
  });

  return app;
}

const PORT = Number(process.env.PORT) || 3000;
createApp()
  .then((app) => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`RoboBilim server running on http://0.0.0.0:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
