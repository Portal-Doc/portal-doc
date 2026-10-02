import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '../auth/auth.decorators';
import { DbService } from '../store/db.service';
import type { Clinic, Professional } from '../domain/models';

@ApiTags('meta')
@Public()
@Controller()
export class MetaController {
  constructor(private readonly db: DbService) {}

  @Get('health')
  health() {
    return { ok: true, seededAt: this.db.data.seededAt };
  }

  @Get('clinic')
  clinic(): Clinic {
    return this.db.data.clinic;
  }

  @Get('professionals')
  professionals(): Professional[] {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    return this.db.data.professionals.map(({ email, password, ...p }) => p);
  }
}
