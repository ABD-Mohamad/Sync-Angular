// src/app/features/auth/pages/login/login.component.ts
import { Component, inject, signal } from '@angular/core';
import { CommonModule }              from '@angular/common';
import { FormsModule }               from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { trigger, style, animate, transition } from '@angular/animations';

import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule }  from 'primeng/password';
import { ButtonModule }    from 'primeng/button';
import { CheckboxModule }  from 'primeng/checkbox';
import { MessageModule }   from 'primeng/message';
import { ToastModule }     from 'primeng/toast';
import { MessageService }  from 'primeng/api';
import { LucideAngularModule, Mail, Lock, ShieldAlert } from 'lucide-angular';

import { AuthApiService } from '../../services/auth-api.service';   // ← was AuthRepository
import { AuthStore }      from '../../store/auth.store';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    InputTextModule, PasswordModule, ButtonModule,
    CheckboxModule, MessageModule, ToastModule,
    LucideAngularModule,
  ],
  providers: [MessageService],
  animations: [
    trigger('cardEnter', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(24px) scale(0.98)' }),
        animate('450ms cubic-bezier(0.34,1.56,0.64,1)',
          style({ opacity: 1, transform: 'translateY(0) scale(1)' })),
      ]),
    ]),
    trigger('errorSlide', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(-8px)', height: 0 }),
        animate('220ms ease-out',
          style({ opacity: 1, transform: 'translateY(0)', height: '*' })),
      ]),
      transition(':leave', [
        animate('180ms ease-in',
          style({ opacity: 0, transform: 'translateY(-6px)', height: 0 })),
      ]),
    ]),
  ],
  template: `
    <p-toast position="top-center" />

    <div class="login-wrap" @cardEnter>
      <div class="glass-card" [class.card-shake]="shaking()">

        <div class="card-hero">
          <img src="/logo.png" alt="Sync" class="hero-logo" />
          <h1 class="card-title">Welcome back</h1>
          <p class="card-sub">YOUR INSTITUTION, UNIFIED</p>
        </div>

        <div class="security-notice">
          <lucide-icon name="shield-alert" [size]="15" class="notice-icon" />
          <p>For your security, you will be required to update your password on first login.</p>
        </div>

        @if (error()) {
          <div class="inline-error" @errorSlide>
            <lucide-icon name="shield-alert" [size]="14" />
            {{ error() }}
          </div>
        }

        <form (ngSubmit)="onSubmit()" novalidate class="auth-form">

          <div class="field">
            <label class="field-label" for="email">Email Address</label>
            <div class="input-shell">
              <lucide-icon name="mail" [size]="15" class="field-icon" />
              <!--
                email and password are plain strings, not signals.
                [(ngModel)] requires a mutable property — binding to a
                WritableSignal would show "[object Object]" in the input.
              -->
              <input
                pInputText
                id="email"
                type="email"
                placeholder="name@institution.edu"
                [(ngModel)]="email"
                name="email"
                autocomplete="email"
                class="prime-input"
              />
            </div>
          </div>

          <div class="field">
            <label class="field-label" for="password">Password</label>
            <div class="input-shell">
              <lucide-icon name="lock" [size]="15" class="field-icon" />
              <p-password
                inputId="password"
                [(ngModel)]="password"
                name="password"
                placeholder="••••••••"
                [feedback]="false"
                [toggleMask]="true"
                styleClass="prime-password"
                inputStyleClass="prime-input prime-input--password"
                autocomplete="current-password"
              />
            </div>
          </div>

          <div class="meta-row">
            <p-checkbox
              [(ngModel)]="rememberMe"
              name="rememberMe"
              [binary]="true"
              label="Remember me"
              styleClass="prime-check"
            />
          </div>

          <p-button
            type="submit"
            label="Sign In"
            icon="pi pi-sign-in"
            iconPos="right"
            [loading]="loading()"
            styleClass="submit-btn"
            [fluid]="true"
          />

        </form>

        <p class="card-foot">
          Don't have an account?
          <a href="mailto:admin@institution.edu" class="admin-link">
            Contact your administrator
          </a>
        </p>
      </div>
    </div>
  `,
  styleUrl: './login.component.scss',
})
export class LoginComponent {
  private authApi = inject(AuthApiService);   // ← was AuthRepository
  private store   = inject(AuthStore);
  private router  = inject(Router);
  private route   = inject(ActivatedRoute);
  private toast   = inject(MessageService);

  // Plain strings for two-way ngModel binding.
  email      = '';
  password   = '';
  rememberMe = false;

  // Write-only signals (not two-way bound).
  loading = signal(false);
  error   = signal<string | null>(null);
  shaking = signal(false);

  onSubmit(): void {
    if (!this.email || !this.password) {
      this.error.set('Please enter your email and password.');
      this.triggerShake();
      return;
    }

    this.loading.set(true);
    this.error.set(null);

    this.authApi.login(this.email, this.password).subscribe({   // ← was this.repo.login()
      next: (res) => {
        // Tokens are HttpOnly cookies set by Django — not stored in JS.
        // res fields are camelCase after caseInterceptor.
        this.store.setUser(res.profile, res.accountType);

        if (res.mustChangePassword) {
          this.router.navigate(['/auth/change-password']);
          return;
        }

        const returnUrl  = this.route.snapshot.queryParamMap.get('returnUrl');
        let safeReturn =
          returnUrl && returnUrl.startsWith('/') && !returnUrl.startsWith('//')
            ? returnUrl
            : null;
            
        if (res.accountType === 'employee' && (!safeReturn || safeReturn === '/' || safeReturn === '/dashboard')) {
          safeReturn = '/employee';
        } else if (!safeReturn) {
          safeReturn = '/dashboard';
        }

        this.router.navigateByUrl(safeReturn);
      },
      error: (err: Error) => {
        const msg = err.message ?? 'Invalid email or password.';
        this.error.set(msg);
        this.loading.set(false);
        this.triggerShake();
        this.toast.add({ severity: 'error', summary: 'Sign In Failed', detail: msg, life: 4000 });
      },
    });
  }

  private triggerShake(): void {
    this.shaking.set(true);
    setTimeout(() => this.shaking.set(false), 500);
  }
}