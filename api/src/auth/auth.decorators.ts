import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import type { TokenPayload } from './token.service';

export const IS_PUBLIC = 'isPublic';
export const ROLES = 'roles';

export const Public = () => SetMetadata(IS_PUBLIC, true);
export const Roles = (...roles: TokenPayload['role'][]) => SetMetadata(ROLES, roles);

export const CurrentUser = createParamDecorator((_: unknown, ctx: ExecutionContext): TokenPayload => {
  return ctx.switchToHttp().getRequest<{ user: TokenPayload }>().user;
});
