import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ACTOR_LABEL, ACTOR_LONG } from '../core/format';
import { Actor } from '../core/models';

@Component({
  selector: 'pd-actor-chip',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="chip" [class.sm]="small()" [class]="'actor-' + actor()" [title]="long()"><span class="dot"></span>{{ text() }}</span>`,
  host: { style: 'display:inline-flex' },
})
export class ActorChipComponent {
  readonly actor = input.required<Actor>();
  readonly small = input(false);
  readonly verbose = input(false);
  readonly long = computed(() => ACTOR_LONG[this.actor()]);
  readonly text = computed(() => (this.verbose() ? ACTOR_LONG[this.actor()] : ACTOR_LABEL[this.actor()]));
}
