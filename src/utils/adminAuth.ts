import crypto from 'node:crypto';

export interface AdminEnvConfig {
  username?: string;
  password?: string;
  sessionSecret?: string;
}

interface ClaimedAdminRecord {
  username: string;
  saltHex: string;
  hashHex: string;
}

export interface AdminStatus {
  configured: boolean;
  envConfigured: boolean;
  usernameHint: string;
}

export interface AdminAuthResult {
  token: string;
  username: string;
}

export interface AdminTokenPayload {
  sub: string;
  role: 'admin';
  jti: string;
  iat: number;
  exp: number;
}

const TOKEN_TTL_SECONDS = 60 * 60 * 8;

function timingSafeEqualStrings(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const hashB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function hashPasswordScrypt(password: string, saltHex: string): string {
  return crypto.scryptSync(password, saltHex, 64).toString('hex');
}

export function createAdminAuthService(getEnv: () => AdminEnvConfig) {
  let claimedRecord: ClaimedAdminRecord | null = null;
  const revokedJtis = new Set<string>();
  const ephemeralSecret = crypto.randomBytes(32).toString('hex');

  function getSigningSecret(): string {
    const envSecret = (getEnv().sessionSecret || '').trim();
    return envSecret.length >= 16 ? envSecret : ephemeralSecret;
  }

  function getResolvedEnv(): { envConfigured: boolean; envUsername: string; envPassword: string } {
    const raw = getEnv();
    const envPassword = (raw.password || '').trim();
    const envConfigured = envPassword.length > 0 && envPassword !== 'MY_ADMIN_PASSWORD';
    const envUsername = (raw.username || '').trim() || 'namduong';
    return { envConfigured, envUsername, envPassword };
  }

  function signToken(username: string): string {
    const nowSec = Math.floor(Date.now() / 1000);
    const payload: AdminTokenPayload = {
      sub: username,
      role: 'admin',
      jti: crypto.randomBytes(16).toString('hex'),
      iat: nowSec,
      exp: nowSec + TOKEN_TTL_SECONDS,
    };
    const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
    const signature = crypto
      .createHmac('sha256', getSigningSecret())
      .update(encodedPayload)
      .digest('base64url');
    return `${encodedPayload}.${signature}`;
  }

  function getStatus(): AdminStatus {
    const { envConfigured, envUsername } = getResolvedEnv();
    const configured = envConfigured || claimedRecord !== null;
    const usernameHint = envConfigured
      ? envUsername
      : claimedRecord?.username || envUsername;
    return { configured, envConfigured, usernameHint };
  }

  function bootstrap(username: string, password: string): { ok: true; data: AdminAuthResult } | { ok: false; status: number; error: string } {
    const { envConfigured } = getResolvedEnv();
    if (envConfigured || claimedRecord !== null) {
      return {
        ok: false,
        status: 409,
        error: 'Tài khoản Admin CRM đã được thiết lập trước đó.',
      };
    }
    const cleanUser = username.trim();
    if (cleanUser.length < 3) {
      return {
        ok: false,
        status: 400,
        error: 'Tên đăng nhập Admin phải có ít nhất 3 ký tự.',
      };
    }
    if (password.length < 4) {
      return {
        ok: false,
        status: 400,
        error: 'Mật khẩu Admin phải có ít nhất 4 ký tự.',
      };
    }

    const saltHex = crypto.randomBytes(16).toString('hex');
    const hashHex = hashPasswordScrypt(password, saltHex);
    claimedRecord = { username: cleanUser, saltHex, hashHex };
    return {
      ok: true,
      data: {
        token: signToken(cleanUser),
        username: cleanUser,
      },
    };
  }

  function login(username: string, password: string): { ok: true; data: AdminAuthResult } | { ok: false; status: number; error: string } {
    const { envConfigured, envUsername, envPassword } = getResolvedEnv();
    const cleanUser = username.trim();

    if (!envConfigured && claimedRecord === null) {
      return {
        ok: false,
        status: 409,
        error: 'Tài khoản Admin CRM chưa được thiết lập mật khẩu.',
      };
    }

    if (!cleanUser || !password) {
      return {
        ok: false,
        status: 401,
        error: 'Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.',
      };
    }

    if (envConfigured) {
      const userMatches = timingSafeEqualStrings(cleanUser, envUsername);
      const passMatches = timingSafeEqualStrings(password, envPassword);
      if (!userMatches || !passMatches) {
        return {
          ok: false,
          status: 401,
          error: 'Sai tài khoản hoặc mật khẩu Admin CRM.',
        };
      }
      return {
        ok: true,
        data: { token: signToken(envUsername), username: envUsername },
      };
    }

    // Compare against first-run claimed scrypt record
    const record = claimedRecord!;
    const userMatches = timingSafeEqualStrings(cleanUser, record.username);
    const derivedHex = hashPasswordScrypt(password, record.saltHex);
    const passMatches = crypto.timingSafeEqual(
      Buffer.from(derivedHex, 'hex'),
      Buffer.from(record.hashHex, 'hex')
    );

    if (!userMatches || !passMatches) {
      return {
        ok: false,
        status: 401,
        error: 'Sai tài khoản hoặc mật khẩu Admin CRM.',
      };
    }

    return {
      ok: true,
      data: { token: signToken(record.username), username: record.username },
    };
  }

  function verifyAuthHeader(authHeader: string | undefined): AdminTokenPayload | null {
    if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.slice('Bearer '.length).trim();
    const parts = token.split('.');
    if (parts.length !== 2) return null;

    const [encodedPayload, providedSig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', getSigningSecret())
      .update(encodedPayload)
      .digest('base64url');

    if (!timingSafeEqualStrings(providedSig, expectedSig)) {
      return null;
    }

    try {
      const parsed = JSON.parse(
        Buffer.from(encodedPayload, 'base64url').toString('utf8')
      ) as AdminTokenPayload;
      if (parsed.role !== 'admin' || !parsed.sub || !parsed.jti) return null;
      const nowSec = Math.floor(Date.now() / 1000);
      if (parsed.exp <= nowSec) return null;
      if (revokedJtis.has(parsed.jti)) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  function revokeAuthHeader(authHeader: string | undefined): void {
    const verified = verifyAuthHeader(authHeader);
    if (verified) {
      revokedJtis.add(verified.jti);
    }
  }

  return {
    getStatus,
    bootstrap,
    login,
    verifyAuthHeader,
    revokeAuthHeader,
  };
}
