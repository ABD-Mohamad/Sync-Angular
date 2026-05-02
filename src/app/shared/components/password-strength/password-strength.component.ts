
// src/app/shared/components/password-strength/password-strength.component.ts
//
// Standalone component that renders a visual strength meter under a password field.
// Works with the PrimeNG p-password component already used in change-password.component.ts.
//
// Usage:
//   <app-password-strength [password]="newPassword()" />
//
// The same logic mirrors Django's AUTH_PASSWORD_VALIDATORS so the user knows
// whether their password will pass server-side validation before submitting.

import { Component, Input, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface PasswordStrengthResult {
  score:       0 | 1 | 2 | 3 | 4;   // 0=empty, 1=weak, 2=fair, 3=good, 4=strong
  label:       string;
  color:       string;
  barWidth:    string;               // CSS percentage e.g. '75%'
  rules: {
    minLength:    boolean;   // ≥ 8 chars
    hasUppercase: boolean;
    hasLowercase: boolean;
    hasNumber:    boolean;
    hasSymbol:    boolean;
  };
}

/** Pure function — no Angular dependency, fully testable */
export function evaluatePassword(password: string): PasswordStrengthResult {
  const rules = {
    minLength:    password.length >= 8,
    hasUppercase: /[A-Z]/.test(password),
    hasLowercase: /[a-z]/.test(password),
    hasNumber:    /[0-9]/.test(password),
    hasSymbol:    /[^A-Za-z0-9]/.test(password),
  };

  if (!password) {
    return { score: 0, label: '', color: '#e2e8f0', barWidth: '0%', rules };
  }

  const passed = Object.values(rules).filter(Boolean).length;

  // Django's MinimumLengthValidator requires 8 chars — block below that
  if (!rules.minLength) {
    return { score: 1, label: 'Too short', color: '#ef4444', barWidth: '20%', rules };
  }

  const scoreMap: [number, string, string, string][] = [
    [1, 'Weak',   '#ef4444', '25%'],
    [2, 'Fair',   '#f59e0b', '50%'],
    [3, 'Good',   '#3b82f6', '75%'],
    [4, 'Strong', '#10b981', '100%'],
  ];

  // 1 extra rule passed (only minLength) → weak; 5/5 → strong
  const idx   = Math.min(passed - 1, 3);
  const [score, label, color, barWidth] = scoreMap[idx];

  return { score: score as 0|1|2|3|4, label, color, barWidth, rules };
}

@Component({
  selector: 'app-password-strength',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (result().score > 0) {
      <div class="ps-wrap">
        <!-- Progress bar -->
        <div class="ps-bar-track">
          <div
            class="ps-bar"
            [style.width]="result().barWidth"
            [style.background]="result().color"
          ></div>
        </div>

        <!-- Label -->
        <span class="ps-label" [style.color]="result().color">
          {{ result().label }}
        </span>
      </div>

      <!-- Rule checklist -->
      <ul class="ps-rules">
        <li [class.ps-rule--ok]="result().rules.minLength">
          <span class="ps-tick">{{ result().rules.minLength ? '✓' : '○' }}</span>
          At least 8 characters
        </li>
        <li [class.ps-rule--ok]="result().rules.hasUppercase">
          <span class="ps-tick">{{ result().rules.hasUppercase ? '✓' : '○' }}</span>
          Uppercase letter
        </li>
        <li [class.ps-rule--ok]="result().rules.hasNumber">
          <span class="ps-tick">{{ result().rules.hasNumber ? '✓' : '○' }}</span>
          Number
        </li>
        <li [class.ps-rule--ok]="result().rules.hasSymbol">
          <span class="ps-tick">{{ result().rules.hasSymbol ? '✓' : '○' }}</span>
          Symbol (!@#…)
        </li>
      </ul>
    }
  `,
  styles: [`
    .ps-wrap {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-top: 8px;
    }
    .ps-bar-track {
      flex: 1;
      height: 5px;
      background: #e2e8f0;
      border-radius: 3px;
      overflow: hidden;
    }
    .ps-bar {
      height: 100%;
      border-radius: 3px;
      transition: width 0.35s ease, background 0.35s ease;
    }
    .ps-label {
      font-size: 11.5px;
      font-weight: 700;
      letter-spacing: 0.3px;
      white-space: nowrap;
      transition: color 0.35s ease;
    }
    .ps-rules {
      list-style: none;
      padding: 0;
      margin: 6px 0 0;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 3px 12px;
    }
    .ps-rules li {
      display: flex;
      align-items: center;
      gap: 5px;
      font-size: 11px;
      color: #94a3b8;
      transition: color 0.2s;
    }
    .ps-rule--ok {
      color: #10b981 !important;
    }
    .ps-tick {
      font-size: 11px;
      font-weight: 700;
      width: 13px;
      text-align: center;
    }
  `],
})
export class PasswordStrengthComponent {
  @Input() set password(val: string) { this._pw.set(val ?? ''); }

  private _pw = signal('');
  readonly result = computed(() => evaluatePassword(this._pw()));
}