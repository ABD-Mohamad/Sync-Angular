// src/app/features/employee/layout/employee-shell/employee-shell.component.ts
// All Angular errors fixed + WS/FCM notification integrated
// ① FormsModule  ② (input) handler  ③ NavigationEnd type guard
// ④ NewRequestDialogComponent  ⑤ typed initials  ⑥ NotificationBell
// ⑦ WS connect  ⑧ FCM init
import {
  Component, inject, computed, OnInit, OnDestroy, signal,
  ChangeDetectionStrategy,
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
  LayoutDashboard, ClipboardList, FileText, Settings, HelpCircle,
  Search, Globe, LogOut, Plus, X,
  LUCIDE_ICONS, LucideIconProvider,
} from 'lucide-angular';
import { TooltipModule } from 'primeng/tooltip';

import { AuthStore }                 from '@features/auth/store/auth.store';
import { I18nService }               from '@core/services/i18n.service';
import { SearchService }             from '@core/services/search.service';
import { WsNotificationService }     from '@core/services/ws-notification.service';
import { FirebaseMessagingService }  from '@core/services/firebase-messaging.service';
import { NotificationStore }         from '@core/services/notification.store';
import { NotificationBellComponent } from '@shared/components/notification-bell/notification-bell.component';
import { NewRequestDialogComponent } from '../../components/new-request-dialog/new-request-dialog.component';

@Component({
  selector: 'app-employee-shell',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, FormsModule,
    RouterOutlet, RouterLink, RouterLinkActive,
    LucideAngularModule, TooltipModule,
    NewRequestDialogComponent,
    NotificationBellComponent,
  ],
  providers: [
    { provide: LUCIDE_ICONS, multi: true, useValue: new LucideIconProvider({
      LayoutDashboard, ClipboardList, FileText, Settings, HelpCircle, Search, Globe, LogOut, Plus, X,
    })},
  ],
  animations: [
    trigger('fadeIn', [
      transition(':enter', [
        style({ opacity:0, transform:'translateX(-6px)' }),
        animate('260ms ease-out', style({ opacity:1, transform:'translateX(0)' })),
      ]),
    ]),
  ],
  host: { '[attr.dir]': 'i18n.isRtl() ? "rtl" : "ltr"' },
  template: `
    <div class="emp-shell" [class.emp-shell--rtl]="i18n.isRtl()">
      <aside class="emp-sidebar">
        <div class="emp-brand">
          <div class="emp-brand__logo"><span class="brand-icon">⚡</span></div>
          <div class="emp-brand__text">
            <span class="brand-name">F.U Task</span>
            <span class="brand-sub">{{ i18n.t('yourInstitution') }}</span>
          </div>
        </div>
        <nav class="emp-nav">
          <a routerLink="/employee/dashboard" routerLinkActive="emp-nav-item--active" class="emp-nav-item" @fadeIn>
            <lucide-icon name="layout-dashboard" [size]="18" /><span class="emp-nav-label">{{ i18n.t('dashboard') }}</span>
          </a>
          <a routerLink="/employee/my-tasks"  routerLinkActive="emp-nav-item--active" class="emp-nav-item" @fadeIn>
            <lucide-icon name="clipboard-list" [size]="18" /><span class="emp-nav-label">{{ i18n.t('myTasks') }}</span>
          </a>
          <a routerLink="/employee/requests"  routerLinkActive="emp-nav-item--active" class="emp-nav-item" @fadeIn>
            <lucide-icon name="file-text" [size]="18" /><span class="emp-nav-label">{{ i18n.t('requestCenter') }}</span>
          </a>
          <a routerLink="/employee/settings"  routerLinkActive="emp-nav-item--active" class="emp-nav-item emp-nav-item--bottom" @fadeIn>
            <lucide-icon name="settings" [size]="18" /><span class="emp-nav-label">{{ i18n.t('settings') }}</span>
          </a>
          <a routerLink="/employee/support"   routerLinkActive="emp-nav-item--active" class="emp-nav-item" @fadeIn>
            <lucide-icon name="help-circle" [size]="18" /><span class="emp-nav-label">{{ i18n.t('support') }}</span>
          </a>
        </nav>
        <div class="emp-fab-wrap">
          <button class="emp-fab" (click)="showNewRequestDialog.set(true)">
            <lucide-icon name="plus" [size]="16" />{{ i18n.t('newRequest') }}
          </button>
        </div>
        <div class="emp-user-card">
          <div class="emp-user-avatar">{{ initials() }}</div>
          <div class="emp-user-info">
            <p class="emp-user-name">{{ empStore.fullName() }}</p>
            <p class="emp-user-role">{{ i18n.t('employee') }}</p>
          </div>
          <button class="emp-logout-btn" (click)="logout()" pTooltip="{{ i18n.t('signOut') }}" tooltipPosition="top">
            <lucide-icon name="log-out" [size]="15" />
          </button>
        </div>
      </aside>

      <div class="emp-main">
        <header class="emp-topbar">
          <div class="emp-topbar-search">
            <lucide-icon name="search" [size]="15" class="search-icon" />
            <input type="text" class="emp-search-input"
                   [placeholder]="i18n.t('searchTasks')"
                   [value]="searchSvc.query()"
                   (input)="searchSvc.set(getVal($event))" />
            @if (searchSvc.query()) {
              <button class="search-clear" (click)="searchSvc.clear()"><lucide-icon name="x" [size]="13" /></button>
            }
          </div>
          <div class="emp-topbar-right">
            <app-notification-bell />
            <button class="emp-topbar-btn emp-lang-btn" (click)="i18n.toggle()" pTooltip="Language" tooltipPosition="bottom">
              <lucide-icon name="globe" [size]="16" />
              <span class="emp-lang-label">{{ i18n.lang() === 'en' ? 'AR' : 'EN' }}</span>
            </button>
            <div class="emp-profile-chip">
              <div class="profile-avatar">{{ initials() }}</div>
              <div class="profile-info">
                <p class="profile-name">{{ empStore.fullName() }}</p>
                <p class="profile-role">{{ i18n.t('employee') }}</p>
              </div>
            </div>
          </div>
        </header>
        <main class="emp-content"><router-outlet /></main>
      </div>
    </div>

    @if (showNewRequestDialog()) {
      <app-new-request-dialog (closed)="showNewRequestDialog.set(false)" />
    }
  `,
  styles: [`
    :host{display:block;height:100vh}
    .emp-shell{display:flex;height:100vh;background:#f0f2f8;font-family:'DM Sans',Arial,sans-serif}
    .emp-shell--rtl{direction:rtl}
    .emp-sidebar{width:240px;min-width:240px;background:#fff;border-right:1px solid #e8ecf2;display:flex;flex-direction:column;box-shadow:2px 0 12px rgba(15,23,42,0.04)}
    .emp-shell--rtl .emp-sidebar{border-right:none;border-left:1px solid #e8ecf2}
    .emp-brand{display:flex;align-items:center;gap:10px;padding:22px 18px 18px;border-bottom:1px solid #f1f5f9}
    .emp-brand__logo{width:40px;height:40px;border-radius:10px;background:linear-gradient(135deg,#2B3EC6,#1e2d9a);display:flex;align-items:center;justify-content:center}
    .brand-icon{color:#fff;font-size:20px}
    .brand-name{font-size:15px;font-weight:700;color:#0f172a;display:block}
    .brand-sub{font-size:9.5px;color:#94a3b8;font-weight:600;letter-spacing:0.3px;display:block}
    .emp-nav{padding:12px 10px;flex:1;display:flex;flex-direction:column;gap:2px}
    .emp-nav-item{display:flex;align-items:center;gap:10px;padding:11px 14px;border-radius:10px;text-decoration:none;color:#64748b;font-size:13.5px;font-weight:500;transition:all 0.15s}
    .emp-nav-item:hover{background:rgba(43,62,198,0.06);color:#2B3EC6}
    .emp-nav-item--active{background:rgba(43,62,198,0.1);color:#2B3EC6;font-weight:600}
    .emp-nav-item--bottom{margin-top:auto}
    .emp-fab-wrap{padding:8px 12px 4px}
    .emp-fab{display:flex;align-items:center;gap:8px;width:100%;padding:12px 16px;background:linear-gradient(135deg,#2B3EC6,#1e2d9a);color:#fff;border:none;border-radius:12px;font-family:'DM Sans',sans-serif;font-size:13.5px;font-weight:600;cursor:pointer;box-shadow:0 4px 14px rgba(43,62,198,0.35);transition:all 0.2s}
    .emp-fab:hover{transform:translateY(-1px)}
    .emp-user-card{display:flex;align-items:center;gap:10px;padding:14px;margin:8px 10px 12px;background:#f8fafc;border-radius:12px;border:1px solid #e8ecf2}
    .emp-user-avatar{width:36px;height:36px;border-radius:50%;background:#2B3EC6;color:#fff;font-size:13px;font-weight:700;display:flex;align-items:center;justify-content:center;flex-shrink:0}
    .emp-user-name{font-size:12.5px;font-weight:600;color:#0f172a;margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100px}
    .emp-user-role{font-size:10px;color:#94a3b8;font-weight:700;margin:0}
    .emp-logout-btn{margin-left:auto;width:28px;height:28px;border-radius:7px;border:1px solid #e2e8f0;background:#fff;color:#94a3b8;display:flex;align-items:center;justify-content:center;cursor:pointer;transition:all 0.15s;flex-shrink:0}
    .emp-logout-btn:hover{background:#fef2f2;border-color:#fca5a5;color:#ef4444}
    .emp-main{flex:1;display:flex;flex-direction:column;overflow:hidden}
    .emp-topbar{display:flex;align-items:center;gap:16px;padding:0 28px;height:62px;background:#fff;border-bottom:1px solid #e8ecf2;flex-shrink:0}
    .emp-topbar-search{flex:1;max-width:440px;position:relative;display:flex;align-items:center}
    .search-icon{position:absolute;left:12px;color:#94a3b8;pointer-events:none}
    .emp-search-input{width:100%;padding:8px 36px;border:1.5px solid #e2e8f0;border-radius:10px;font-family:'DM Sans',sans-serif;font-size:13px;color:#0f172a;background:#f8fafc;transition:all 0.2s;outline:none}
    .emp-search-input:focus{border-color:#2B3EC6;background:#fff;box-shadow:0 0 0 3px rgba(43,62,198,0.1)}
    .search-clear{position:absolute;right:10px;background:none;border:none;cursor:pointer;color:#94a3b8;display:flex;align-items:center}
    .emp-topbar-right{display:flex;align-items:center;gap:10px;margin-left:auto}
    .emp-shell--rtl .emp-topbar-right{margin-left:0;margin-right:auto}
    .emp-topbar-btn{width:38px;height:38px;border-radius:10px;border:1.5px solid #e2e8f0;background:#f8fafc;color:#64748b;display:flex;align-items:center;justify-content:center;cursor:pointer;transition:all 0.15s}
    .emp-topbar-btn:hover{border-color:#2B3EC6;color:#2B3EC6}
    .emp-lang-btn{width:auto;padding:0 10px;gap:5px}
    .emp-lang-label{font-size:11px;font-weight:700}
    .emp-profile-chip{display:flex;align-items:center;gap:8px;padding:6px 12px;border:1.5px solid #e2e8f0;border-radius:10px;background:#f8fafc}
    .profile-avatar{width:30px;height:30px;border-radius:50%;background:linear-gradient(135deg,#2B3EC6,#1e2d9a);color:#fff;font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center}
    .profile-name{font-size:12.5px;font-weight:600;color:#0f172a;margin:0}
    .profile-role{font-size:9.5px;color:#94a3b8;font-weight:700;margin:0}
    .emp-content{flex:1;overflow-y:auto;padding:28px}
    .emp-shell--rtl .search-icon{left:auto;right:12px}
    .emp-shell--rtl .emp-search-input{padding-left:12px;padding-right:36px}
    .emp-shell--rtl .search-clear{right:auto;left:10px}
    .emp-shell--rtl .emp-logout-btn{margin-left:0;margin-right:auto}
  `],
})
export class EmployeeShellComponent implements OnInit, OnDestroy {
  readonly empStore   = inject(AuthStore);
  readonly i18n       = inject(I18nService);
  readonly searchSvc  = inject(SearchService);
  private  router     = inject(Router);
  private  wsSvc      = inject(WsNotificationService);
  private  fcmSvc     = inject(FirebaseMessagingService);
  private  notifStore = inject(NotificationStore);

  showNewRequestDialog = signal(false);

  readonly initials = computed((): string => {
    const name = this.empStore.fullName();
    if (!name) return '?';
    return name.split(' ').map((w: string) => w[0]).slice(0, 2).join('').toUpperCase();
  });

  private navSub!: Subscription;

  ngOnInit(): void {
    const token = this._readToken();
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
    this.empStore.clear();
    this.router.navigate(['/auth/login']);
  }

  getVal(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  private _readToken(): string | null {
    const match = document.cookie.match(/(?:^|;\s*)access_token=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : null;
  }
}