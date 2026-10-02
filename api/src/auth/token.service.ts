import { Injectable } from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'node:crypto';

export interface TokenPayload {
  role: 'patient' | 'clinic';
  sub: string;
  exp: number;
}

/** Token firmado HMAC (formato compacto tipo JWT) — demo, sin dependencias externas */
@Injectable()
export class TokenService {
  private readonly secret = process.env.AUTH_SECRET ?? 'portal-doc-dev-secret';
  private readonly ttlMs = 1000 * 60 * 60 * 24 * 30;

  sign(role: TokenPayload['role'], sub: string): string {
    const body = Buffer.from(JSON.stringify({ role, sub, exp: Date.now() + this.ttlMs })).toString('base64url');
    return `${body}.${this.mac(body)}`;
  }

  verify(token: string): TokenPayload | null {
    const [body, sig] = token.split('.');
    if (!body || !sig) return null;
    const expected = Buffer.from(this.mac(body));
    const given = Buffer.from(sig);
    if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
    try {
      const payload = JSON.parse(Buffer.from(body, 'base64url').toString()) as TokenPayload;
      return payload.exp > Date.now() ? payload : null;
    } catch {
      return null;
    }
  }

  private mac(body: string) {
    return createHmac('sha256', this.secret).update(body).digest('base64url');
  }
}
