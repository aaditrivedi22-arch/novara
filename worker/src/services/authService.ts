import { hashPassword, verifyPassword, generateToken, hashToken } from "../lib/crypto";

export type AuthUser = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  status: string;
  emailVerified: boolean;
  createdAt: string;
};

function mapUser(row: any): AuthUser {
  return {
    id: row.id,
    email: row.email,
    firstName: row.first_name,
    lastName: row.last_name,
    role: row.role,
    status: row.status,
    emailVerified: row.email_verified === 1,
    createdAt: row.created_at,
  };
}

export async function checkRateLimit(env: any, key: string, limit: number, windowSeconds: number): Promise<boolean> {
  const now = new Date();
  const windowStart = new Date(now.getTime() - (now.getTime() % (windowSeconds * 1000))).toISOString();
  const row: any = await env.DB.prepare("SELECT count FROM rate_limits WHERE key = ? AND window_start = ?").bind(key, windowStart).first();
  const count = row?.count || 0;
  if (count >= limit) return false;
  if (row) {
    await env.DB.prepare("UPDATE rate_limits SET count = count + 1 WHERE key = ? AND window_start = ?").bind(key, windowStart).run();
  } else {
    await env.DB.prepare("INSERT INTO rate_limits (id, key, count, window_start) VALUES (?, ?, 1, ?)").bind(crypto.randomUUID(), key, windowStart).run();
  }
  return true;
}

export async function register(env: any, input: any): Promise<{ ok: boolean; errors?: string[]; user?: AuthUser }> {
  const errors: string[] = [];
  if (typeof input.email !== "string" || !input.email.includes("@")) errors.push("valid email is required");
  if (typeof input.password !== "string" || input.password.length < 8) errors.push("password must be at least 8 characters");
  if (typeof input.firstName !== "string" || !input.firstName.trim()) errors.push("firstName is required");
  if (typeof input.lastName !== "string" || !input.lastName.trim()) errors.push("lastName is required");
  if (errors.length) return { ok: false, errors };

  const existing: any = await env.DB.prepare("SELECT id FROM users WHERE email = ?").bind(input.email.toLowerCase()).first();
  if (existing) return { ok: false, errors: ["email already registered"] };

  const id = crypto.randomUUID();
  const passwordHash = await hashPassword(input.password);
  await env.DB.prepare(
    "INSERT INTO users (id, email, password_hash, first_name, last_name, role, status, email_verified) VALUES (?, ?, ?, ?, ?, 'customer', 'active', 0)",
  ).bind(id, input.email.toLowerCase(), passwordHash, input.firstName.trim(), input.lastName.trim()).run();

  const row: any = await env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(id).first();
  return { ok: true, user: mapUser(row) };
}

export async function login(env: any, email: string, password: string): Promise<{ ok: boolean; errors?: string[]; user?: AuthUser }> {
  const row: any = await env.DB.prepare("SELECT * FROM users WHERE email = ?").bind(email.toLowerCase()).first();
  if (!row) return { ok: false, errors: ["invalid credentials"] };
  const valid = await verifyPassword(password, row.password_hash);
  if (!valid) return { ok: false, errors: ["invalid credentials"] };
  if (row.status !== "active") return { ok: false, errors: ["account is not active"] };
  return { ok: true, user: mapUser(row) };
}

export async function createSession(env: any, userId: string): Promise<string> {
  const raw = generateToken();
  const hash = await hashToken(raw);
  const expires = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7).toISOString();
  await env.DB.prepare("INSERT INTO sessions (id, user_id, token_hash, expires_at) VALUES (?, ?, ?, ?)").bind(crypto.randomUUID(), userId, hash, expires).run();
  return raw;
}

export async function getSessionUser(env: any, token: string | null): Promise<AuthUser | null> {
  if (!token) return null;
  const hash = await hashToken(token);
  const row: any = await env.DB.prepare(
    "SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?",
  ).bind(hash, new Date().toISOString()).first();
  if (!row) return null;
  await env.DB.prepare("UPDATE sessions SET last_seen_at = ? WHERE token_hash = ?").bind(new Date().toISOString(), hash).run();
  return mapUser(row);
}

export async function deleteSession(env: any, token: string | null): Promise<void> {
  if (!token) return;
  const hash = await hashToken(token);
  await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(hash).run();
}

export async function requestPasswordReset(env: any, email: string): Promise<{ ok: boolean }> {
  const row: any = await env.DB.prepare("SELECT id FROM users WHERE email = ?").bind(email.toLowerCase()).first();
  if (!row) return { ok: true }; // do not reveal
  const token = generateToken();
  const hash = await hashToken(token);
  const expires = new Date(Date.now() + 1000 * 60 * 30).toISOString();
  await env.DB.prepare("INSERT INTO auth_tokens (id, user_id, type, token_hash, expires_at) VALUES (?, ?, 'password_reset', ?, ?)").bind(crypto.randomUUID(), row.id, hash, expires).run();
  // Email delivery requires an integration; token is not returned in production.
  return { ok: true };
}

export async function confirmPasswordReset(env: any, token: string, newPassword: string): Promise<{ ok: boolean; errors?: string[] }> {
  if (typeof newPassword !== "string" || newPassword.length < 8) return { ok: false, errors: ["password must be at least 8 characters"] };
  const hash = await hashToken(token);
  const row: any = await env.DB.prepare(
    "SELECT * FROM auth_tokens WHERE token_hash = ? AND type = 'password_reset' AND used_at IS NULL AND expires_at > ?",
  ).bind(hash, new Date().toISOString()).first();
  if (!row) return { ok: false, errors: ["invalid or expired token"] };
  const passwordHash = await hashPassword(newPassword);
  await env.DB.prepare("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?").bind(passwordHash, new Date().toISOString(), row.user_id).run();
  await env.DB.prepare("UPDATE auth_tokens SET used_at = ? WHERE id = ?").bind(new Date().toISOString(), row.id).run();
  await env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(row.user_id).run();
  return { ok: true };
}

export async function requestEmailVerification(env: any, userId: string): Promise<{ ok: boolean }> {
  const token = generateToken();
  const hash = await hashToken(token);
  const expires = new Date(Date.now() + 1000 * 60 * 60 * 24).toISOString();
  await env.DB.prepare("INSERT INTO auth_tokens (id, user_id, type, token_hash, expires_at) VALUES (?, ?, 'email_verification', ?, ?)").bind(crypto.randomUUID(), userId, hash, expires).run();
  return { ok: true };
}

export async function confirmEmailVerification(env: any, token: string): Promise<{ ok: boolean; errors?: string[] }> {
  const hash = await hashToken(token);
  const row: any = await env.DB.prepare(
    "SELECT * FROM auth_tokens WHERE token_hash = ? AND type = 'email_verification' AND used_at IS NULL AND expires_at > ?",
  ).bind(hash, new Date().toISOString()).first();
  if (!row) return { ok: false, errors: ["invalid or expired token"] };
  await env.DB.prepare("UPDATE users SET email_verified = 1, updated_at = ? WHERE id = ?").bind(new Date().toISOString(), row.user_id).run();
  await env.DB.prepare("UPDATE auth_tokens SET used_at = ? WHERE id = ?").bind(new Date().toISOString(), row.id).run();
  return { ok: true };
}
