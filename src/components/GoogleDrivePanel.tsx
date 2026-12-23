import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Folder,
  File as FileIcon,
  Upload,
  FolderPlus,
  Search,
  RefreshCw,
  Download,
  ExternalLink,
  Trash2,
  Pencil,
  LogOut,
  ChevronRight,
  AlertCircle,
  HardDrive,
  X,
  Check,
} from 'lucide-react';
import {
  createDriveFolder,
  deleteDriveFile,
  downloadDriveFile,
  DriveAuthError,
  initDriveAuth,
  isFolder,
  isSafeHttpsUrl,
  listDriveFiles,
  renameDriveFile,
  signInWithGoogleDrive,
  signOutGoogleDrive,
  uploadDriveFile,
  type DriveFile,
} from '../services/googleDrive';

interface GoogleDrivePanelProps {
  theme?: 'light' | 'dark';
  heading?: string;
  description?: string;
}

interface BreadcrumbItem {
  id: string;
  name: string;
}

function formatBytes(raw?: string): string {
  if (!raw) return '—';
  const bytes = Number(raw);
  if (!Number.isFinite(bytes) || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} Б`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} КБ`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} МБ`;
}

function formatModifiedDate(iso?: string): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('kk-KZ', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function GoogleSignInButton({
  onClick,
  disabled,
  label,
}: {
  onClick: () => void;
  disabled?: boolean;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex items-center justify-center gap-3 px-5 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-sm font-semibold shadow-sm transition-colors disabled:opacity-60 cursor-pointer"
    >
      <svg
        version="1.1"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 48 48"
        className="w-5 h-5 shrink-0"
        aria-hidden="true"
      >
        <path
          fill="#EA4335"
          d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
        />
        <path
          fill="#4285F4"
          d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
        />
        <path
          fill="#FBBC05"
          d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
        />
        <path
          fill="#34A853"
          d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
        />
      </svg>
      <span>{label}</span>
    </button>
  );
}

export const GoogleDrivePanel: React.FC<GoogleDrivePanelProps> = ({
  theme = 'dark',
  heading = 'Google Drive',
  description = 'Оқу материалдары, EV3/Arduino жобалары және файлдарды тікелей Google Drive-тан басқарыңыз.',
}) => {
  const isLight = theme === 'light';
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbItem[]>([
    { id: 'root', name: 'Менің Drive-ым' },
  ]);
  const [searchInput, setSearchInput] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [files, setFiles] = useState<DriveFile[]>([]);
  const [nextPageToken, setNextPageToken] = useState<string | undefined>(undefined);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState(false);

  // Modals (explicit confirmation required for all mutating/destructive operations)
  const [showNewFolder, setShowNewFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [renameTarget, setRenameTarget] = useState<DriveFile | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<DriveFile | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const currentFolderId = breadcrumbs[breadcrumbs.length - 1]?.id ?? 'root';

  const showNotice = useCallback((msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice((cur) => (cur === msg ? null : cur)), 3200);
  }, []);

  useEffect(() => {
    const unsubscribe = initDriveAuth(
      (signedInUser, token) => {
        setGoogleUser(signedInUser);
        setAccessToken(token);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
      },
      () => {
        setGoogleUser(null);
        setAccessToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      },
    );
    return unsubscribe;
  }, []);

  const handleAuthError = useCallback((err: unknown) => {
    if (err instanceof DriveAuthError) {
      setGoogleUser(null);
      setAccessToken(null);
      setNeedsAuth(true);
      setAuthNotice(err.message);
      return true;
    }
    return false;
  }, []);

  const fetchFiles = useCallback(
    async (opts?: { folderId?: string; search?: string; pageToken?: string; append?: boolean }) => {
      if (!accessToken) return;
      setLoadingFiles(true);
      setError(null);
      try {
        const res = await listDriveFiles(accessToken, {
          folderId: opts?.folderId ?? currentFolderId,
          search: opts?.search ?? activeSearch,
          pageToken: opts?.pageToken,
        });
        setFiles((prev) => (opts?.append ? [...prev, ...res.files] : res.files));
        setNextPageToken(res.nextPageToken);
      } catch (err) {
        if (!handleAuthError(err)) {
          setError(err instanceof Error ? err.message : 'Файлдарды жүктеу сәтсіз болды.');
        }
      } finally {
        setLoadingFiles(false);
      }
    },
    [accessToken, currentFolderId, activeSearch, handleAuthError],
  );

  useEffect(() => {
    if (accessToken && !needsAuth) {
      void fetchFiles({ folderId: currentFolderId, search: activeSearch });
    }
  }, [accessToken, needsAuth, currentFolderId, activeSearch, fetchFiles]);

  const handleSignIn = async () => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    setError(null);
    try {
      const result = await signInWithGoogleDrive();
      setGoogleUser(result.user);
      setAccessToken(result.accessToken);
      setNeedsAuth(false);
    } catch {
      setAuthNotice(
        'Google арқылы кіру тоқтатылды немесе блокталды. Қалқымалы терезелерге рұқсат беріп, қайталап көріңіз.',
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOutGoogleDrive();
    setGoogleUser(null);
    setAccessToken(null);
    setFiles([]);
    setBreadcrumbs([{ id: 'root', name: 'Менің Drive-ым' }]);
    setSearchInput('');
    setActiveSearch('');
    setNeedsAuth(true);
  };

  const handleOpenFolder = (folder: DriveFile) => {
    setActiveSearch('');
    setSearchInput('');
    setBreadcrumbs((prev) => [...prev, { id: folder.id, name: folder.name }]);
  };

  const handleBreadcrumbClick = (index: number) => {
    setActiveSearch('');
    setSearchInput('');
    setBreadcrumbs((prev) => prev.slice(0, index + 1));
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveSearch(searchInput.trim());
  };

  const handleUploadChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = '';
    if (!accessToken || selectedFiles.length === 0) return;
    setBusyAction(true);
    setError(null);
    try {
      for (const f of selectedFiles) {
        await uploadDriveFile(accessToken, f, currentFolderId);
      }
      showNotice(`${selectedFiles.length} файл Google Drive-қа жүктелді.`);
      await fetchFiles();
    } catch (err) {
      if (!handleAuthError(err)) {
        setError(err instanceof Error ? err.message : 'Файл жүктеу сәтсіз болды.');
      }
    } finally {
      setBusyAction(false);
    }
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken || !newFolderName.trim()) return;
    setBusyAction(true);
    setError(null);
    try {
      await createDriveFolder(accessToken, newFolderName.trim(), currentFolderId);
      setShowNewFolder(false);
      setNewFolderName('');
      showNotice('Жаңа бума құрылды.');
      await fetchFiles();
    } catch (err) {
      if (!handleAuthError(err)) {
        setError(err instanceof Error ? err.message : 'Бума құру сәтсіз болды.');
      }
    } finally {
      setBusyAction(false);
    }
  };

  const handleConfirmRename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken || !renameTarget || !renameDraft.trim()) return;
    setBusyAction(true);
    setError(null);
    try {
      await renameDriveFile(accessToken, renameTarget.id, renameDraft.trim());
      setRenameTarget(null);
      setRenameDraft('');
      showNotice('Файл атауы өзгертілді.');
      await fetchFiles();
    } catch (err) {
      if (!handleAuthError(err)) {
        setError(err instanceof Error ? err.message : 'Атауды өзгерту сәтсіз болды.');
      }
    } finally {
      setBusyAction(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!accessToken || !deleteTarget) return;
    setBusyAction(true);
    setError(null);
    try {
      await deleteDriveFile(accessToken, deleteTarget.id);
      setDeleteTarget(null);
      showNotice('Файл Google Drive-тан өшірілді.');
      await fetchFiles();
    } catch (err) {
      if (!handleAuthError(err)) {
        setError(err instanceof Error ? err.message : 'Файлды өшіру сәтсіз болды.');
      }
    } finally {
      setBusyAction(false);
    }
  };

  const handleDownload = async (file: DriveFile) => {
    if (!accessToken) return;
    setError(null);
    try {
      await downloadDriveFile(accessToken, file);
    } catch (err) {
      if (!handleAuthError(err)) {
        setError(err instanceof Error ? err.message : 'Файлды жүктеу мүмкін болмады.');
      }
    }
  };

  // Theme tokens
  const cardBg = isLight
    ? 'bg-white border-slate-200/90 text-slate-900'
    : 'bg-slate-900/90 border-slate-800 text-slate-100';
  const titleColor = isLight ? 'text-slate-900' : 'text-white';
  const mutedText = isLight ? 'text-slate-500' : 'text-slate-400';
  const inputBg = isLight
    ? 'bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-slate-900'
    : 'bg-slate-950 border-slate-700 text-white placeholder-slate-500 focus:border-indigo-500';
  const tableHeadBg = isLight
    ? 'bg-slate-50 border-slate-200 text-slate-600'
    : 'bg-slate-950 border-slate-800 text-slate-400';
  const dividerClass = isLight ? 'divide-slate-100' : 'divide-slate-800/80';
  const rowHover = isLight ? 'hover:bg-slate-50' : 'hover:bg-slate-800/40';
  const secondaryBtn = isLight
    ? 'bg-white hover:bg-slate-50 border border-slate-200 text-slate-700'
    : 'bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200';
  const modalBg = isLight
    ? 'bg-white border-slate-200 text-slate-900'
    : 'bg-[#0f172a] border-slate-700 text-white';

  if (isCheckingAuth) {
    return (
      <div className={`border rounded-2xl p-12 text-center ${cardBg}`}>
        <RefreshCw className={`w-6 h-6 animate-spin mx-auto mb-3 ${mutedText}`} />
        <div className={`text-sm font-medium ${mutedText}`}>Google Drive күйі тексерілуде...</div>
      </div>
    );
  }

  if (needsAuth) {
    return (
      <div className={`border rounded-2xl p-8 sm:p-12 text-center space-y-5 ${cardBg}`}>
        <div
          className={`w-14 h-14 rounded-2xl mx-auto flex items-center justify-center ${
            isLight
              ? 'bg-blue-50 text-blue-600 border border-blue-200/80'
              : 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/35'
          }`}
        >
          <HardDrive className="w-7 h-7" />
        </div>
        <div className="max-w-md mx-auto space-y-2">
          <h2 className={`text-xl font-extrabold tracking-tight ${titleColor}`}>{heading}</h2>
          <p className={`text-xs sm:text-sm leading-relaxed ${mutedText}`}>
            {description} Google Drive-тағы өз файлдарыңызды көру, жүктеу, бума құру және басқару үшін Google аккаунтыңызбен кіріңіз.
          </p>
        </div>

        {authNotice && (
          <div className="max-w-md mx-auto flex items-start gap-2 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-600 dark:text-amber-200 text-left">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{authNotice}</span>
          </div>
        )}

        <div className="pt-1">
          <GoogleSignInButton
            onClick={() => void handleSignIn()}
            disabled={isLoggingIn}
            label={isLoggingIn ? 'Кіруде...' : 'Sign in with Google'}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header & Account Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className={`text-2xl font-extrabold tracking-tight ${titleColor}`}>{heading}</h1>
          <p className={`text-xs sm:text-sm mt-1 ${mutedText}`}>
            {googleUser?.email ? `Қосылған аккаунт: ${googleUser.email}` : description}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            onChange={(e) => void handleUploadChange(e)}
            className="hidden"
          />
          <button
            type="button"
            disabled={busyAction}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-50"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{busyAction ? 'Жүктелуде...' : 'Файл жүктеу'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setNewFolderName('');
              setShowNewFolder(true);
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold ${secondaryBtn}`}
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span>Жаңа бума</span>
          </button>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold ${secondaryBtn}`}
            title="Google аккаунтынан шығу"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Шығу</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs font-medium text-emerald-500">
          <Check className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div className="flex items-start justify-between gap-2 px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => void fetchFiles()}
            className="font-semibold underline shrink-0"
          >
            Қайталау
          </button>
        </div>
      )}

      {/* Search & Breadcrumbs */}
      <div className={`border rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${cardBg}`}>
        <div className="flex items-center flex-wrap gap-1 text-xs min-w-0">
          {breadcrumbs.map((crumb, idx) => (
            <React.Fragment key={`${crumb.id}-${idx}`}>
              {idx > 0 && <ChevronRight className={`w-3.5 h-3.5 shrink-0 ${mutedText}`} />}
              <button
                type="button"
                onClick={() => handleBreadcrumbClick(idx)}
                className={`px-2 py-1 rounded-lg font-semibold truncate max-w-[160px] transition-colors ${
                  idx === breadcrumbs.length - 1
                    ? titleColor
                    : `${mutedText} hover:underline`
                }`}
              >
                {crumb.name}
              </button>
            </React.Fragment>
          ))}
        </div>

        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 shrink-0">
          <div className="relative">
            <Search className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 ${mutedText}`} />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Файл іздеу..."
              className={`border rounded-xl pl-8 pr-3 py-1.5 text-xs focus:outline-none w-48 sm:w-56 ${inputBg}`}
            />
          </div>
          <button
            type="button"
            onClick={() => void fetchFiles()}
            className={`p-2 rounded-xl ${secondaryBtn}`}
            title="Жаңарту"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingFiles ? 'animate-spin' : ''}`} />
          </button>
        </form>
      </div>

      {/* File Table */}
      <div className={`border rounded-2xl overflow-hidden ${cardBg}`}>
        {loadingFiles && files.length === 0 ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className={`h-10 rounded-xl animate-pulse ${isLight ? 'bg-slate-100' : 'bg-slate-800/60'}`}
              />
            ))}
          </div>
        ) : files.length === 0 ? (
          <div className="py-14 px-4 text-center space-y-2">
            <Folder className={`w-9 h-9 mx-auto ${mutedText}`} />
            <div className={`text-sm font-semibold ${titleColor}`}>
              {activeSearch ? 'Іздеу бойынша файл табылмады' : 'Бұл бума бос'}
            </div>
            <p className={`text-xs ${mutedText}`}>
              {activeSearch
                ? 'Басқа сөзбен іздеп көріңіз немесе іздеуді тазалаңыз.'
                : '«Файл жүктеу» немесе «Жаңа бума» батырмасы арқылы материал қоса аласыз.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className={`border-b font-semibold ${tableHeadBg}`}>
                <tr>
                  <th className="px-4 py-3">Атауы</th>
                  <th className="px-4 py-3 whitespace-nowrap">Өлшемі</th>
                  <th className="px-4 py-3 whitespace-nowrap">Жаңартылған</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">Әрекет</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${dividerClass}`}>
                {files.map((file) => {
                  const folder = isFolder(file);
                  return (
                    <tr key={file.id} className={rowHover}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {folder ? (
                            <Folder className="w-4 h-4 text-amber-500 shrink-0" />
                          ) : (
                            <FileIcon className="w-4 h-4 text-blue-500 shrink-0" />
                          )}
                          {folder ? (
                            <button
                              type="button"
                              onClick={() => handleOpenFolder(file)}
                              className={`font-semibold hover:underline truncate max-w-[300px] ${titleColor}`}
                            >
                              {file.name}
                            </button>
                          ) : (
                            <span className={`font-medium truncate max-w-[300px] ${titleColor}`}>
                              {file.name}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className={`px-4 py-3 font-mono tabular-nums whitespace-nowrap ${mutedText}`}>
                        {folder ? 'Бума' : formatBytes(file.size)}
                      </td>
                      <td className={`px-4 py-3 whitespace-nowrap ${mutedText}`}>
                        {formatModifiedDate(file.modifiedTime)}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {!folder && (
                            <button
                              type="button"
                              onClick={() => void handleDownload(file)}
                              title="Жүктеп алу"
                              className={`p-1.5 rounded-lg ${mutedText} hover:text-emerald-500`}
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {isSafeHttpsUrl(file.webViewLink) && (
                            <a
                              href={file.webViewLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Google Drive-та ашу"
                              className={`p-1.5 rounded-lg ${mutedText} hover:text-blue-500`}
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setRenameTarget(file);
                              setRenameDraft(file.name);
                            }}
                            title="Атауын өзгерту"
                            className={`p-1.5 rounded-lg ${mutedText} hover:text-amber-500`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(file)}
                            title="Өшіру"
                            className={`p-1.5 rounded-lg ${mutedText} hover:text-rose-500`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {nextPageToken && (
          <div className={`px-4 py-3 border-t text-center ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
            <button
              type="button"
              disabled={loadingFiles}
              onClick={() => void fetchFiles({ pageToken: nextPageToken, append: true })}
              className={`px-4 py-1.5 rounded-xl text-xs font-semibold ${secondaryBtn}`}
            >
              {loadingFiles ? 'Жүктелуде...' : 'Тағы жүктеу'}
            </button>
          </div>
        )}
      </div>

      {/* Modal: Create Folder */}
      {showNewFolder && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className={`border rounded-2xl w-full max-w-md p-6 space-y-4 shadow-xl ${modalBg}`}>
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Жаңа бума құру</h3>
              <button type="button" onClick={() => setShowNewFolder(false)} className={mutedText}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateFolder} className="space-y-4">
              <input
                type="text"
                required
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="Мысалы: 8в робототехника жобалары"
                className={`w-full border rounded-xl px-3.5 py-2.5 text-sm focus:outline-none ${inputBg}`}
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewFolder(false)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold ${secondaryBtn}`}
                >
                  Бас тарту
                </button>
                <button
                  type="submit"
                  disabled={busyAction}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-50"
                >
                  {busyAction ? 'Құрылуда...' : 'Құру'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Confirm Rename (Explicit Confirmation) */}
      {renameTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className={`border rounded-2xl w-full max-w-md p-6 space-y-4 shadow-xl ${modalBg}`}>
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Атауын өзгертуді растау</h3>
              <button type="button" onClick={() => setRenameTarget(null)} className={mutedText}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className={`text-xs ${mutedText}`}>
              «{renameTarget.name}» {isFolder(renameTarget) ? 'бумасының' : 'файлының'} атауын Google Drive-та өзгертуді растайсыз ба?
            </p>
            <form onSubmit={handleConfirmRename} className="space-y-4">
              <input
                type="text"
                required
                value={renameDraft}
                onChange={(e) => setRenameDraft(e.target.value)}
                className={`w-full border rounded-xl px-3.5 py-2.5 text-sm focus:outline-none ${inputBg}`}
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRenameTarget(null)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold ${secondaryBtn}`}
                >
                  Бас тарту
                </button>
                <button
                  type="submit"
                  disabled={busyAction}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-50"
                >
                  {busyAction ? 'Сақталуда...' : 'Растау және сақтау'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Confirm Delete (Mandatory Confirmation for Destructive Operations) */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className={`border rounded-2xl w-full max-w-md p-6 space-y-4 shadow-xl ${modalBg}`}>
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Өшіруді растау</h3>
              <button type="button" onClick={() => setDeleteTarget(null)} className={mutedText}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className={`text-xs leading-relaxed ${mutedText}`}>
              <strong className={titleColor}>«{deleteTarget.name}»</strong>{' '}
              {isFolder(deleteTarget) ? 'бумасын' : 'файлын'} Google Drive-тан біржола өшіруді растайсыз ба? Бұл әрекетті кері қайтару мүмкін емес.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold ${secondaryBtn}`}
              >
                Бас тарту
              </button>
              <button
                type="button"
                disabled={busyAction}
                onClick={() => void handleConfirmDelete()}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold disabled:opacity-50"
              >
                {busyAction ? 'Өшірілуде...' : 'Растау және өшіру'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
