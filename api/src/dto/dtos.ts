import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ArrayMaxSize, IsArray, IsBoolean, IsEmail, IsIn, IsInt, IsISO8601, IsOptional, IsString, Length, Max, MaxLength, Min, MinLength, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import type { Actor, InquiryCategory, Instruction } from '../domain/models';

const ACTORS: Actor[] = ['clinic', 'patient', 'none'];
const CATEGORIES: InquiryCategory[] = ['symptom', 'appointment', 'documents', 'treatment', 'billing', 'other'];

export class PatientLoginDto {
  @ApiProperty({ example: 'maria.garcia@email.com' }) @IsEmail() email!: string;
  @ApiProperty({ example: '123456' }) @IsString() @Length(6, 6) code!: string;
}
export class ClinicLoginDto {
  @ApiProperty({ example: 'elena.lopez@clinicamediterranea.es' }) @IsEmail() email!: string;
  @ApiProperty({ example: 'demo' }) @IsString() @MinLength(1) password!: string;
}

export class CreateInquiryBody {
  @ApiProperty({ enum: CATEGORIES }) @IsIn(CATEGORIES) category!: InquiryCategory;
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(120) reason!: string;
  @ApiPropertyOptional({ minimum: 0, maximum: 10 }) @IsOptional() @IsInt() @Min(0) @Max(10) severity?: number;
  @ApiProperty() @IsString() @MaxLength(4000) text!: string;
}
export class MessageBody {
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(4000) text!: string;
}
export class ReplyBody extends MessageBody {
  @ApiPropertyOptional() @IsOptional() @IsBoolean() close?: boolean;
}
export class UpdateInquiryBody {
  @ApiPropertyOptional({ enum: ['open', 'answered', 'closed'] }) @IsOptional() @IsIn(['open', 'answered', 'closed']) status?: 'open' | 'answered' | 'closed';
  @ApiPropertyOptional() @IsOptional() @IsString() assignedTo?: string;
}

export class CreateCheckInBody {
  @ApiProperty({ minimum: 0, maximum: 10 }) @IsInt() @Min(0) @Max(10) pain!: number;
  @ApiPropertyOptional({ minimum: 1, maximum: 5 }) @IsOptional() @IsInt() @Min(1) @Max(5) wellbeing?: number;
  @ApiProperty({ type: [String] }) @IsArray() @ArrayMaxSize(12) @IsString({ each: true }) symptoms!: string[];
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(1000) note?: string;
}

export class ToggleActionBody {
  @ApiProperty() @IsBoolean() done!: boolean;
}

export class UpdateStatusBody {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(140) headline?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(600) detail?: string;
  @ApiPropertyOptional({ enum: ACTORS }) @IsOptional() @IsIn(ACTORS) actor?: Actor;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(240) nextStep?: string;
  @ApiPropertyOptional() @IsOptional() @IsISO8601() estimatedDate?: string;
}

export class CreatePatientBody {
  @ApiProperty() @IsString() @MinLength(1) firstName!: string;
  @ApiProperty() @IsString() @MinLength(1) lastName!: string;
  @ApiPropertyOptional({ example: '1985-04-12' }) @IsOptional() @IsISO8601() birthDate?: string;
  @ApiProperty() @IsString() phone!: string;
  @ApiProperty() @IsEmail() email!: string;
  @ApiProperty() @IsString() templateId!: string;
  @ApiPropertyOptional({ description: 'Si falta, se usa el profesional de la sesión' }) @IsOptional() @IsString() professionalId?: string;
}

export class CreateInstructionBody {
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(120) title!: string;
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(4000) body!: string;
  @ApiProperty({ enum: ['preparation', 'aftercare', 'medication', 'general'] }) @IsIn(['preparation', 'aftercare', 'medication', 'general']) category!: Instruction['category'];
  @ApiPropertyOptional() @IsOptional() @IsBoolean() important?: boolean;
}

export class CreateActionBody {
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(200) label!: string;
  @ApiProperty({ enum: ACTORS }) @IsIn(ACTORS) owner!: Actor;
  @ApiPropertyOptional() @IsOptional() @IsISO8601() dueDate?: string;
}

export class CreateAppointmentBody {
  @ApiProperty() @IsISO8601() date!: string;
  @ApiProperty() @IsInt() @Min(5) @Max(600) durationMin!: number;
  @ApiProperty() @IsString() @MinLength(1) title!: string;
  @ApiProperty() @IsString() professionalId!: string;
  @ApiProperty() @IsString() location!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() preparation?: string;
}

export class StageTemplateBody {
  @ApiPropertyOptional() @IsOptional() @IsString() key?: string;
  @ApiProperty() @IsString() @MinLength(1) title!: string;
  @ApiProperty() @IsString() description!: string;
  @ApiProperty() @IsInt() @Min(0) @Max(720) typicalDays!: number;
  @ApiProperty() @IsString() defaultHeadline!: string;
  @ApiProperty({ enum: ACTORS }) @IsIn(ACTORS) defaultActor!: Actor;
  @ApiProperty({ type: [String] }) @IsArray() @IsString({ each: true }) patientInstructions!: string[];
}

export class TemplateBody {
  @ApiPropertyOptional() @IsOptional() @IsString() id?: string;
  @ApiProperty() @IsString() @MinLength(1) name!: string;
  @ApiProperty() @IsString() specialty!: string;
  @ApiProperty() @IsString() color!: string;
  @ApiProperty() @IsString() icon!: string;
  @ApiProperty({ type: [StageTemplateBody] }) @IsArray() @ValidateNested({ each: true }) @Type(() => StageTemplateBody) stages!: StageTemplateBody[];
  @ApiPropertyOptional() @IsOptional() @IsInt() activePatients?: number;
}
