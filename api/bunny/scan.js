// GET /api/bunny/scan — lista mídias da Storage Zone da Bunny para o Media Scanner do admin.
// Só admin (Authorization: Bearer <access_token>). Resposta: { videos: [], images: [] }.

import { bearerToken, getCallerRole } from '../_lib/auth.js';

const ZONE = 'pelimotion-portfolio';
const CDN_BASE = 'https://pelimotion-portfolio.b-cdn.net';
const MAX_DEPTH = 4;
const MAX_DIRS = 400;
const CONCURRENCY = 8;
const VIDEO_RE = /\.(mp4|webm|mov)$/i;
const IMAGE_RE = /\.(jpe?g|png|webp|gif|avif)$/i;
const SKIP_RE = /_preview\.mp4$/i;

const encodePath = p => p.split('/').map(encodeURIComponent).join('/');

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const role = await getCallerRole(bearerToken(req));
    if (!role) return res.status(401).json({ error: 'Unauthorized' });
    if (role !== 'admin') return res.status(403).json({ error: 'Forbidden' });

    const key = process.env.BUNNY_API_KEY;
    if (!key) {
      console.error('[bunny/scan] BUNNY_API_KEY not configured');
      return res.status(500).json({ error: 'Scan failed' });
    }

    const videos = [];
    const images = [];
    const queue = [{ path: '', depth: 0 }];
    let visited = 0;

    const listDir = async ({ path, depth }) => {
      const r = await fetch(`https://storage.bunnycdn.com/${ZONE}/${encodePath(path)}${path ? '/' : ''}`, {
        headers: { AccessKey: key, Accept: 'application/json' },
      });
      if (!r.ok) throw new Error(`Bunny list ${r.status}`);
      const entries = await r.json();
      for (const e of Array.isArray(entries) ? entries : []) {
        const rel = path ? `${path}/${e.ObjectName}` : e.ObjectName;
        if (e.IsDirectory) {
          if (depth + 1 <= MAX_DEPTH && !e.ObjectName.startsWith('.')) queue.push({ path: rel, depth: depth + 1 });
          continue;
        }
        const item = { name: e.ObjectName, folder: path, size: e.Length || 0, url: `${CDN_BASE}/${encodePath(rel)}` };
        if (VIDEO_RE.test(e.ObjectName) && !SKIP_RE.test(e.ObjectName)) videos.push(item);
        else if (IMAGE_RE.test(e.ObjectName)) images.push(item);
      }
    };

    while (queue.length && visited < MAX_DIRS) {
      const batch = queue.splice(0, Math.min(CONCURRENCY, MAX_DIRS - visited));
      visited += batch.length;
      await Promise.all(batch.map(listDir));
    }

    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ videos, images, truncated: queue.length > 0 });
  } catch (err) {
    console.error('[bunny/scan]', err?.message || err);
    return res.status(500).json({ error: 'Scan failed' });
  }
}
