// src/app/layout/shell/shell.component.ts
import {
  Component, inject, computed, OnInit, OnDestroy,
} from '@angular/core';
import {
  RouterOutlet, RouterLink, RouterLinkActive, Router, NavigationEnd,
} from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule }  from '@angular/forms';
import { filter, Subscription } from 'rxjs';
import { trigger, style, animate, transition } from '@angular/animations';
import {
  LucideAngularModule,
  LayoutDashboard, ClipboardList, Building2, Users,
  UserCheck, BarChart3, Settings, Search, Globe, LogOut, Shield, ListChecks, FileText, X,
  LUCIDE_ICONS, LucideIconProvider,
} from 'lucide-angular';
import { TooltipModule } from 'primeng/tooltip';

import { AuthStore }                 from '@features/auth/store/auth.store';
import { AuthService }               from '@core/services/auth.service';
import { SearchService }             from '@core/services/search.service';
import { WsNotificationService }     from '@core/services/ws-notification.service';
import { FirebaseMessagingService }  from '@core/services/firebase-messaging.service';
import { NotificationStore }         from '@core/services/notification.store';
import { I18nService }               from '@core/services/i18n.service';
import { NotificationBellComponent } from '@shared/components/notification-bell/notification-bell.component';
import { TranslatePipe }             from '@shared/pipes/translate.pipe';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    LucideAngularModule,
    TooltipModule,
    NotificationBellComponent,
    TranslatePipe,        // ← added: enables {{ 'key' | translate }} in template
  ],
  providers: [
    { provide: LUCIDE_ICONS, multi: true, useValue: new LucideIconProvider({
      LayoutDashboard, ClipboardList, Building2, Users,
      UserCheck, BarChart3, Settings, Search, Globe, LogOut, Shield, ListChecks, FileText, X,
    })},
  ],
  animations: [
    trigger('fadeIn', [
      transition(':enter', [
        style({ opacity:0, transform:'translateX(-8px)' }),
        animate('300ms ease-out', style({ opacity:1, transform:'translateX(0)' })),
      ]),
    ]),
  ],
  template: `
    <div class="shell">

      <!-- ── Sidebar ──────────────────────────────────────────── -->
      <aside class="sidebar">

        <div class="sidebar-brand">
          <img src="/logo.png" alt="Sync" class="brand-img" />
          <div class="brand-text">
            <span class="brand-name">SYNC</span>
            <span class="brand-tagline">{{ 'yourInstitution' | translate }}</span>
          </div>
        </div>

        <nav class="sidebar-nav">

          <a routerLink="/dashboard" routerLinkActive="nav-item--active" class="nav-item" @fadeIn>
            <lucide-icon name="layout-dashboard" [size]="18" class="nav-icon" />
            <span class="nav-label">{{ 'dashboard' | translate }}</span>
          </a>

          @if (store.isIT()) {
            <a routerLink="/main-tasks" routerLinkActive="nav-item--active" class="nav-item" @fadeIn>
              <lucide-icon name="clipboard-list" [size]="18" class="nav-icon" />
              <span class="nav-label">{{ 'mainTasks' | translate }}</span>
            </a>
            <a routerLink="/departments" routerLinkActive="nav-item--active" class="nav-item" @fadeIn>
              <lucide-icon name="building-2" [size]="18" class="nav-icon" />
              <span class="nav-label">{{ 'departments' | translate }}</span>
            </a>
            <a routerLink="/users" routerLinkActive="nav-item--active" class="nav-item" @fadeIn>
              <lucide-icon name="user-check" [size]="18" class="nav-icon" />
              <span class="nav-label">{{ 'users' | translate }}</span>
            </a>
            <a routerLink="/employees" routerLinkActive="nav-item--active" class="nav-item" @fadeIn>
              <lucide-icon name="users" [size]="18" class="nav-icon" />
              <span class="nav-label">{{ 'employees' | translate }}</span>
            </a>
            <a routerLink="/reports" routerLinkActive="nav-item--active" class="nav-item" @fadeIn>
              <lucide-icon name="bar-chart-3" [size]="18" class="nav-icon" />
              <span class="nav-label">{{ 'reports' | translate }}</span>
            </a>
          }

          @if (store.isDeptHead()) {
            <a routerLink="/my-department" routerLinkActive="nav-item--active" class="nav-item" @fadeIn>
              <lucide-icon name="users" [size]="18" class="nav-icon" />
              <span class="nav-label">{{ 'myDepartment' | translate }}</span>
            </a>
            <a routerLink="/sub-tasks" routerLinkActive="nav-item--active" class="nav-item" @fadeIn>
              <lucide-icon name="list-checks" [size]="18" class="nav-icon" />
              <span class="nav-label">{{ 'subTasks' | translate }}</span>
            </a>
            <a routerLink="/requests" routerLinkActive="nav-item--active" class="nav-item" @fadeIn>
              <lucide-icon name="file-text" [size]="18" class="nav-icon" />
              <span class="nav-label">{{ 'requests' | translate }}</span>
            </a>
          }

          <a routerLink="/settings" routerLinkActive="nav-item--active" class="nav-item" @fadeIn>
            <lucide-icon name="settings" [size]="18" class="nav-icon" />
            <span class="nav-label">{{ 'settings' | translate }}</span>
          </a>

        </nav>

        <div class="sidebar-user">
          <div class="user-avatar">{{ userInitials() }}</div>
          <div class="user-info">
            <p class="user-name">{{ store.fullName() }}</p>
            <p class="user-role">{{ roleLabel() }}</p>
          </div>
          <button class="logout-btn" (click)="logout()"
                  [pTooltip]="'signOut' | translate" tooltipPosition="right">
            <lucide-icon name="log-out" [size]="16" />
          </button>
        </div>

      </aside>

      <!-- ── Main area ─────────────────────────────────────────── -->
      <div class="main-area">

        <header class="topbar">

          <div class="topbar-search">
            <lucide-icon name="search" [size]="16" class="search-icon" />
            <input type="text"
                   [placeholder]="store.isDeptHead()
                     ? ('searchDept' | translate)
                     : ('searchAll'  | translate)"
                   class="search-input"
                   [value]="searchSvc.query()"
                   (input)="searchSvc.set(getVal($event))" />
            @if (searchSvc.query()) {
              <button class="search-clear" (click)="searchSvc.clear()">
                <lucide-icon name="x" [size]="14" />
              </button>
            }
          </div>

          <div class="topbar-actions">
            <app-notification-bell />

            <button class="topbar-btn" (click)="i18n.toggle()"
                    [pTooltip]="i18n.isRtl() ? 'English' : 'عربي'" tooltipPosition="bottom">
              <lucide-icon name="globe" [size]="16" />
            </button>
          </div>
        </header>

        @if (store.mustChangePass()) {
          <div class="pw-banner">
            <lucide-icon name="shield" [size]="14" />
            {{ 'pwMustChange' | translate }}
            <a routerLink="/auth/change-password" class="pw-link">
              {{ 'changeNow' | translate }}
            </a>
          </div>
        }

        <main class="page-content">
          <router-outlet />
        </main>

      </div>
    </div>
  `,
  styles: [`
    .topbar-search { position:relative; }
    .search-clear { position:absolute; right:10px; top:50%; transform:translateY(-50%); background:none; border:none; cursor:pointer; color:#94a3b8; display:flex; align-items:center; padding:2px; border-radius:4px; }
    .search-clear:hover { color:#0f172a; background:#f1f5f9; }
  `],
  styleUrl: './shell.component.scss',
})
export class ShellComponent implements OnInit, OnDestroy {
  readonly store     = inject(AuthStore);
  private authSvc    = inject(AuthService);
  private router     = inject(Router);
  readonly searchSvc = inject(SearchService);
  private wsSvc      = inject(WsNotificationService);
  private fcmSvc     = inject(FirebaseMessagingService);
  private notifStore = inject(NotificationStore);
  readonly i18n      = inject(I18nService);

  private navSub!: Subscription;

  readonly userInitials = computed((): string => {
    const name = this.store.fullName();
    if (!name) return '?';
    return name.split(' ').map((w: string) => w[0]).slice(0, 2).join('').toUpperCase();
  });

  /**
   * Role label is now derived from i18n so it translates with the language toggle.
   * Reads i18n.lang() signal → recomputes automatically on language switch.
   */
  readonly roleLabel = computed((): string => {
    if (this.store.isIT())       return this.i18n.t('seniorManager');
    if (this.store.isDeptHead()) return this.i18n.t('departmentHead');
    return '';
  });

  ngOnInit(): void {
    const token = this._readAccessToken();
    if (token) {
      this.wsSvc.connect(token);
      setTimeout(() => this.fcmSvc.init(), 600);
    }

    this.navSub = this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe(() => this.searchSvc.clear());
  }

  ngOnDestroy(): void { this.navSub?.unsubscribe(); }

  logout(): void {
    this.wsSvc.disconnect();
    this.fcmSvc.clearToken();
    this.notifStore.clear();
    this.authSvc.logout();
  }

  getVal(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  private _readAccessToken(): string | null {
    const match = document.cookie.match(/(?:^|;\s*)access_token=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : null;
  }
}