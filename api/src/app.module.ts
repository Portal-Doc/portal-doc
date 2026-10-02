import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuthController } from './auth/auth.controller';
import { AuthGuard } from './auth/auth.guard';
import { TokenService } from './auth/token.service';
import { AnalyticsController, InquiriesController, JourneysController, PatientsController, TemplatesController } from './clinic/clinic.controllers';
import { AnalyticsService } from './domain/analytics.service';
import { InquiriesService } from './domain/inquiries.service';
import { PatientsService } from './domain/patients.service';
import { TemplatesService } from './domain/templates.service';
import { MeController } from './portal/me.controller';
import { MetaController } from './portal/meta.controller';
import { StoreModule } from './store/store.module';

@Module({
  imports: [StoreModule],
  controllers: [AuthController, MetaController, MeController, PatientsController, JourneysController, InquiriesController, TemplatesController, AnalyticsController],
  providers: [TokenService, PatientsService, InquiriesService, TemplatesService, AnalyticsService, { provide: APP_GUARD, useClass: AuthGuard }],
})
export class AppModule {}
