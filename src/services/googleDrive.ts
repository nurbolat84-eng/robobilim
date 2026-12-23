import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const DRIVE_SCOPES = [
  'https://www.googleapis.com/auth/drive',
  'https://www.googleapis.com/auth/drive.activity',
  'https://www.googleapis.com/auth/drive.activity.readonly',
  'https://www.googleapis.com/auth/drive.appdata',
  'https://www.googleapis.com/auth/drive.apps.readonly',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.install',
  'https://www.googleapis.com/auth/drive.meet.readonly',
  'https://www.googleapis.com/auth/drive.metadata',
  'https://www.googleapis.com/auth/drive.metadata.readonly',
  'https://www.googleapis.com/auth/drive.photos.readonly',
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/drive.scripts',
] as const;

const FOLDER_MIME = 'application/vnd.google-apps.folder';

const EXPORT_MIME_MAP: Record<string, { exportMime: string; ext: string }> = {
  'application/vnd.google-apps.document': {
    exportMime: 'application/pdf',
    ext: '.pdf',
  },
  'application/vnd.google-apps.spreadsheet': {
    exportMime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ext: '.xlsx',
  },
  'application/vnd.google-apps.presentation': {
    exportMime: 'application/pdf',
    ext: '.pdf',
  },
};

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
for (const scope of DRIVE_SCOPES) {
  provider.addScope(scope);
}

// In-memory token cache only (never stored in localStorage/sessionStorage)
let isSigningIn = false;
let cachedAccessToken: string | null = null;

export interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  webViewLink?: string;
  iconLink?: string;
  parents?: string[];
}

export class DriveAuthError extends Error {
  constructor(message = 'Google Drive сессиясы аяқталды. Қайта кіріңіз.') {
    super(message);
    this.name = 'DriveAuthError';
  }
}

export function isFolder(file: DriveFile): boolean {
  return file.mimeType === FOLDER_MIME;
}

export function isSafeHttpsUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function initDriveAuth(
  onAuthSuccess: (user: User, accessToken: string) => void,
  onAuthFailure: () => void,
): () => void {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure();
    }
  });
}

export async function signInWithGoogleDrive(): Promise<{ user: User; accessToken: string }> {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Google кіру токені алынбады. Қайталап көріңіз.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
}

export async function signOutGoogleDrive(): Promise<void> {
  await signOut(auth);
  cachedAccessToken = null;
}

export function getCachedDriveToken(): string | null {
  return cachedAccessToken;
}

function clearCachedToken(): void {
  cachedAccessToken = null;
}

function escapeDriveQueryValue(raw: string): string {
  return raw.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

async function driveFetch(path: string, accessToken: string, init: RequestInit = {}): Promise<Response> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${accessToken}`,
    ...((init.headers as Record<string, string> | undefined) ?? {}),
  };

  const res = await fetch(path, { ...init, headers });
  if (res.status === 401) {
    clearCachedToken();
    throw new DriveAuthError();
  }
  if (!res.ok) {
    let message = 'Google Drive сұранысы орындалмады.';
    try {
      const data = (await res.json()) as { error?: { message?: string } };
      if (typeof data?.error?.message === 'string' && data.error.message.trim().length > 0) {
        message = data.error.message;
      }
    } catch {
      // keep fallback message
    }
    throw new Error(message);
  }
  return res;
}

export async function listDriveFiles(
  accessToken: string,
  options: { folderId?: string; search?: string; pageToken?: string; pageSize?: number } = {},
): Promise<{ files: DriveFile[]; nextPageToken?: string }> {
  const { folderId = 'root', search = '', pageToken, pageSize = 30 } = options;
  const clauses: string[] = ['trashed = false'];
  const trimmedSearch = search.trim();

  if (trimmedSearch.length > 0) {
    clauses.push(`name contains '${escapeDriveQueryValue(trimmedSearch)}'`);
  } else {
    clauses.push(`'${escapeDriveQueryValue(folderId)}' in parents`);
  }

  const params = new URLSearchParams({
    q: clauses.join(' and '),
    pageSize: String(pageSize),
    fields: 'nextPageToken,files(id,name,mimeType,size,modifiedTime,webViewLink,iconLink,parents)',
    orderBy: 'folder,modifiedTime desc',
  });
  if (pageToken) {
    params.set('pageToken', pageToken);
  }

  const res = await driveFetch(`https://www.googleapis.com/drive/v3/files?${params.toString()}`, accessToken);
  const data = (await res.json()) as { files?: DriveFile[]; nextPageToken?: string };
  return {
    files: Array.isArray(data.files) ? data.files : [],
    nextPageToken: data.nextPageToken,
  };
}

export async function createDriveFolder(
  accessToken: string,
  name: string,
  parentId = 'root',
): Promise<DriveFile> {
  const res = await driveFetch('https://www.googleapis.com/drive/v3/files?fields=id,name,mimeType,modifiedTime,webViewLink', accessToken, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: name.trim(),
      mimeType: FOLDER_MIME,
      parents: [parentId],
    }),
  });
  return (await res.json()) as DriveFile;
}

export async function uploadDriveFile(
  accessToken: string,
  file: File,
  parentId = 'root',
): Promise<DriveFile> {
  const metadata = {
    name: file.name,
    parents: [parentId],
  };

  const form = new FormData();
  form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
  form.append('file', file);

  const res = await driveFetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,size,modifiedTime,webViewLink',
    accessToken,
    {
      method: 'POST',
      body: form,
    },
  );
  return (await res.json()) as DriveFile;
}

export async function renameDriveFile(
  accessToken: string,
  fileId: string,
  newName: string,
): Promise<DriveFile> {
  const res = await driveFetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?fields=id,name,mimeType,size,modifiedTime,webViewLink`,
    accessToken,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newName.trim() }),
    },
  );
  return (await res.json()) as DriveFile;
}

export async function deleteDriveFile(accessToken: string, fileId: string): Promise<void> {
  await driveFetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`, accessToken, {
    method: 'DELETE',
  });
}

export async function downloadDriveFile(accessToken: string, file: DriveFile): Promise<void> {
  const exportConfig = EXPORT_MIME_MAP[file.mimeType];
  let url: string;
  let filename = file.name;

  if (exportConfig) {
    const params = new URLSearchParams({ mimeType: exportConfig.exportMime });
    url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}/export?${params.toString()}`;
    if (!filename.toLowerCase().endsWith(exportConfig.ext)) {
      filename += exportConfig.ext;
    }
  } else {
    url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}?alt=media`;
  }

  const res = await driveFetch(url, accessToken);
  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(objectUrl);
}
