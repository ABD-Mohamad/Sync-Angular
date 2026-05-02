// src/app/core/components/unauthorized/unauthorized.component.ts
import { Component, inject, computed } from '@angular/core';
import { Router } from '@angular/router';
import { trigger, style, animate, transition, keyframes } from '@angular/animations';
import {
  LucideAngularModule,
  ShieldOff, LayoutDashboard,
  LUCIDE_ICONS, LucideIconProvider,
} from 'lucide-angular';
import { AuthStore } from '@features/auth/store/auth.store';

@Component({
  selector: 'app-unauthorized',
  standalone: true,
  imports: [LucideAngularModule],
  providers: [
    {
      provide: LUCIDE_ICONS,
      multi: true,
      useValue: new LucideIconProvider({ ShieldOff, LayoutDashboard }),
    },
  ],
  animations: [
    trigger('scaleIn', [
      transition(':enter', [
        animate('420ms ease-out', keyframes([
          style({ opacity: 0, transform: 'scale(0.87)', offset: 0    }),
          style({ opacity: 1, transform: 'scale(1.04)', offset: 0.72 }),
          style({ opacity: 1, transform: 'scale(1)',    offset: 1    }),
        ])),
      ]),
    ]),
  ],
  template: `
    <div class="unauth-page" @scaleIn>

      <div class="unauth-icon-wrap">
        <lucide-icon name="shield-off" [size]="44" />
      </div>

      <h1 class="unauth-code">403</h1>
      <h2 class="unauth-title">Access Denied</h2>

      <p class="unauth-desc">
        You don't have permission to access this page.
      </p>

      <!-- Show the user's current role so they understand why -->
      @if (roleLabel()) {
        <div class="unauth-role-chip">
          Your current role: <strong>{{ roleLabel() }}</strong>
        </div>
      }

      <button class="unauth-btn" (click)="goToDashboard()">
        <lucide-icon name="layout-dashboard" [size]="16" />
        Go to my Dashboard
      </button>

    </div>
  `,
  styles: [`
    :host {
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      background: #f4f6fb;
      font-family: 'DM Sans', sans-serif;
    }

    .unauth-page {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 14px;
      text-align: center;
      padding: 40px 24px;
      max-width: 420px;
      width: 100%;
    }

    .unauth-icon-wrap {
      width: 88px;
      height: 88px;
      border-radius: 50%;
      background: #f1f5f9;
      border: 2px solid #e2e8f0;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 8px;
    }

    .unauth-icon-wrap lucide-icon { color: #94a3b8; }

    .unauth-code {
      font-size: 72px;
      font-weight: 800;
      color: #e2e8f0;
      line-height: 1;
      letter-spacing: -3px;
      margin: 0;
    }

    .unauth-title {
      font-size: 24px;
      font-weight: 700;
      color: #0f172a;
      margin: 0;
    }

    .unauth-desc {
      font-size: 15px;
      color: #64748b;
      line-height: 1.6;
      margin: 0;
    }

    .unauth-role-chip {
      font-size: 13px;
      color: #475569;
      background: #f8f9fc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 8px 16px;

      strong {
        color: #2B3EC6;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.3px;
      }
    }

    .unauth-btn {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-top: 8px;
      padding: 12px 24px;
      background: #2B3EC6;
      color: white;
      font-family: 'DM Sans', sans-serif;
      font-size: 14px;
      font-weight: 600;
      border: none;
      border-radius: 10px;
      cursor: pointer;
      box-shadow: 0 3px 10px rgba(43, 62, 198, 0.3);
      transition: all 0.2s;
    }

    .unauth-btn:hover {
      background: #1e2d9a;
      transform: translateY(-1px);
      box-shadow: 0 5px 16px rgba(43, 62, 198, 0.4);
    }
  `],
})
export class UnauthorizedComponent {
  private store  = inject(AuthStore);
  private router = inject(Router);

  // Human-readable version of the user's current role
  roleLabel = computed(() => {
    if (this.store.isIT())       return 'IT / Senior Manager';
    if (this.store.isDeptHead()) return 'Department Head';
    if (this.store.isAuthenticated()) return 'Unknown role';
    return null;   // not logged in — show nothing
  });

  goToDashboard(): void {
    this.router.navigate(['/dashboard']);
  }
}