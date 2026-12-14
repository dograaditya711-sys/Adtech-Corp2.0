import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import {
  notifyDownloadStart,
  notifyDownloadProgress,
  notifyDownloadComplete,
  notifyDownloadFailed,
} from './downloadNotify';

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const res = String(reader.result || '');
      resolve(res.includes(',') ? res.split(',')[1] : res);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

function sanitizeFileName(name = 'adtech-file') {
  return String(name).replace(/[\\/:*?"<>|]+/g, '_').trim() || 'adtech-file';
}

export async function saveFileWithNotification(urlOrBlob, rawName = 'download', route = '') {
  const fileName = sanitizeFileName(rawName);
  const notifId = await notifyDownloadStart(`Downloading ${fileName}`, {
    detail: 'Saving file to your device...',
    route,
  });

  try {
    // 1) Android / iOS Capacitor APK
    if (Capacitor.isNativePlatform()) {
      const savePath = `AdtechCorp/${fileName}`;

      // Agar direct http/https URL hai to native downloadFile use karein (large videos ke liye safe)
      if (typeof urlOrBlob === 'string' && /^https?:\/\//i.test(urlOrBlob) && Filesystem.downloadFile) {
        let listener = null;
        try {
          listener = await Filesystem.addListener('progress', (p) => {
            if (p.contentLength > 0) {
              const pct = Math.round((p.bytes / p.contentLength) * 100);
              notifyDownloadProgress(notifId, `Downloading ${fileName}`, pct, {
                detail: `Saving to Documents/AdtechCorp (${pct}%)`,
                route,
              });
            }
          });
        } catch { /* progress event optional */ }

        try {
          await Filesystem.downloadFile({
            url: urlOrBlob,
            path: savePath,
            directory: Directory.Documents,
            recursive: true,
            progress: true,
          });
        } finally {
          if (listener) await listener.remove().catch(() => {});
        }
      } else {
        // Blob object ya blob: URL ke liye Base64 write
        const blob =
          urlOrBlob instanceof Blob
            ? urlOrBlob
            : await fetch(urlOrBlob).then((r) => {
                if (!r.ok) throw new Error('File fetch failed');
                return r.blob();
              });

        await notifyDownloadProgress(notifId, `Downloading ${fileName}`, 60, {
          detail: 'Writing file to storage...',
          route,
        });

        const base64Data = await blobToBase64(blob);
        await Filesystem.writeFile({
          path: savePath,
          data: base64Data,
          directory: Directory.Documents,
          recursive: true,
        });
      }

      await notifyDownloadComplete(notifId, fileName, {
        detail: `Saved in Documents/AdtechCorp/${fileName}`,
        route,
      });
      return true;
    }

    // 2) Normal Laptop / Mobile Browser fallback
    const href = urlOrBlob instanceof Blob ? URL.createObjectURL(urlOrBlob) : urlOrBlob;
    const a = document.createElement('a');
    a.href = href;
    a.download = fileName;
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (urlOrBlob instanceof Blob) {
      setTimeout(() => URL.revokeObjectURL(href), 5000);
    }

    await notifyDownloadComplete(notifId, fileName, {
      detail: `${fileName} downloaded.`,
      route,
    });
    return true;
  } catch (err) {
    await notifyDownloadFailed(notifId, err?.message || 'Could not save file on device.');
    return false;
  }
}