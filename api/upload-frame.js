// POST /api/upload-frame — grava uma capa (frame) na Storage Zone da Bunny.
// Exige sessão Supabase válida (Authorization: Bearer <access_token>) com
// profiles.role ∈ ALLOWED_ROLES. Não há mais caminho por Origin/Referer.

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB decodificado
const ALLOWED_ROLES = ['admin', 'editor'];
const ZONE = 'pelimotion-portfolio';
const CDN_BASE = 'https://pelimotion-portfolio.b-cdn.net';

const EXT_BY_TYPE = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

// Tipo real pelos magic bytes (não confia no contentType do cliente).
function sniffImageType(buf) {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'image/png';
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

async function getCallerRole(token) {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey = process.env.SUPABASE_ANON_KEY || serviceKey;
  if (!url || !serviceKey) throw new Error('Supabase server credentials missing');

  const userResp = await fetch(`${url}/auth/v1/user`, {
    headers: { Authorization: `Bearer ${token}`, apikey: anonKey },
  });
  if (!userResp.ok) return null;
  const user = await userResp.json();
  if (!user?.id) return null;

  const profResp = await fetch(
    `${url}/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=role`,
    { headers: { Authorization: `Bearer ${serviceKey}`, apikey: serviceKey } }
  );
  if (!profResp.ok) return null;
  const rows = await profResp.json();
  return Array.isArray(rows) ? rows[0]?.role ?? null : null;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) return res.status(401).json({ error: 'Unauthorized' });

  const { filename, base64Data } = req.body || {};
  if (typeof filename !== 'string' || typeof base64Data !== 'string' || !filename || !base64Data) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  if (Math.ceil((base64Data.length * 3) / 4) > MAX_BYTES) {
    return res.status(413).json({ error: 'Payload too large (max 10MB)' });
  }

  try {
    const role = await getCallerRole(token);
    if (!role) return res.status(401).json({ error: 'Unauthorized' });
    if (!ALLOWED_ROLES.includes(role)) return res.status(403).json({ error: 'Forbidden' });

    const bunnyKey = process.env.BUNNY_API_KEY;
    if (!bunnyKey) {
      console.error('[upload-frame] BUNNY_API_KEY not configured');
      return res.status(500).json({ error: 'Upload failed' });
    }

    const buffer = Buffer.from(base64Data, 'base64');
    if (buffer.byteLength > MAX_BYTES) return res.status(413).json({ error: 'Payload too large (max 10MB)' });

    const realType = sniffImageType(buffer);
    if (!realType) return res.status(400).json({ error: 'Invalid image' });

    // Nome seguro: só o basename, sem extensão do cliente; extensão vem do tipo real.
    const stem = (filename.split(/[\\/]/).pop() || 'frame')
      .replace(/\.[^.]*$/, '')
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 100) || 'frame';
    const path = `/frames/${Date.now()}-${stem}.${EXT_BY_TYPE[realType]}`;

    const put = await fetch(`https://storage.bunnycdn.com/${ZONE}${path}`, {
      method: 'PUT',
      headers: { AccessKey: bunnyKey, 'Content-Type': realType, Accept: '*/*' },
      body: buffer,
    });
    if (!put.ok) {
      console.error('[upload-frame] Bunny error', put.status, await put.text().catch(() => ''));
      return res.status(500).json({ error: 'Upload failed' });
    }

    return res.status(200).json({ success: true, url: `${CDN_BASE}${path}` });
  } catch (err) {
    console.error('[upload-frame]', err?.message || err);
    return res.status(500).json({ error: 'Upload failed' });
  }
}
