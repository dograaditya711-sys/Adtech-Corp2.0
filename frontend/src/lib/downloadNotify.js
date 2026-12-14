import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

const ALERT_CHANNEL_ID = 'adtech_download_alerts';
const PROGRESS_CHANNEL_ID = 'adtech_download_ongoing';

let channelsReady = false;

function emitBanner(detail) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('adtech-top-banner', { detail }));
  }
}

async function ensureNotificationReady() {
  if (!Capacitor.isNativePlatform()) return false;

  try {
    const perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') {
      const req = await LocalNotifications.requestPermissions();
      if (req.display !== 'granted') return false;
    }

    if (!channelsReady) {
      await LocalNotifications.createChannel({
        id: ALERT_CHANNEL_ID,
        name: 'Download Alerts',
        description: 'Call-style top banner when downloads start or complete',
        importance: 5,
        visibility: 1,
        vibration: true,
      });

      await LocalNotifications.createChannel({
        id: PROGRESS_CHANNEL_ID,
        name: 'Active Downloads',
        description: 'Live download progress in notification bar',
        importance: 3,
        visibility: 1,
        vibration: false,
      });

      channelsReady = true;
    }
    return true;
  } catch {
    return false;
  }
}

export async function notifyDownloadStart(title = 'Downloading file', opts = {}) {
  const id = Math.floor(100000 + (Date.now() % 899999));

  if (!opts.skipBanner) {
    emitBanner({
      id,
      status: 'running',
      title,
      detail: opts.detail || 'Downloading... You can keep using the app.',
      progress: 0,
      route: opts.route || '',
    });
  }

  const ok = await ensureNotificationReady();
  if (!ok) return id;

  try {
    await LocalNotifications.schedule({
      notifications: [
        {
          id,
          title,
          body: opts.detail || 'Downloading... You can keep using Adtech Corp.',
          channelId: ALERT_CHANNEL_ID,
          ongoing: true,
          autoCancel: false,
        },
      ],
    });
  } catch { /* ignore */ }

  return id;
}

export async function notifyDownloadProgress(id, title = 'Downloading', percent = 0, opts = {}) {
  const pct = Math.min(100, Math.max(0, Math.round(percent)));

  if (!opts.skipBanner) {
    emitBanner({
      id,
      status: 'running',
      title,
      detail: opts.detail || `Downloading ${pct}%`,
      progress: pct,
      route: opts.route || '',
    });
  }

  if (!Capacitor.isNativePlatform() || !channelsReady) return;

  try {
    await LocalNotifications.schedule({
      notifications: [
        {
          id,
          title,
          body: opts.detail ? `${opts.detail} (${pct}%)` : `Progress: ${pct}%`,
          channelId: PROGRESS_CHANNEL_ID,
          ongoing: true,
          autoCancel: false,
        },
      ],
    });
  } catch { /* ignore */ }
}

export async function notifyDownloadComplete(id, title = 'File', opts = {}) {
  if (!opts.skipBanner) {
    emitBanner({
      id,
      status: 'done',
      title: 'Download Complete',
      detail: opts.detail || `${title} is ready.`,
      progress: 100,
      route: opts.route || '',
    });
  }

  const ok = await ensureNotificationReady();
  if (!ok) return;

  try {
    await LocalNotifications.cancel({ notifications: [{ id }] });
    await LocalNotifications.schedule({
      notifications: [
        {
          id,
          title: 'Download Complete',
          body: opts.detail || `${title} saved successfully.`,
          channelId: ALERT_CHANNEL_ID,
          ongoing: false,
          autoCancel: true,
        },
      ],
    });
  } catch { /* ignore */ }
}

export async function notifyDownloadFailed(id, message = 'Download stopped.', opts = {}) {
  if (!opts.skipBanner) {
    emitBanner({
      id,
      status: 'error',
      title: 'Download Stopped',
      detail: message,
      progress: 0,
      route: opts.route || '',
    });
  }

  if (!Capacitor.isNativePlatform()) return;

  try {
    await LocalNotifications.cancel({ notifications: [{ id }] });
    await LocalNotifications.schedule({
      notifications: [
        {
          id,
          title: 'Download Stopped',
          body: message,
          channelId: ALERT_CHANNEL_ID,
          ongoing: false,
          autoCancel: true,
        },
      ],
    });
  } catch { /* ignore */ }
}