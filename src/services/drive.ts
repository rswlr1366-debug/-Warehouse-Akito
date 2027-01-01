export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  webViewLink?: string;
  thumbnailLink?: string;
}

const FOLDER_NAME = 'WarehouseCombat_Assets';

async function ensureFolder(token: string): Promise<string> {
  const q = encodeURIComponent(`name='${FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false`);
  const findRes = await fetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!findRes.ok) throw new Error(`Drive search failed (${findRes.status})`);
  const found = (await findRes.json()) as { files?: Array<{ id: string }> };
  if (found.files && found.files.length > 0) return found.files[0].id;

  const createRes = await fetch('https://www.googleapis.com/drive/v3/files', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: FOLDER_NAME,
      mimeType: 'application/vnd.google-apps.folder',
    }),
  });
  if (!createRes.ok) throw new Error(`Drive folder creation failed (${createRes.status})`);
  const created = (await createRes.json()) as { id: string };
  return created.id;
}

export async function listDriveGameFiles(token: string): Promise<DriveFileItem[]> {
  const folderId = await ensureFolder(token);
  const q = encodeURIComponent(`'${folderId}' in parents and trashed=false`);
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&pageSize=30&orderBy=modifiedTime desc&fields=files(id,name,mimeType,size,modifiedTime,webViewLink,thumbnailLink)`,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  if (!res.ok) throw new Error(`Drive list failed (${res.status})`);
  const data = (await res.json()) as { files?: DriveFileItem[] };
  return data.files ?? [];
}

export async function uploadBlobToDrive(
  token: string,
  name: string,
  blob: Blob,
): Promise<DriveFileItem> {
  const folderId = await ensureFolder(token);
  const metadata = {
    name,
    parents: [folderId],
    mimeType: blob.type || 'application/octet-stream',
  };

  const form = new FormData();
  form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
  form.append('file', blob);

  const res = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,size,modifiedTime,webViewLink,thumbnailLink', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  if (!res.ok) throw new Error(`Drive upload failed (${res.status})`);
  return (await res.json()) as DriveFileItem;
}

export async function uploadGameBackupToDrive(
  token: string,
  payload: object,
): Promise<DriveFileItem> {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  return uploadBlobToDrive(token, `warehouse_combat_backup_${stamp}.json`, blob);
}

export async function deleteDriveFile(token: string, fileId: string): Promise<void> {
  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok && res.status !== 204) {
    throw new Error(`Drive delete failed (${res.status})`);
  }
}
