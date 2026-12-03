import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  Check,
  ExternalLink,
  FileText,
  Film,
  Folder,
  FolderPlus,
  HardDrive,
  LogOut,
  Pencil,
  RefreshCw,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { TranslationDict } from '../i18n/translations';
import { driveClient, type DriveFileItem, type DriveFilterMode } from '../lib/driveClient';
import { GoogleSignInButton } from './GoogleSignInButton';

interface PendingDriveConfirm {
  kind: 'upload' | 'folder' | 'rename' | 'star' | 'trash';
  summaryTitle: string;
  summaryDetail: string;
  execute: () => Promise<void>;
}

interface DriveAssetsViewProps {
  t: TranslationDict;
  googleUser: FirebaseUser | null;
  accessToken: string | null;
  onGoogleLogin: () => Promise<void>;
  onGoogleLogout: () => Promise<void>;
  onNotify: (msg: string) => void;
}

function formatBytes(raw?: string): string {
  const bytes = Number(raw);
  if (!Number.isFinite(bytes) || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function safeDriveLink(url?: string): string | null {
  if (!url) return null;
  return url.startsWith('https://') ? url : null;
}

export const DriveAssetsView: React.FC<DriveAssetsViewProps> = ({
  t,
  googleUser,
  accessToken,
  onGoogleLogin,
  onGoogleLogout,
  onNotify,
}) => {
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState('');

  const [filter, setFilter] = useState<DriveFilterMode>('all');
  const [searchInput, setSearchInput] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [files, setFiles] = useState<DriveFileItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');

  const [folderModalOpen, setFolderModalOpen] = useState(false);
  const [folderName, setFolderName] = useState('');
  const [renameTarget, setRenameTarget] = useState<DriveFileItem | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const [pendingConfirm, setPendingConfirm] = useState<PendingDriveConfirm | null>(null);
  const [executingConfirm, setExecutingConfirm] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadFiles = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    setLoadError('');
    try {
      const items = await driveClient.listFiles(accessToken, {
        filter,
        search: activeSearch,
        pageSize: 30,
      });
      setFiles(items);
    } catch (err) {
      setLoadError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [accessToken, filter, activeSearch]);

  useEffect(() => {
    if (accessToken) {
      void loadFiles();
    } else {
      setFiles([]);
    }
  }, [accessToken, loadFiles]);

  const handleSignInClick = async () => {
    setAuthError('');
    setSigningIn(true);
    try {
      await onGoogleLogin();
    } catch (err) {
      setAuthError((err as Error).message);
    } finally {
      setSigningIn(false);
    }
  };

  const handleFilePicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !accessToken) return;
    setPendingConfirm({
      kind: 'upload',
      summaryTitle: t.drive.confirmUploadDesc,
      summaryDetail: `${file.name} (${formatBytes(String(file.size))})`,
      execute: async () => {
        await driveClient.uploadFile(accessToken, file);
        onNotify(t.drive.uploadedSuccess);
        await loadFiles();
      },
    });
  };


  const requestCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken || !folderName.trim()) return;
    const cleanName = folderName.trim();
    setFolderModalOpen(false);
    setPendingConfirm({
      kind: 'folder',
      summaryTitle: t.drive.confirmFolderDesc,
      summaryDetail: cleanName,
      execute: async () => {
        await driveClient.createFolder(accessToken, cleanName);
        setFolderName('');
        onNotify(t.drive.folderCreated);
        await loadFiles();
      },
    });
  };

  const requestRenameFile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken || !renameTarget || !renameValue.trim()) return;
    const target = renameTarget;
    const nextName = renameValue.trim();
    setRenameTarget(null);
    setPendingConfirm({
      kind: 'rename',
      summaryTitle: t.drive.confirmRenameDesc,
      summaryDetail: `${target.name} → ${nextName}`,
      execute: async () => {
        await driveClient.renameFile(accessToken, target.id, nextName);
        onNotify(t.drive.renamedSuccess);
        await loadFiles();
      },
    });
  };

  const requestToggleStar = (file: DriveFileItem) => {
    if (!accessToken) return;
    const nextStar = !file.starred;
    setPendingConfirm({
      kind: 'star',
      summaryTitle: t.drive.confirmStarDesc,
      summaryDetail: `${nextStar ? t.drive.star : t.drive.unstar} — ${file.name}`,
      execute: async () => {
        await driveClient.toggleStar(accessToken, file.id, nextStar);
        onNotify(t.drive.updatedSuccess);
        await loadFiles();
      },
    });
  };

  const requestTrashFile = (file: DriveFileItem) => {
    if (!accessToken) return;
    setPendingConfirm({
      kind: 'trash',
      summaryTitle: t.drive.confirmTrashDesc,
      summaryDetail: file.name,
      execute: async () => {
        await driveClient.trashFile(accessToken, file.id);
        onNotify(t.drive.trashedSuccess);
        await loadFiles();
      },
    });
  };

  const handleConfirmExecute = async () => {
    if (!pendingConfirm) return;
    setExecutingConfirm(true);
    try {
      await pendingConfirm.execute();
      setPendingConfirm(null);
    } catch (err) {
      onNotify((err as Error).message);
    } finally {
      setExecutingConfirm(false);
    }
  };

  const filterTabs: Array<{ id: DriveFilterMode; label: string }> = [
    { id: 'all', label: t.drive.filterAll },
    { id: 'videos', label: t.drive.filterVideos },
    { id: 'folders', label: t.drive.filterFolders },
    { id: 'starred', label: t.drive.filterStarred },
  ];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 pb-24 md:px-8 md:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-hairline)] pb-5">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-balance">{t.drive.title}</h1>
          <p className="mt-1.5 text-sm text-[var(--text-muted)]">{t.drive.subtitle}</p>
        </div>

        {googleUser && accessToken && (
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              onChange={handleFilePicked}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--accent-ink)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-contrast)] whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>{t.drive.uploadFile}</span>
            </button>
            <button
              type="button"
              onClick={() => setFolderModalOpen(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium hover:bg-[var(--bg-surface)] whitespace-nowrap"
            >
              <FolderPlus className="h-3.5 w-3.5" />
              <span>{t.drive.newFolder}</span>
            </button>
            <button
              type="button"
              onClick={() => void loadFiles()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium hover:bg-[var(--bg-surface)] whitespace-nowrap"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>{t.google.refresh}</span>
            </button>
            <button
              type="button"
              onClick={() => void onGoogleLogout()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] px-3 py-2 text-xs font-medium hover:bg-[var(--bg-surface)] whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{t.google.signOutGoogle}</span>
            </button>
          </div>
        )}
      </div>

      {!googleUser || !accessToken ? (
        <div className="mt-8 max-w-lg rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6">
          <div className="flex items-center gap-2.5">
            <HardDrive className="h-5 w-5" />
            <h2 className="font-display text-lg font-semibold">{t.google.googleLinkedTitle}</h2>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">{t.drive.connectPrompt}</p>
          {authError && <p className="mt-3 text-xs text-red-600 dark:text-red-400">{authError}</p>}
          <div className="mt-5">
            <GoogleSignInButton onClick={handleSignInClick} disabled={signingIn} />
          </div>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {filterTabs.map((ft) => (
                <button
                  key={ft.id}
                  type="button"
                  onClick={() => setFilter(ft.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    filter === ft.id
                      ? 'bg-[var(--accent-ink)] text-[var(--accent-contrast)]'
                      : 'border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-ink)]'
                  }`}
                >
                  {ft.label}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setActiveSearch(searchInput);
              }}
              className="flex w-full items-center gap-2 sm:w-auto sm:min-w-[280px]"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder={t.drive.searchPlaceholder}
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] py-2 pl-9 pr-3 text-xs focus:border-[var(--text-ink)] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium hover:bg-[var(--bg-surface)]"
              >
                <Search className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>

          {loadError && (
            <div className="rounded-xl border border-red-500/40 bg-[var(--bg-elevated)] px-4 py-3 text-xs text-red-600 dark:text-red-400">
              {loadError}
            </div>
          )}

          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] overflow-hidden">
            {loading ? (
              <div className="p-10 text-center text-xs text-[var(--text-muted)]">{t.common.loading}</div>
            ) : files.length === 0 ? (
              <div className="p-10 text-center text-xs text-[var(--text-muted)]">{t.drive.emptyFiles}</div>
            ) : (
              <div className="divide-y divide-[var(--border-hairline)]">
                {files.map((file) => {
                  const isFolder = file.mimeType === 'application/vnd.google-apps.folder';
                  const isVideo = file.mimeType.startsWith('video/');
                  const viewHref = safeDriveLink(file.webViewLink);
                  return (
                    <div
                      key={file.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-[var(--bg-surface)]"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                          {isFolder ? (
                            <Folder className="h-4 w-4" />
                          ) : isVideo ? (
                            <Film className="h-4 w-4" />
                          ) : (
                            <FileText className="h-4 w-4" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-medium text-sm truncate">{file.name}</div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)] font-mono-tabular">
                            <span>{formatBytes(file.size)}</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {file.modifiedTime ? new Date(file.modifiedTime).toLocaleDateString() : '—'}
                            </span>
                            {file.owners?.[0]?.displayName && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="truncate font-sans">{file.owners[0].displayName}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {viewHref && (
                          <a
                            href={viewHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium hover:border-[var(--text-ink)] whitespace-nowrap"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            <span>{t.drive.openInDrive}</span>
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setRenameTarget(file);
                            setRenameValue(file.name);
                          }}
                          aria-label={t.drive.rename}
                          className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-[var(--border-hairline)] hover:bg-[var(--bg-surface)]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => requestToggleStar(file)}
                          aria-label={file.starred ? t.drive.unstar : t.drive.star}
                          className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-[var(--border-hairline)] hover:bg-[var(--bg-surface)]"
                        >
                          <Star className={`h-3.5 w-3.5 ${file.starred ? 'fill-current' : ''}`} />
                        </button>
                        <button
                          type="button"
                          onClick={() => requestTrashFile(file)}
                          aria-label={t.drive.trash}
                          className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-[var(--border-hairline)] hover:border-red-500 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* New Folder Modal */}
      {folderModalOpen && (
        <div
          onClick={() => setFolderModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 text-[var(--text-ink)] shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold">{t.drive.newFolder}</h3>
              <button
                type="button"
                onClick={() => setFolderModalOpen(false)}
                aria-label={t.common.close}
                className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-[var(--bg-surface)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={requestCreateFolder} className="mt-4 space-y-4">
              <input
                type="text"
                required
                value={folderName}
                onChange={(e) => setFolderName(e.target.value)}
                placeholder={t.drive.folderNamePlaceholder}
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm focus:border-[var(--text-ink)] focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setFolderModalOpen(false)}
                  className="rounded-xl border border-[var(--border-hairline)] px-4 py-2 text-xs font-medium hover:bg-[var(--bg-surface)]"
                >
                  {t.google.cancelBtn}
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[var(--accent-ink)] px-4 py-2 text-xs font-semibold text-[var(--accent-contrast)]"
                >
                  {t.drive.newFolder}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Rename Modal */}
      {renameTarget && (
        <div
          onClick={() => setRenameTarget(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 text-[var(--text-ink)] shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold">{t.drive.rename}</h3>
              <button
                type="button"
                onClick={() => setRenameTarget(null)}
                aria-label={t.common.close}
                className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-[var(--bg-surface)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={requestRenameFile} className="mt-4 space-y-4">
              <input
                type="text"
                required
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                placeholder={t.drive.renamePlaceholder}
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm focus:border-[var(--text-ink)] focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRenameTarget(null)}
                  className="rounded-xl border border-[var(--border-hairline)] px-4 py-2 text-xs font-medium hover:bg-[var(--bg-surface)]"
                >
                  {t.google.cancelBtn}
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[var(--accent-ink)] px-4 py-2 text-xs font-semibold text-[var(--accent-contrast)]"
                >
                  {t.drive.rename}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Explicit Confirmation Modal for All Mutating/Destructive Drive Operations */}
      {pendingConfirm && (
        <div
          onClick={() => !executingConfirm && setPendingConfirm(null)}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 text-[var(--text-ink)] shadow-2xl"
          >
            <h3 className="font-display text-lg font-semibold">{t.drive.confirmTitle}</h3>
            <p className="mt-2 text-sm text-[var(--text-muted)]">{pendingConfirm.summaryTitle}</p>
            <div className="mt-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 text-xs font-medium break-words">
              {pendingConfirm.summaryDetail}
            </div>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={executingConfirm}
                onClick={() => setPendingConfirm(null)}
                className="min-h-[40px] rounded-xl border border-[var(--border-hairline)] px-4 py-2 text-xs font-medium hover:bg-[var(--bg-surface)] disabled:opacity-50"
              >
                {t.google.cancelBtn}
              </button>
              <button
                type="button"
                disabled={executingConfirm}
                onClick={() => void handleConfirmExecute()}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-50 ${
                  pendingConfirm.kind === 'trash'
                    ? 'bg-red-600 text-white hover:bg-red-700'
                    : 'bg-[var(--accent-ink)] text-[var(--accent-contrast)]'
                }`}
              >
                <Check className="h-3.5 w-3.5" />
                <span>{t.google.confirmBtn}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
