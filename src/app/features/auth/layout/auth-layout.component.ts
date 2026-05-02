import { Component, inject } from '@angular/core';
import { RouterOutlet, ChildrenOutletContexts } from '@angular/router';
import { trigger, transition, style, animate, query } from '@angular/animations';
import {
  LucideAngularModule,

  ShieldCheck,
  Cloud,
  ShieldAlert,
  Building2,
  Mail,
  Lock,
  LogIn,
  CheckCircle2,
  AlertCircle,
  LUCIDE_ICONS,
  LucideIconProvider
} from 'lucide-angular';

@Component({
  selector: 'app-auth-layout',
  standalone: true,
  imports: [RouterOutlet, LucideAngularModule],
  animations: [
    trigger('routeFade', [
      transition('* <=> *', [
        query(':enter', [
          style({ opacity: 0, transform: 'translateY(18px)' }),
          animate('380ms cubic-bezier(0.4,0,0.2,1)',
            style({ opacity: 1, transform: 'translateY(0)' }))
        ], { optional: true }),
      ])
    ])
  ],
  template: `
    <div class="auth-root">

      <!-- Animated background orbs -->
      <div class="bg-orb orb-1"></div>
      <div class="bg-orb orb-2"></div>
      <div class="bg-orb orb-3"></div>
      <div class="bg-grid"></div>

      <!-- Topbar -->
      <header class="auth-topbar">
        <div class="topbar-inner">
          <div class="brand">
            <div class="brand-logo">
              <img src="/logo.png" alt="Sync" />
            </div>
            <span class="brand-name">F.U Task</span>
            <span class="brand-pill">ENTERPRISE</span>
          </div>


        </div>
      </header>

      <!-- Routed card -->
      <main class="auth-main">
        <div [@routeFade]="getRouteAnimationData()">
          <router-outlet />
        </div>
      </main>

      <!-- Footer -->
      <footer class="auth-footer">
        <div class="footer-badges">
          <span class="badge">
            <lucide-icon name="shield-check" [size]="11" />
            ENTERPRISE SECURE
          </span>
          <span class="dot">·</span>
          <span class="badge">
            <lucide-icon name="cloud" [size]="11" />
            CLOUD SYNC
          </span>
        </div>
        <p class="copyright">© 2024 F.U Task Management. All rights reserved.</p>
      </footer>
    </div>
  `,
  styleUrl: './auth-layout.component.scss',
  providers: [
    {
      provide: LUCIDE_ICONS,
      multi: true,
      useValue: new LucideIconProvider({
        ShieldCheck, Cloud, ShieldAlert, Building2, Mail, Lock, LogIn, CheckCircle2, AlertCircle
      })
    }
  ]
})
export class AuthLayoutComponent {
  private contexts = inject(ChildrenOutletContexts);

  getRouteAnimationData() {
    return this.contexts.getContext('primary')?.route?.snapshot?.routeConfig?.path || '';
  }
}