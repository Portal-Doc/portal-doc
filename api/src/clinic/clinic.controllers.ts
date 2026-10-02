import { Body, Controller, Get, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { CurrentUser, Roles } from '../auth/auth.decorators';
import type { TokenPayload } from '../auth/token.service';
import {
  CreateActionBody,
  CreateAppointmentBody,
  CreateInstructionBody,
  CreatePatientBody,
  ReplyBody,
  TemplateBody,
  ToggleActionBody,
  UpdateInquiryBody,
  UpdateStatusBody,
} from '../dto/dtos';
import { AnalyticsService } from '../domain/analytics.service';
import { InquiriesService } from '../domain/inquiries.service';
import { PatientsService } from '../domain/patients.service';
import { TemplatesService } from '../domain/templates.service';
import type { Actor, Inquiry, Patient } from '../domain/models';

@ApiTags('clínica · pacientes')
@ApiBearerAuth()
@Roles('clinic')
@Controller('patients')
export class PatientsController {
  constructor(
    private readonly patients: PatientsService,
    private readonly inquiries: InquiriesService,
  ) {}

  @Get()
  @ApiQuery({ name: 'q', required: false })
  @ApiQuery({ name: 'actor', required: false, enum: ['clinic', 'patient', 'none'] })
  @ApiQuery({ name: 'attention', required: false, enum: ['none', 'low', 'high'] })
  @ApiQuery({ name: 'templateId', required: false })
  list(@Query('q') q?: string, @Query('actor') actor?: Actor, @Query('attention') attention?: Patient['attention'], @Query('templateId') templateId?: string) {
    return this.patients.summaries({ q, actor, attention, templateId });
  }

  @Post()
  create(@Body() body: CreatePatientBody, @CurrentUser() u: TokenPayload) {
    return this.patients.create(body, u.sub);
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.patients.patient(id);
  }

  @Get(':id/journey')
  journey(@Param('id') id: string) {
    return this.patients.journeyOfPatient(id);
  }

  @Get(':id/checkins')
  checkins(@Param('id') id: string) {
    return this.patients.checkins(id);
  }

  @Get(':id/inquiries')
  patientInquiries(@Param('id') id: string) {
    this.patients.patient(id);
    return this.inquiries.forPatient(id);
  }
}

@ApiTags('clínica · journeys')
@ApiBearerAuth()
@Roles('clinic')
@Controller('journeys')
export class JourneysController {
  constructor(private readonly patients: PatientsService) {}

  @Post(':id/advance')
  advance(@Param('id') id: string, @CurrentUser() u: TokenPayload) {
    return this.patients.move(id, 1, u.sub);
  }

  @Post(':id/back')
  back(@Param('id') id: string, @CurrentUser() u: TokenPayload) {
    return this.patients.move(id, -1, u.sub);
  }

  @Patch(':id/status')
  status(@Param('id') id: string, @Body() body: UpdateStatusBody, @CurrentUser() u: TokenPayload) {
    return this.patients.updateStatus(id, body, u.sub);
  }

  @Post(':id/instructions')
  instruction(@Param('id') id: string, @Body() body: CreateInstructionBody) {
    return this.patients.addInstruction(id, body);
  }

  @Post(':id/actions')
  action(@Param('id') id: string, @Body() body: CreateActionBody) {
    return this.patients.addAction(id, body);
  }

  @Patch(':id/actions/:actionId')
  toggle(@Param('id') id: string, @Param('actionId') actionId: string, @Body() body: ToggleActionBody) {
    return this.patients.toggleAction(id, actionId, body.done);
  }

  @Post(':id/appointments')
  appointment(@Param('id') id: string, @Body() body: CreateAppointmentBody) {
    return this.patients.addAppointment(id, body);
  }
}

@ApiTags('clínica · consultas')
@ApiBearerAuth()
@Roles('clinic')
@Controller('inquiries')
export class InquiriesController {
  constructor(private readonly inquiries: InquiriesService) {}

  @Get()
  @ApiQuery({ name: 'status', required: false, enum: ['open', 'answered', 'closed'] })
  list(@Query('status') status?: Inquiry['status']) {
    return this.inquiries.all(status);
  }

  @Post(':id/reply')
  reply(@Param('id') id: string, @Body() body: ReplyBody, @CurrentUser() u: TokenPayload) {
    return this.inquiries.reply(id, body, u.sub);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() body: UpdateInquiryBody) {
    return this.inquiries.update(id, body);
  }
}

@ApiTags('clínica · plantillas')
@ApiBearerAuth()
@Roles('clinic')
@Controller('templates')
export class TemplatesController {
  constructor(private readonly templates: TemplatesService) {}

  @Get()
  list() {
    return this.templates.list();
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.templates.get(id);
  }

  @Post()
  create(@Body() body: TemplateBody) {
    return this.templates.create(body);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() body: TemplateBody) {
    return this.templates.update(id, body);
  }
}

@ApiTags('clínica · analytics')
@ApiBearerAuth()
@Roles('clinic')
@Controller()
export class AnalyticsController {
  constructor(
    private readonly analytics: AnalyticsService,
    private readonly patients: PatientsService,
  ) {}

  @Get('analytics/overview')
  overview() {
    return this.analytics.overview();
  }

  @Get('activity')
  @ApiQuery({ name: 'limit', required: false })
  activity(@Query('limit') limit?: string) {
    return this.patients.activity(limit ? Number(limit) || 20 : 20);
  }
}
