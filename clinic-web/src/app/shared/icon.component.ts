import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import {
  Activity, ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ArrowUpDown, Baby, Bandage, Bell, Bone, Brain,
  BriefcaseMedical, Building2, Calendar, CalendarClock, CalendarDays, CalendarPlus, ChartBar, ChartColumn, Check,
  ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Circle, CircleAlert, CircleCheck, CircleDot, CircleX,
  ClipboardList, Clock, Command, CornerDownLeft, CreditCard, Ear, Ellipsis, Eye, EyeOff, FileCheck, FileText, Flag,
  Footprints, Frown, Funnel, Gauge, Glasses, GripVertical, Hand, Heart, HeartPulse, Hospital, Hourglass, Inbox, Info,
  Layers, LayoutDashboard, Lightbulb, ListChecks, Lock, LogOut, LucideIconData, Mail, MapPin, Meh, Menu,
  MessageCircle, MessageSquare, MessagesSquare, Microscope, Minus, PanelLeft, Paperclip, Pencil, PersonStanding,
  Phone, PhoneOff, Pill, Plus, Reply, RotateCcw, Route, Save, ScanEye, ScanFace, Scissors, Search, Send, Settings,
  ShieldCheck, Smartphone, Smile, SmilePlus, Sparkles, Stethoscope, Syringe, Thermometer, Timer, Trash2,
  TrendingDown, TrendingUp, TriangleAlert, User, UserPlus, Users, X, Zap,
} from 'lucide-angular';

const ICONS: Record<string, LucideIconData> = {
  activity: Activity, 'arrow-down': ArrowDown, 'arrow-left': ArrowLeft, 'arrow-right': ArrowRight,
  'arrow-up': ArrowUp, 'arrow-up-down': ArrowUpDown, baby: Baby, bandage: Bandage, bell: Bell, bone: Bone,
  brain: Brain, 'briefcase-medical': BriefcaseMedical, building: Building2, calendar: Calendar,
  'calendar-clock': CalendarClock, 'calendar-days': CalendarDays, 'calendar-plus': CalendarPlus,
  'chart-bar': ChartBar, 'chart-column': ChartColumn, check: Check, 'chevron-down': ChevronDown,
  'chevron-left': ChevronLeft, 'chevron-right': ChevronRight, 'chevron-up': ChevronUp, circle: Circle,
  'circle-alert': CircleAlert, 'circle-check': CircleCheck, 'circle-dot': CircleDot, 'circle-x': CircleX,
  'clipboard-list': ClipboardList, clock: Clock, command: Command, 'corner-down-left': CornerDownLeft,
  'credit-card': CreditCard, ear: Ear, ellipsis: Ellipsis, eye: Eye, 'eye-off': EyeOff, 'file-check': FileCheck,
  'file-text': FileText, flag: Flag, footprints: Footprints, frown: Frown, funnel: Funnel, gauge: Gauge,
  glasses: Glasses, grip: GripVertical, hand: Hand, heart: Heart, 'heart-pulse': HeartPulse, hospital: Hospital,
  hourglass: Hourglass, inbox: Inbox, info: Info, layers: Layers, 'layout-dashboard': LayoutDashboard,
  lightbulb: Lightbulb, 'list-checks': ListChecks, lock: Lock, 'log-out': LogOut, mail: Mail, 'map-pin': MapPin,
  meh: Meh, menu: Menu, 'message-circle': MessageCircle, 'message-square': MessageSquare,
  'messages-square': MessagesSquare, microscope: Microscope, minus: Minus, 'panel-left': PanelLeft,
  paperclip: Paperclip, pencil: Pencil, 'person-standing': PersonStanding, phone: Phone, 'phone-off': PhoneOff,
  pill: Pill, plus: Plus, reply: Reply, 'rotate-ccw': RotateCcw, route: Route, save: Save, 'scan-eye': ScanEye,
  'scan-face': ScanFace, scissors: Scissors, search: Search, send: Send, settings: Settings,
  'shield-check': ShieldCheck, smartphone: Smartphone, smile: Smile, 'smile-plus': SmilePlus, sparkles: Sparkles,
  stethoscope: Stethoscope, syringe: Syringe, thermometer: Thermometer, timer: Timer, trash: Trash2,
  'trending-down': TrendingDown, 'trending-up': TrendingUp, 'triangle-alert': TriangleAlert, user: User,
  'user-plus': UserPlus, users: Users, x: X, zap: Zap,
};

/** Alias para nombres de icono que pueda traer la API (plantillas de journey). */
const ALIASES: Record<string, string> = {
  tooth: 'smile', dental: 'smile', implant: 'smile', teeth: 'smile', orthodontics: 'smile-plus',
  aligner: 'smile-plus', eye: 'eye', vision: 'scan-eye', ophthalmology: 'scan-eye', knee: 'bone', bone: 'bone',
  trauma: 'bone', orthopedics: 'bone', fertility: 'baby', ivf: 'baby', pregnancy: 'baby', heart: 'heart',
  cardiology: 'heart-pulse', surgery: 'scissors', aesthetic: 'sparkles', aesthetics: 'sparkles',
  dermatology: 'sparkles', skin: 'sparkles', physio: 'person-standing', physiotherapy: 'person-standing',
  rehab: 'footprints', hearing: 'ear', neuro: 'brain', medical: 'briefcase-medical', 'check-circle': 'circle-check',
  'alert-triangle': 'triangle-alert', 'alert-circle': 'circle-alert', 'bar-chart': 'chart-bar',
  'trash-2': 'trash', filter: 'funnel', 'more-horizontal': 'ellipsis', 'building-2': 'building',
};

export function hasIcon(name: string): boolean {
  return !!(ICONS[name] || ALIASES[name]);
}

function esc(v: string | number): string {
  return String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

@Component({
  selector: 'pd-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '',
  host: {
    '[innerHTML]': 'svg()',
    '[style.width.px]': 'size()',
    '[style.height.px]': 'size()',
    'aria-hidden': 'true',
    style: 'display:inline-flex;flex-shrink:0;line-height:0',
  },
})
export class IconComponent {
  private sanitizer = inject(DomSanitizer);
  readonly name = input.required<string>();
  readonly size = input(16);
  readonly stroke = input(2);

  readonly svg = computed<SafeHtml>(() => {
    const key = (this.name() || '').toLowerCase();
    const data = ICONS[key] ?? ICONS[ALIASES[key] ?? ''] ?? ICONS['route']!;
    const children = data
      .map(([tag, attrs]) => `<${tag} ${Object.entries(attrs).map(([k, v]) => `${k}="${esc(v)}"`).join(' ')}/>`)
      .join('');
    const s = this.size();
    // Contenido estático de la librería de iconos: seguro para innerHTML.
    return this.sanitizer.bypassSecurityTrustHtml(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${this.stroke()}" stroke-linecap="round" stroke-linejoin="round">${children}</svg>`,
    );
  });
}
