import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { initials } from '../core/format';

@Component({
  selector: 'pd-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="avatar" [style.--size.px]="size()" [style.background]="color() || '#5B6B73'" [title]="name()">{{ text() }}</span>`,
  host: { style: 'display:inline-flex' },
})
export class AvatarComponent {
  readonly name = input('');
  readonly color = input<string | undefined>('');
  readonly size = input(32);
  readonly label = input<string | undefined>(undefined);
  readonly text = computed(() => this.label() || initials(this.name()));
}
