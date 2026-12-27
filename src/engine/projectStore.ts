import { ExportConfig, ExportFormat, RecentToken, TokenProjectConfig } from '../types';

const DB_NAME = 'tabletop_studio_projects_v1';
const DB_VERSION = 1;
const STORE_NAME = 'recent_projects';
const MAX_STORED_PROJECTS = 18;

export interface StoredProjectSnapshot {
  id: string;
  name: string;
  format: ExportFormat;
  width: number;
  height: number;
  timestamp: number;
  thumbnailDataUrl: string;
  exportedBlob: Blob;
  config: TokenProjectConfig;
  exportConfig: ExportConfig;
  subjectBlob: Blob | null;
  cutoutMaskBlob: Blob | null;
  popOutMaskBlob: Blob | null;
  fxGlowBlob: Blob | null;
  fxShadeBlob: Blob | null;
  fxTintBlob?: Blob | null;
  fxSatBlob?: Blob | null;
  customBorderBlob: Blob | null;
  customMaskBlob: Blob | null;
  customBgBlob: Blob | null;
  customBadgeBlob?: Blob | null;
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('timestamp', 'timestamp', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export function canvasToBlob(canvas: HTMLCanvasElement | null): Promise<Blob | null> {
  if (!canvas) return Promise.resolve(null);
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}

export function imageToBlob(img: HTMLImageElement | null): Promise<Blob | null> {
  if (!img || !img.naturalWidth || !img.naturalHeight) return Promise.resolve(null);
  const c = document.createElement('canvas');
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const ctx = c.getContext('2d')!;
  ctx.drawImage(img, 0, 0);
  return canvasToBlob(c);
}

export function blobToImage(blob: Blob | null): Promise<HTMLImageElement | null> {
  if (!blob) return Promise.resolve(null);
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

export async function blobToCanvas(blob: Blob | null): Promise<HTMLCanvasElement | null> {
  const img = await blobToImage(blob);
  if (!img) return null;
  const c = document.createElement('canvas');
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const ctx = c.getContext('2d')!;
  ctx.drawImage(img, 0, 0);
  return c;
}

export async function makeThumbnailDataUrl(exportedBlob: Blob): Promise<string> {
  const img = await blobToImage(exportedBlob);
  if (!img) return '';
  const maxDim = 180;
  const ratio = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(16, Math.round(img.naturalWidth * ratio));
  const h = Math.max(16, Math.round(img.naturalHeight * ratio));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, w, h);
  return c.toDataURL('image/webp', 0.84);
}

export async function saveProjectSnapshot(snapshot: StoredProjectSnapshot): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put(snapshot);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  // Prune old snapshots beyond MAX_STORED_PROJECTS
  const all = await listProjectSummaries();
  if (all.length > MAX_STORED_PROJECTS) {
    const toDelete = all.slice(MAX_STORED_PROJECTS);
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      toDelete.forEach((item) => store.delete(item.id));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }
  db.close();
}

export async function listProjectSummaries(): Promise<RecentToken[]> {
  try {
    const db = await openDB();
    const items = await new Promise<RecentToken[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const records = (req.result as StoredProjectSnapshot[]) ?? [];
        records.sort((a, b) => b.timestamp - a.timestamp);
        resolve(
          records.map((r) => ({
            id: r.id,
            name: r.name,
            dataUrl: r.thumbnailDataUrl,
            format: r.format,
            width: r.width,
            height: r.height,
            timestamp: r.timestamp,
            hasProjectSnapshot: true,
          }))
        );
      };
      req.onerror = () => reject(req.error);
    });
    db.close();
    return items;
  } catch {
    return [];
  }
}

export async function loadProjectSnapshot(id: string): Promise<StoredProjectSnapshot | null> {
  try {
    const db = await openDB();
    const result = await new Promise<StoredProjectSnapshot | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve((req.result as StoredProjectSnapshot) ?? null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return result;
  } catch {
    return null;
  }
}

export async function deleteProjectSnapshot(id: string): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore
  }
}

export async function clearAllProjectSnapshots(): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore
  }
}
