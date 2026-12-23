import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type {
  Announcement,
  Assignment,
  AssignmentSubmission,
  AuthUser,
  Course,
  GradeCategory,
  ProjectWork,
  UserRole,
} from '../src/types/index.ts';
import {
  SEED_ANNOUNCEMENTS,
  SEED_ASSIGNMENTS,
  SEED_COURSES,
  SEED_PROJECTS,
} from './seedData.ts';

export interface StoredUser extends AuthUser {
  passwordHash: string;
  salt: string;
}

export interface DatabaseSchema {
  users: StoredUser[];
  courses: Course[];
  projects: ProjectWork[];
  assignments: Assignment[];
  submissions: AssignmentSubmission[];
  announcements: Announcement[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.resolve(DATA_DIR, 'robobilim_db.json');

function ensureSafeDbPath(targetPath: string): string {
  const resolved = path.resolve(targetPath);
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Unsafe database file path');
  }
  return resolved;
}

export function hashPassword(password: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash: derived, salt };
}

export function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHash, 'hex');
  if (derivedBuf.length !== expectedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(derivedBuf, expectedBuf);
}

export function safeCompareText(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export function sanitizeUser(user: StoredUser): AuthUser {
  return {
    id: user.id,
    name: user.name,
    username: user.username,
    email: user.email,
    role: user.role,
    grade: user.grade,
    gradeCategory: user.gradeCategory,
    school: user.school,
    xp: user.xp,
    completedLessons: user.completedLessons,
    completedCourses: user.completedCourses,
    likedProjects: user.likedProjects,
    createdAt: user.createdAt,
  };
}

const CYRILLIC_MAP: Record<string, string> = {
  а: 'a', ә: 'a', б: 'b', в: 'v', г: 'g', ғ: 'g', д: 'd', е: 'e', ё: 'e',
  ж: 'zh', з: 'z', и: 'i', й: 'i', к: 'k', қ: 'q', л: 'l', м: 'm', н: 'n',
  ң: 'n', о: 'o', ө: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ұ: 'u',
  ү: 'u', ф: 'f', х: 'h', һ: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sh',
  ъ: '', ы: 'y', і: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya',
};

export function transliterateToSlug(text: string): string {
  const lower = text.trim().toLowerCase();
  let out = '';
  for (const ch of lower) {
    if (CYRILLIC_MAP[ch] !== undefined) {
      out += CYRILLIC_MAP[ch];
    } else if (/[a-z0-9]/.test(ch)) {
      out += ch;
    } else if (ch === ' ' || ch === '-' || ch === '_' || ch === '.') {
      out += '.';
    }
  }
  return out
    .replace(/\.{2,}/g, '.')
    .replace(/^\.+|\.+$/g, '')
    .slice(0, 24);
}

export function generateReadablePassword(length = 8): string {
  // Excludes ambiguous chars (0, O, 1, l, I) for easy student typing
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += alphabet[crypto.randomInt(0, alphabet.length)];
  }
  return result;
}

function createInitialDb(): DatabaseSchema {
  return {
    users: [],
    courses: SEED_COURSES,
    projects: SEED_PROJECTS,
    assignments: SEED_ASSIGNMENTS,
    submissions: [],
    announcements: SEED_ANNOUNCEMENTS,
  };
}

class JsonStore {
  private data: DatabaseSchema;

  constructor() {
    this.data = this.load();
  }

  private load(): DatabaseSchema {
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const safeFile = ensureSafeDbPath(DB_FILE);
      if (fs.existsSync(safeFile)) {
        const raw = fs.readFileSync(safeFile, 'utf8');
        const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
        const loaded: DatabaseSchema = {
          users: Array.isArray(parsed.users) ? parsed.users : [],
          courses: Array.isArray(parsed.courses) && parsed.courses.length > 0 ? parsed.courses : SEED_COURSES,
          projects: Array.isArray(parsed.projects) ? parsed.projects : SEED_PROJECTS,
          assignments: Array.isArray(parsed.assignments) ? parsed.assignments : SEED_ASSIGNMENTS,
          submissions: Array.isArray(parsed.submissions) ? parsed.submissions : [],
          announcements: Array.isArray(parsed.announcements) ? parsed.announcements : SEED_ANNOUNCEMENTS,
        };
        const existingIds = new Set(loaded.assignments.map((a) => a.id));
        const missingSeeds = SEED_ASSIGNMENTS.filter((a) => !existingIds.has(a.id));
        if (missingSeeds.length > 0) {
          loaded.assignments = [...missingSeeds, ...loaded.assignments];
          this.persist(loaded);
        }
        return loaded;
      }
    } catch (err) {
      console.error('Failed to load database file, initializing fresh store:', err);
    }

    const fresh = createInitialDb();
    this.persist(fresh);
    return fresh;
  }

  private persist(snapshot: DatabaseSchema): void {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const safeFile = ensureSafeDbPath(DB_FILE);
    const tmpFile = ensureSafeDbPath(path.join(DATA_DIR, `robobilim_db.${process.pid}.tmp`));
    fs.writeFileSync(tmpFile, JSON.stringify(snapshot, null, 2), 'utf8');
    fs.renameSync(tmpFile, safeFile);
  }

  read(): DatabaseSchema {
    return this.data;
  }

  save(): void {
    this.persist(this.data);
  }

  hasTeacherAccount(): boolean {
    return this.data.users.some((u) => u.role === 'teacher');
  }

  hasAdminAccount(): boolean {
    return this.data.users.some((u) => u.role === 'admin');
  }

  findUserByEmail(email: string): StoredUser | undefined {
    const normalized = email.trim().toLowerCase();
    return this.data.users.find((u) => u.email.toLowerCase() === normalized);
  }

  findUserByUsername(username: string): StoredUser | undefined {
    const normalized = username.trim().toLowerCase();
    return this.data.users.find((u) => (u.username ?? '').toLowerCase() === normalized);
  }

  findUserByIdentifier(identifier: string): StoredUser | undefined {
    const normalized = identifier.trim().toLowerCase();
    return this.data.users.find(
      (u) =>
        u.email.toLowerCase() === normalized ||
        (u.username && u.username.toLowerCase() === normalized),
    );
  }

  generateUniqueUsername(fullName: string, gradeText?: string, preferred?: string): string {
    const rawBase = preferred ? transliterateToSlug(preferred) : transliterateToSlug(fullName);
    const gradeDigits = (gradeText ?? '').replace(/[^0-9a-zа-яәғқңөұүһі]/gi, '');
    const gradeSlug = transliterateToSlug(gradeDigits).slice(0, 4);
    const base = rawBase.length >= 3
      ? `${rawBase}${!preferred && gradeSlug ? `.${gradeSlug}` : ''}`
      : `oqushy${gradeSlug || ''}`;

    const cleanBase = base.slice(0, 28);
    if (!this.findUserByUsername(cleanBase)) {
      return cleanBase;
    }
    for (let i = 2; i < 1000; i++) {
      const candidate = `${cleanBase}.${i}`;
      if (!this.findUserByUsername(candidate)) {
        return candidate;
      }
    }
    return `${cleanBase}.${crypto.randomInt(1000, 9999)}`;
  }

  findUserById(id: string): StoredUser | undefined {
    return this.data.users.find((u) => u.id === id);
  }

  createUser(params: {
    name: string;
    email?: string;
    username?: string;
    password: string;
    role: UserRole;
    grade?: string;
    gradeCategory?: GradeCategory;
    school?: string;
  }): StoredUser {
    const { hash, salt } = hashPassword(params.password);
    const gradeClean =
      params.grade?.trim() ||
      (params.role === 'admin'
        ? 'Администратор'
        : params.role === 'teacher'
          ? 'Мұғалім'
          : '7 сынып');
    const resolvedUsername =
      params.username?.trim().toLowerCase() ||
      this.generateUniqueUsername(
        params.name,
        params.role === 'student' ? gradeClean : undefined,
      );
    const domain =
      params.role === 'admin'
        ? 'admin.robobilim.local'
        : params.role === 'teacher'
          ? 'teacher.robobilim.local'
          : 'student.robobilim.local';
    const resolvedEmail =
      params.email && params.email.trim().length > 0
        ? params.email.trim().toLowerCase()
        : `${resolvedUsername}@${domain}`;

    const user: StoredUser = {
      id: `usr-${crypto.randomUUID()}`,
      name: params.name.trim(),
      username: resolvedUsername,
      email: resolvedEmail,
      passwordHash: hash,
      salt,
      role: params.role,
      grade: gradeClean,
      gradeCategory: params.gradeCategory ?? (params.role === 'student' ? 'grade_7_8' : 'all'),
      school: params.school?.trim() || 'Жалпы білім беретін мектеп',
      xp: params.role === 'student' ? 50 : 0,
      completedLessons: [],
      completedCourses: [],
      likedProjects: [],
      createdAt: new Date().toISOString(),
    };
    this.data.users.push(user);
    this.save();
    return user;
  }

  deleteUserById(id: string): boolean {
    const idx = this.data.users.findIndex((u) => u.id === id);
    if (idx === -1) return false;
    this.data.users.splice(idx, 1);
    this.save();
    return true;
  }
}

export const db = new JsonStore();

interface SessionEntry {
  userId: string;
  expiresAt: number;
}

const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
const sessions = new Map<string, SessionEntry>();

export function createSession(userId: string): string {
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, {
    userId,
    expiresAt: Date.now() + SESSION_TTL_MS,
  });
  return token;
}

export function getSessionUser(token: string | undefined): StoredUser | null {
  if (!token) return null;
  const entry = sessions.get(token);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    sessions.delete(token);
    return null;
  }
  const user = db.findUserById(entry.userId);
  if (!user) {
    sessions.delete(token);
    return null;
  }
  return user;
}

export function destroySession(token: string | undefined): void {
  if (token) {
    sessions.delete(token);
  }
}

export function destroyUserSessions(userId: string): void {
  for (const [token, entry] of sessions.entries()) {
    if (entry.userId === userId) {
      sessions.delete(token);
    }
  }
}

export function destroyOtherUserSessions(userId: string, keepToken: string | undefined): void {
  for (const [token, entry] of sessions.entries()) {
    if (entry.userId === userId && token !== keepToken) {
      sessions.delete(token);
    }
  }
}
