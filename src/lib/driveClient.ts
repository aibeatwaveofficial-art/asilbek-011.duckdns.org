const DRIVE_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  webViewLink?: string;
  starred?: boolean;
  owners?: Array<{ displayName?: string; emailAddress?: string }>;
}

export type DriveFilterMode = 'all' | 'videos' | 'folders' | 'starred';

function escapeQueryValue(input: string): string {
  return input.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

async function driveFetch<T>(url: string, accessToken: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Drive API error (${res.status}): ${errText.slice(0, 200)}`);
  }
  if (res.status === 204) return {} as T;
  return (await res.json()) as T;
}

export const driveClient = {
  async listFiles(
    accessToken: string,
    opts?: { filter?: DriveFilterMode; search?: string; pageSize?: number },
  ): Promise<DriveFileItem[]> {
    const clauses: string[] = ['trashed = false'];
    const filter = opts?.filter ?? 'all';
    if (filter === 'videos') {
      clauses.push("mimeType contains 'video/'");
    } else if (filter === 'folders') {
      clauses.push("mimeType = 'application/vnd.google-apps.folder'");
    } else if (filter === 'starred') {
      clauses.push('starred = true');
    }

    const qTrim = opts?.search?.trim();
    if (qTrim) {
      clauses.push(`name contains '${escapeQueryValue(qTrim)}'`);
    }

    const params = new URLSearchParams({
      q: clauses.join(' and '),
      pageSize: String(opts?.pageSize ?? 25),
      orderBy: 'folder,modifiedTime desc',
      fields: 'files(id,name,mimeType,size,modifiedTime,webViewLink,starred,owners(displayName,emailAddress))',
    });

    const data = await driveFetch<{ files?: DriveFileItem[] }>(
      `${DRIVE_BASE}/files?${params.toString()}`,
      accessToken,
    );
    return data.files ?? [];
  },

  async createFolder(accessToken: string, name: string): Promise<DriveFileItem> {
    return driveFetch<DriveFileItem>(`${DRIVE_BASE}/files?fields=id,name,mimeType,modifiedTime,webViewLink`, accessToken, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: name.trim().slice(0, 140),
        mimeType: 'application/vnd.google-apps.folder',
      }),
    });
  },

  async uploadFile(accessToken: string, file: File): Promise<DriveFileItem> {
    const metadata = {
      name: file.name.slice(0, 200),
      mimeType: file.type || 'application/octet-stream',
    };
    const form = new FormData();
    form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
    form.append('file', file);

    return driveFetch<DriveFileItem>(
      `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=id,name,mimeType,size,modifiedTime,webViewLink,starred`,
      accessToken,
      {
        method: 'POST',
        body: form,
      },
    );
  },

  async uploadTextDocument(
    accessToken: string,
    opts: { name: string; content: string; mimeType?: string },
  ): Promise<DriveFileItem> {
    const metadata = {
      name: opts.name.trim().slice(0, 200),
      mimeType: opts.mimeType ?? 'text/plain',
    };
    const form = new FormData();
    form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
    form.append('file', new Blob([opts.content], { type: opts.mimeType ?? 'text/plain' }));

    return driveFetch<DriveFileItem>(
      `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=id,name,mimeType,size,modifiedTime,webViewLink,starred`,
      accessToken,
      {
        method: 'POST',
        body: form,
      },
    );
  },

  async renameFile(accessToken: string, fileId: string, newName: string): Promise<DriveFileItem> {
    return driveFetch<DriveFileItem>(
      `${DRIVE_BASE}/files/${encodeURIComponent(fileId)}?fields=id,name,mimeType,size,modifiedTime,webViewLink,starred`,
      accessToken,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName.trim().slice(0, 200) }),
      },
    );
  },

  async toggleStar(accessToken: string, fileId: string, starred: boolean): Promise<DriveFileItem> {
    return driveFetch<DriveFileItem>(
      `${DRIVE_BASE}/files/${encodeURIComponent(fileId)}?fields=id,name,mimeType,size,modifiedTime,webViewLink,starred`,
      accessToken,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ starred }),
      },
    );
  },

  async trashFile(accessToken: string, fileId: string): Promise<void> {
    await driveFetch<DriveFileItem>(`${DRIVE_BASE}/files/${encodeURIComponent(fileId)}`, accessToken, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ trashed: true }),
    });
  },
};
