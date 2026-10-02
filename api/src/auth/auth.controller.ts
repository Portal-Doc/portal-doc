import { Body, Controller, HttpCode, Post, UnauthorizedException } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { DbService } from '../store/db.service';
import { ClinicLoginDto, PatientLoginDto } from '../dto/dtos';
import { Public } from './auth.decorators';
import { TokenService } from './token.service';
import type { AuthSession } from '../domain/models';

@ApiTags('auth')
@Public()
@Controller('auth')
export class AuthController {
  constructor(
    private readonly db: DbService,
    private readonly tokens: TokenService,
  ) {}

  @Post('patient/login')
  @HttpCode(200)
  patientLogin(@Body() dto: PatientLoginDto): AuthSession {
    const p = this.db.data.patients.find((x) => x.email.toLowerCase() === dto.email.toLowerCase());
    if (!p || p.loginCode !== dto.code) throw new UnauthorizedException('Email o código incorrectos');
    return { token: this.tokens.sign('patient', p.id), role: 'patient', userId: p.id, displayName: `${p.firstName} ${p.lastName}` };
  }

  @Post('clinic/login')
  @HttpCode(200)
  clinicLogin(@Body() dto: ClinicLoginDto): AuthSession {
    const pro = this.db.data.professionals.find((x) => x.email.toLowerCase() === dto.email.toLowerCase());
    if (!pro || pro.password !== dto.password) throw new UnauthorizedException('Email o contraseña incorrectos');
    return { token: this.tokens.sign('clinic', pro.id), role: 'clinic', userId: pro.id, displayName: pro.name };
  }
}
