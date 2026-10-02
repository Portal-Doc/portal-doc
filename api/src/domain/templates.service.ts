import { Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { DbService } from '../store/db.service';
import type { JourneyTemplate, StageTemplate } from './models';

type TemplateInput = Omit<JourneyTemplate, 'id' | 'stages'> & { id?: string; stages: (Omit<StageTemplate, 'key'> & { key?: string })[] };

const slug = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'etapa';

@Injectable()
export class TemplatesService {
  constructor(private readonly db: DbService) {}

  list(): JourneyTemplate[] {
    return this.db.data.templates.map((t) => this.decorate(t));
  }

  get(id: string): JourneyTemplate {
    const t = this.db.data.templates.find((x) => x.id === id);
    if (!t) throw new NotFoundException('Plantilla no encontrada');
    return this.decorate(t);
  }

  create(input: TemplateInput): JourneyTemplate {
    const t: JourneyTemplate = { ...this.normalize(input), id: `tpl-${randomUUID().slice(0, 8)}` };
    this.db.data.templates.push(t);
    this.db.save();
    return this.decorate(t);
  }

  /** Los cambios aplican a pacientes nuevos; los journeys en curso conservan su copia de etapas */
  update(id: string, input: TemplateInput): JourneyTemplate {
    const idx = this.db.data.templates.findIndex((x) => x.id === id);
    if (idx < 0) throw new NotFoundException('Plantilla no encontrada');
    const t: JourneyTemplate = { ...this.normalize(input), id };
    this.db.data.templates[idx] = t;
    this.db.save();
    return this.decorate(t);
  }

  private normalize(input: TemplateInput): Omit<JourneyTemplate, 'id'> {
    const used = new Set<string>();
    const stages = input.stages.map((s) => {
      let key = s.key?.trim() || slug(s.title);
      while (used.has(key)) key = `${key}-2`;
      used.add(key);
      return { ...s, key, patientInstructions: s.patientInstructions.map((x) => x.trim()).filter(Boolean) };
    });
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { activePatients, id: _id, ...rest } = input;
    return { ...rest, stages };
  }

  private decorate(t: JourneyTemplate): JourneyTemplate {
    const journeys = this.db.data.journeys.filter((j) => j.templateId === t.id);
    return { ...t, activePatients: journeys.filter((j) => !j.stages[j.stages.length - 1].completedAt).length };
  }
}
