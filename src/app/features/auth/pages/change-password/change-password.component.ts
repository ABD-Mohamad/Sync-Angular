// src/app/features/auth/pages/change-password/change-password.component.ts
import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule }  from '@angular/common';
import { FormsModule }   from '@angular/forms';
import { Router }        from '@angular/router';
import { trigger, style, animate, transition } from '@angular/animations';

import { PasswordModule }    from 'primeng/password';
import { ButtonModule }      from 'primeng/button';
import { MessageModule }     from 'primeng/message';
import { ToastModule }       from 'primeng/toast';
import { MessageService }    from 'primeng/api';
import { ProgressBarModule } from 'primeng/progressbar';
import {
  LucideAngularModule,
  Lock, ShieldCheck, CheckCircle2, AlertCircle,
  LUCIDE_ICONS, LucideIconProvider,
} from 'lucide-angular';

import { AuthApiService }       from '../../services/auth-api.service';   // ← was AuthRepository
import { AuthStore }            from '../../store/auth.store';
import { ChangePasswordPayload } from '../../models/auth-response.model';  // ← moved from repository

// ── Password Strength Evaluation ────────────────────────────────────────────

interface PasswordStrength { score: number; label: string; color: string; }

function evaluatePassword(pw: string): PasswordStrength {
  let score = 0;
  if (!pw) return { score: 0, label: 'Too short', color: '#ef4444' };
  if (pw.length >= 8)            score++;
  if (/[A-Z]/.test(pw))         score++;
  if (/[0-9]/.test(pw))         score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  const labels = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'];
  const colors = ['#ef4444', '#ef4444', '#f59e0b', '#10b981', '#10b981'];
  return { score, label: labels[score], color: colors[score] };
}

// ── Component ────────────────────────────────────────────────────────────────

@Component({
  selector: 'app-change-password',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    PasswordModule, ButtonModule, MessageModule, ToastModule, ProgressBarModule,
    LucideAngularModule,
  ],
  providers: [
    MessageService,
    {
      provide: LUCIDE_ICONS, multi: true,
      useValue: new LucideIconProvider({ Lock, ShieldCheck, CheckCircle2, AlertCircle }),
    },
  ],
  animations: [
    trigger('cardEnter', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(24px) scale(0.98)' }),
        animate('450ms cubic-bezier(0.34,1.56,0.64,1)',
          style({ opacity: 1, transform: 'translateY(0) scale(1)' })),
      ]),
    ]),
    trigger('fadeSlide', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(-8px)', height: 0, overflow: 'hidden' }),
        animate('240ms ease-out',
          style({ opacity: 1, transform: 'translateY(0)', height: '*' })),
      ]),
      transition(':leave', [
        animate('180ms ease-in',
          style({ opacity: 0, transform: 'translateY(-6px)', height: 0 })),
      ]),
    ]),
    trigger('successPop', [
      transition(':enter', [
        style({ opacity: 0, transform: 'scale(0.85)' }),
        animate('400ms cubic-bezier(0.34,1.56,0.64,1)',
          style({ opacity: 1, transform: 'scale(1)' })),
      ]),
    ]),
  ],
  template: `
    <p-toast position="top-center" />

    <div class="cp-wrap" @cardEnter>
      <div class="glass-card" [class.card-shake]="shaking()">

        @if (success()) {
          <div class="success-state" @successPop>
            <div class="success-ring">
              <lucide-icon name="check-circle-2" [size]="40" />
            </div>
            <h2 class="success-title">Password Updated!</h2>
            <p class="success-sub">Redirecting you to your dashboard…</p>
            <div class="redirect-bar">
              <div class="redirect-progress"></div>
            </div>
          </div>
        } @else {

          <div class="card-hero">
            <img src="/logo.png" alt="Sync" class="hero-logo" />
            <h1 class="card-title">Set Up Your Account</h1>
            <p class="card-sub">YOUR INSTITUTION, UNIFIED</p>
            <p class="card-desc">Please update your credentials to secure your account.</p>
          </div>

          @if (error()) {
            <div class="inline-error" @fadeSlide>
              <lucide-icon name="alert-circle" [size]="14" />
              {{ error() }}
            </div>
          }

          <form (ngSubmit)="onSubmit()" novalidate class="auth-form">

            <!-- Old Password -->
            <div class="field">
              <label class="field-label">Old Password</label>
              <div class="input-shell">
                <lucide-icon name="lock" [size]="15" class="field-icon" />
                <!--
                  WritableSignal cannot be reassigned by [(ngModel)].
                  Use explicit [ngModel] + (ngModelChange) so signal.set() is called.
                -->
                <p-password
                  [ngModel]="oldPassword()"
                  (ngModelChange)="oldPassword.set($event)"
                  name="oldPassword"
                  placeholder="Enter current password"
                  [feedback]="false" [toggleMask]="true"
                  styleClass="prime-password"
                  inputStyleClass="prime-input--password"
                  autocomplete="current-password"
                />
              </div>
            </div>

            <!-- New Password -->
            <div class="field">
              <label class="field-label">New Password</label>
              <div class="input-shell">
                <lucide-icon name="lock" [size]="15" class="field-icon" />
                <p-password
                  [ngModel]="newPassword()"
                  (ngModelChange)="newPassword.set($event)"
                  name="newPassword"
                  placeholder="Create a strong password"
                  [feedback]="false" [toggleMask]="true"
                  styleClass="prime-password"
                  inputStyleClass="prime-input--password"
                  autocomplete="new-password"
                />
              </div>

              @if (newPassword()) {
                <div class="strength-meter" @fadeSlide>
                  <div class="strength-bar">
                    <div class="strength-fill"
                         [style.width.%]="(passwordStrength().score / 4) * 100"
                         [style.background]="passwordStrength().color">
                    </div>
                  </div>
                  <span class="strength-label" [style.color]="passwordStrength().color">
                    {{ passwordStrength().label }}
                  </span>
                </div>
                <ul class="requirements">
                  <li [class.met]="newPassword().length >= 8">At least 8 characters</li>
                  <li [class.met]="/[A-Z]/.test(newPassword())">One uppercase letter</li>
                  <li [class.met]="/[0-9]/.test(newPassword())">One number</li>
                  <li [class.met]="/[^A-Za-z0-9]/.test(newPassword())">One special character</li>
                </ul>
              }
            </div>

            <!-- Confirm Password -->
            <div class="field">
              <label class="field-label">Confirm New Password</label>
              <div class="input-shell" [class.match-active]="passwordsMatch()">
                <lucide-icon
                  [name]="passwordsMatch() ? 'check-circle-2' : 'lock'"
                  [size]="15" class="field-icon"
                  [class.icon-match]="passwordsMatch()"
                />
                <p-password
                  [ngModel]="confirmPassword()"
                  (ngModelChange)="confirmPassword.set($event)"
                  name="confirmPassword"
                  placeholder="Re-enter new password"
                  [feedback]="false" [toggleMask]="true"
                  styleClass="prime-password"
                  inputStyleClass="prime-input--password"
                  autocomplete="new-password"
                />
              </div>
              @if (confirmPassword() && !passwordsMatch()) {
                <p class="mismatch-hint" @fadeSlide>Passwords don't match yet</p>
              }
            </div>

            <p-button
              type="submit"
              label="Complete Registration"
              icon="pi pi-check-circle"
              iconPos="right"
              [loading]="loading()"
              [disabled]="!canSubmit()"
              styleClass="submit-btn"
              [fluid]="true"
            />

          </form>
        }
      </div>
    </div>
  `,
  styleUrl: './change-password.component.scss',
})
export class ChangePasswordComponent {
  private readonly authApi = inject(AuthApiService);   // ← was AuthRepository
  private readonly store   = inject(AuthStore);
  private readonly router  = inject(Router);
  private readonly toast   = inject(MessageService);

  readonly oldPassword     = signal('');
  readonly newPassword     = signal('');
  readonly confirmPassword = signal('');
  readonly loading         = signal(false);
  readonly error           = signal<string | null>(null);
  readonly success         = signal(false);
  readonly shaking         = signal(false);

  readonly passwordsMatch = computed(() =>
    !!this.confirmPassword() && this.newPassword() === this.confirmPassword()
  );

  readonly passwordStrength = computed(() => evaluatePassword(this.newPassword()));

  readonly canSubmit = computed(() =>
    this.passwordStrength().score >= 3 &&
    this.passwordsMatch() &&
    !!this.oldPassword() &&
    this.newPassword().length >= 8
  );

  onSubmit(): void {
    if (!this.canSubmit()) {
      this.error.set('Please meet all password requirements first.');
      this.triggerShake();
      return;
    }

    this.loading.set(true);
    this.error.set(null);

    // camelCase payload — caseInterceptor converts to snake_case for Django
    const payload: ChangePasswordPayload = {
      oldPassword:     this.oldPassword(),
      newPassword:     this.newPassword(),
      confirmPassword: this.confirmPassword(),
    };

    this.authApi.changePassword(payload).subscribe({   // ← was this.repo.changePassword()
      next: () => {
        this.success.set(true);
        this.loading.set(false);
        this.store.patchUser({ mustChangePassword: false });
        this.toast.add({
          severity: 'success', summary: 'Password Updated',
          detail: 'Redirecting to your dashboard.', life: 3000,
        });
        setTimeout(() => this.router.navigate(['/dashboard']), 1800);
      },
      error: (err: Error) => {
        this.error.set(err.message || 'Failed to update password.');
        this.loading.set(false);
        this.triggerShake();
        this.toast.add({
          severity: 'error', summary: 'Update Failed',
          detail: err.message || 'Failed to update password.', life: 4000,
        });
      },
    });
  }

  private triggerShake(): void {
    this.shaking.set(true);
    setTimeout(() => this.shaking.set(false), 500);
  }
}