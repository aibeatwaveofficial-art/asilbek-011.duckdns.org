import React, { useEffect, useState } from 'react';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  Bookmark,
  Check,
  Code2,
  Copy,
  KeyRound,
  LogOut,
  Mail,
  ShieldCheck,
  Trash2,
  UserCheck,
} from 'lucide-react';
import type { TranslationDict } from '../i18n/translations';
import { api, setAuthToken } from '../lib/api';
import { updateFirestoreUsername, type FirestoreBookmark } from '../lib/firestoreSync';
import type { ApiKeyRecord, EditionMode, UserPublic } from '../types/gios';
import { GoogleSignInButton } from './GoogleSignInButton';

interface ProfileKeysViewProps {
  currentUser: UserPublic | null;
  googleUser: FirebaseUser | null;
  bookmarks: FirestoreBookmark[];
  t: TranslationDict;
  onUserChange: (user: UserPublic | null) => void;
  onGoogleLogin: () => Promise<void>;
  onGoogleLogout: () => Promise<void>;
  onRemoveBookmark: (bm: FirestoreBookmark) => Promise<void>;
  onOpenArchitecture: () => void;
}

export const ProfileKeysView: React.FC<ProfileKeysViewProps> = ({
  currentUser,
  googleUser,
  bookmarks,
  t,
  onUserChange,
  onGoogleLogin,
  onGoogleLogout,
  onRemoveBookmark,
  onOpenArchitecture,
}) => {
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState('');

  // Username editor
  const [editUsername, setEditUsername] = useState(currentUser?.username ?? '');
  const [availability, setAvailability] = useState<'idle' | 'valid' | 'taken' | 'invalid'>('idle');
  const [usernameMsg, setUsernameMsg] = useState('');

  // API keys
  const [keys, setKeys] = useState<ApiKeyRecord[]>([]);
  const [keyName, setKeyName] = useState('');
  const [keyTier, setKeyTier] = useState<EditionMode>('open_source');
  const [newPlaintextKey, setNewPlaintextKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [keyError, setKeyError] = useState('');

  useEffect(() => {
    if (currentUser) {
      setEditUsername(currentUser.username);
      setAvailability('idle');
      api.listKeys().then((res) => setKeys(res.keys)).catch(() => undefined);
    } else {
      setKeys([]);
    }
  }, [currentUser]);

  // Live UNIQUE username availability check
  useEffect(() => {
    if (!currentUser) return;
    const trimmed = editUsername.trim().toLowerCase();
    if (!trimmed || trimmed === currentUser.username) {
      setAvailability('idle');
      return;
    }
    const timer = window.setTimeout(() => {
      api
        .checkUsername(trimmed, currentUser.id)
        .then((res) => {
          if (!res.valid) setAvailability('invalid');
          else if (!res.available) setAvailability('taken');
          else setAvailability('valid');
        })
        .catch(() => setAvailability('idle'));
    }, 220);
    return () => window.clearTimeout(timer);
  }, [editUsername, currentUser]);

  const handleGoogleSignIn = async () => {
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

  const handleSaveUsername = async (e: React.FormEvent) => {
    e.preventDefault();
    setUsernameMsg('');
    try {
      const res = await api.updateUsername(editUsername);
      setAuthToken(res.token);
      onUserChange(res.user);
      if (googleUser) {
        void updateFirestoreUsername(googleUser.uid, res.user.username).catch(() => undefined);
      }
      setUsernameMsg(t.account.usernameUpdated);
      setAvailability('idle');
    } catch (err) {
      setUsernameMsg((err as Error).message);
    }
  };

  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setKeyError('');
    try {
      const scopes = keyTier === 'commercial' ? ['feed:read', 'ads:read', 'ads:write'] : ['feed:read', 'video:write'];
      const res = await api.createKey(keyName || 'Client Key', keyTier, scopes);
      setNewPlaintextKey(res.plaintext);
      setKeys((prev) => [res.record, ...prev]);
      setKeyName('');
    } catch (err) {
      setKeyError((err as Error).message);
    }
  };

  const handleRevokeKey = async (id: string) => {
    setKeyError('');
    try {
      await api.revokeKey(id);
      setKeys((prev) => prev.map((k) => (k.id === id ? { ...k, revoked_at: new Date().toISOString() } : k)));
    } catch (err) {
      setKeyError((err as Error).message);
    }
  };

  const verifiedEmail = currentUser?.email || googleUser?.email;

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 pb-24 md:px-8 md:py-10">
      <div className="border-b border-[var(--border-hairline)] pb-5">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-balance">{t.account.title}</h1>
        <p className="mt-1.5 text-sm text-[var(--text-muted)]">{t.account.subtitle}</p>
      </div>

      {!currentUser ? (
        <div className="mt-8 max-w-lg rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6">
          <div className="flex items-center gap-2.5 text-base font-semibold">
            <Mail className="h-5 w-5" />
            <span>{t.google.googleLinkedTitle}</span>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">{t.google.googleLinkedDesc}</p>
          {authError && <p className="mt-3 text-xs text-red-600 dark:text-red-400">{authError}</p>}
          <div className="mt-5">
            <GoogleSignInButton onClick={handleGoogleSignIn} disabled={signingIn} />
          </div>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Google-Linked Identity & Mutable UNIQUE Username */}
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                  <UserCheck className="h-4 w-4 shrink-0" />
                  <span className="truncate">{currentUser.display_name}</span>
                  <span aria-hidden="true">·</span>
                  <span>{currentUser.role}</span>
                </div>
                <div className="mt-2 font-mono-tabular text-lg font-semibold truncate">@{currentUser.username}</div>
                {verifiedEmail && (
                  <div className="mt-1 flex items-center gap-1.5 text-xs text-[var(--text-muted)] truncate">
                    <Mail className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{verifiedEmail}</span>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => void onGoogleLogout()}
                className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] px-3 py-2 text-xs font-medium hover:bg-[var(--bg-surface)] whitespace-nowrap"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{t.account.signOut}</span>
              </button>
            </div>

            <div className="mt-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5">
              <div className="text-[11px] font-medium text-[var(--text-muted)]">{t.account.immutableId}</div>
              <div className="mt-1 font-mono-tabular text-xs break-all">{currentUser.id}</div>
            </div>

            <form onSubmit={handleSaveUsername} className="mt-5 space-y-2.5">
              <label className="block text-xs font-medium text-[var(--text-muted)]">
                {t.account.mutableUsername}
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={editUsername}
                  onChange={(e) => setEditUsername(e.target.value)}
                  className="flex-1 min-w-0 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 font-mono-tabular text-sm focus:border-[var(--text-ink)] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={availability === 'taken' || availability === 'invalid'}
                  className="rounded-xl bg-[var(--accent-ink)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-contrast)] disabled:opacity-40 whitespace-nowrap shrink-0"
                >
                  {t.account.saveUsername}
                </button>
              </div>
              {availability === 'valid' && (
                <p className="text-xs text-emerald-700 dark:text-emerald-400">{t.account.usernameAvailable}</p>
              )}
              {availability === 'taken' && (
                <p className="text-xs text-red-600 dark:text-red-400">{t.account.usernameTaken}</p>
              )}
              {availability === 'invalid' && (
                <p className="text-xs text-amber-700 dark:text-amber-400">{t.account.usernameInvalid}</p>
              )}
              {usernameMsg && <p className="text-xs text-[var(--text-ink)]">{usernameMsg}</p>}
            </form>

            {currentUser.username_history.length > 0 && (
              <div className="mt-5 border-t border-[var(--border-hairline)] pt-4">
                <h3 className="text-xs font-semibold text-[var(--text-muted)]">{t.account.renameHistory}</h3>
                <div className="mt-2 space-y-1.5">
                  {currentUser.username_history.slice(0, 4).map((h, i) => (
                    <div key={i} className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                      <span className="font-mono-tabular">
                        @{h.old_username} → @{h.new_username}
                      </span>
                      <span className="font-mono-tabular">{new Date(h.changed_at).toLocaleDateString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* API Keys (Open Source vs Commercial Separation) */}
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4" />
              <h2 className="font-display text-base font-semibold">{t.account.apiKeysTitle}</h2>
            </div>
            <p className="mt-1 text-xs text-[var(--text-muted)]">{t.account.apiKeysDesc}</p>

            <form onSubmit={handleCreateKey} className="mt-4 space-y-3">
              <input
                type="text"
                value={keyName}
                onChange={(e) => setKeyName(e.target.value)}
                placeholder={t.account.keyNamePlaceholder}
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm focus:border-[var(--text-ink)] focus:outline-none"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setKeyTier('open_source')}
                  className={`flex-1 rounded-xl border py-2 text-xs font-medium transition-colors ${
                    keyTier === 'open_source'
                      ? 'border-[var(--text-ink)] bg-[var(--accent-ink)] text-[var(--accent-contrast)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
                  }`}
                >
                  {t.account.openSourceTier}
                </button>
                <button
                  type="button"
                  onClick={() => setKeyTier('commercial')}
                  className={`flex-1 rounded-xl border py-2 text-xs font-medium transition-colors ${
                    keyTier === 'commercial'
                      ? 'border-[var(--text-ink)] bg-[var(--accent-ink)] text-[var(--accent-contrast)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
                  }`}
                >
                  {t.account.commercialTier}
                </button>
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-[var(--accent-ink)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-contrast)]"
              >
                {t.account.createKeyBtn}
              </button>
              {keyError && <p className="text-xs text-red-600 dark:text-red-400">{keyError}</p>}
            </form>

            {newPlaintextKey && (
              <div className="mt-4 rounded-xl border border-[var(--text-ink)] bg-[var(--bg-surface)] p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-medium">
                  <ShieldCheck className="h-4 w-4" />
                  <span>{t.account.copyKeyOnce}</span>
                </div>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <code className="font-mono-tabular text-xs break-all">{newPlaintextKey}</code>
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(newPlaintextKey);
                      setCopiedKey(true);
                      setTimeout(() => setCopiedKey(false), 1800);
                    }}
                    className="shrink-0 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-2"
                  >
                    {copiedKey ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            )}

            <div className="mt-5 divide-y divide-[var(--border-hairline)] border-t border-[var(--border-hairline)]">
              {keys.length === 0 ? (
                <p className="py-5 text-center text-xs text-[var(--text-muted)]">{t.account.noKeys}</p>
              ) : (
                keys.map((k) => (
                  <div key={k.id} className="flex items-center justify-between py-3 text-xs">
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{k.name}</div>
                      <div className="mt-0.5 flex items-center gap-2 text-[var(--text-muted)]">
                        <span className="font-mono-tabular">{k.prefix}…</span>
                        <span aria-hidden="true">·</span>
                        <span>{k.edition_tier === 'commercial' ? t.account.commercialTier : t.account.openSourceTier}</span>
                      </div>
                    </div>
                    {k.revoked_at ? (
                      <span className="text-[var(--text-muted)]">{t.account.revoked}</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleRevokeKey(k.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2.5 py-1.5 text-xs hover:border-red-500 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>{t.account.revoke}</span>
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Firestore Saved Video Bookmarks */}
      {googleUser && (
        <div className="mt-6 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Bookmark className="h-4 w-4" />
              <h2 className="font-display text-base font-semibold">{t.firebase.savedVideosTitle}</h2>
            </div>
            <span className="font-mono-tabular text-xs text-[var(--text-muted)]">{bookmarks.length}</span>
          </div>

          {bookmarks.length === 0 ? (
            <p className="mt-4 text-xs text-[var(--text-muted)]">{t.firebase.savedVideosEmpty}</p>
          ) : (
            <div className="mt-4 divide-y divide-[var(--border-hairline)] border-t border-[var(--border-hairline)]">
              {bookmarks.map((bm) => (
                <div key={bm.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{bm.title}</div>
                    <div className="mt-0.5 font-mono-tabular text-[var(--text-muted)] truncate">
                      @{bm.authorUsername} · {bm.videoId}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onRemoveBookmark(bm)}
                    aria-label={t.account.revoke}
                    className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-[var(--border-hairline)] px-3 hover:border-red-500 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Server Architecture / Blueprints Shortcut (for mobile & desktop) */}
      <div className="mt-6">
        <button
          type="button"
          onClick={onOpenArchitecture}
          className="flex w-full items-center justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-5 py-4 text-left text-sm font-medium transition-colors hover:border-[var(--text-ink)]"
        >
          <span className="flex items-center gap-2.5">
            <Code2 className="h-4 w-4" />
            <span>{t.account.openArchitecture}</span>
          </span>
          <span className="text-xs text-[var(--text-muted)]">{t.nav.architecture} →</span>
        </button>
      </div>
    </div>
  );
};
