import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { IS_PUBLIC, ROLES } from './auth.decorators';
import { TokenPayload, TokenService } from './token.service';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tokens: TokenService,
  ) {}

  canActivate(ctx: ExecutionContext): boolean {
    const targets = [ctx.getHandler(), ctx.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, targets)) return true;

    const req = ctx.switchToHttp().getRequest<Request & { user?: TokenPayload }>();
    const header = req.headers.authorization ?? '';
    const payload = header.startsWith('Bearer ') ? this.tokens.verify(header.slice(7)) : null;
    if (!payload) throw new UnauthorizedException('Sesión no válida o caducada');

    const roles = this.reflector.getAllAndOverride<TokenPayload['role'][] | undefined>(ROLES, targets);
    if (roles && !roles.includes(payload.role)) throw new ForbiddenException('No tienes acceso a este recurso');
    req.user = payload;
    return true;
  }
}
