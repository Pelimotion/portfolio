// Helpers de autenticação para funções serverless (arquivos em api/_lib não viram rota).

export function bearerToken(req) {
  const h = req.headers.authorization || '';
  return h.startsWith('Bearer ') ? h.slice(7).trim() : '';
}

// Valida o access_token no Supabase e devolve o papel em profiles.role (ou null).
export async function getCallerRole(token) {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey = process.env.SUPABASE_ANON_KEY || serviceKey;
  if (!url || !serviceKey) throw new Error('Supabase server credentials missing');
  if (!token) return null;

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
