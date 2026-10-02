import { Actor } from '../../core/models';

export interface StatusDraft {
  headline: string;
  detail: string;
  actor: Actor;
  nextStep: string;
  estimatedDate: string; // yyyy-mm-dd
}
