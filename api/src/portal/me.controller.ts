import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser, Roles } from '../auth/auth.decorators';
import type { TokenPayload } from '../auth/token.service';
import { CreateCheckInBody, CreateInquiryBody, MessageBody, ToggleActionBody } from '../dto/dtos';
import { InquiriesService } from '../domain/inquiries.service';
import { PatientsService } from '../domain/patients.service';

/** API de la app del paciente: todo se resuelve a partir del token */
@ApiTags('paciente')
@ApiBearerAuth()
@Roles('patient')
@Controller('me')
export class MeController {
  constructor(
    private readonly patients: PatientsService,
    private readonly inquiries: InquiriesService,
  ) {}

  @Get()
  me(@CurrentUser() u: TokenPayload) {
    return this.patients.patient(u.sub);
  }

  @Get('journey')
  journey(@CurrentUser() u: TokenPayload) {
    return this.patients.journeyOfPatient(u.sub);
  }

  @Patch('actions/:actionId')
  toggleAction(@CurrentUser() u: TokenPayload, @Param('actionId') actionId: string, @Body() body: ToggleActionBody) {
    const j = this.patients.journeyOfPatient(u.sub);
    return this.patients.toggleAction(j.id, actionId, body.done, true);
  }

  @Post('instructions/:id/read')
  read(@CurrentUser() u: TokenPayload, @Param('id') id: string) {
    const j = this.patients.journeyOfPatient(u.sub);
    return this.patients.markInstructionRead(j.id, id);
  }

  @Get('inquiries')
  myInquiries(@CurrentUser() u: TokenPayload) {
    return this.inquiries.forPatient(u.sub);
  }

  @Post('inquiries')
  createInquiry(@CurrentUser() u: TokenPayload, @Body() body: CreateInquiryBody) {
    return this.inquiries.create(u.sub, body);
  }

  @Post('inquiries/:id/messages')
  message(@CurrentUser() u: TokenPayload, @Param('id') id: string, @Body() body: MessageBody) {
    return this.inquiries.patientMessage(u.sub, id, body.text);
  }

  @Get('checkins')
  checkins(@CurrentUser() u: TokenPayload) {
    return this.patients.checkins(u.sub);
  }

  @Post('checkins')
  addCheckin(@CurrentUser() u: TokenPayload, @Body() body: CreateCheckInBody) {
    return this.patients.addCheckin(u.sub, body);
  }
}
