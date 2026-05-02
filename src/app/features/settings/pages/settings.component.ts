// src/app/features/settings/pages/settings.component.ts
import { Component } from '@angular/core';
import {
  LucideAngularModule, Settings,
  LUCIDE_ICONS, LucideIconProvider,
} from 'lucide-angular';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [LucideAngularModule],
  providers: [
    {
      provide: LUCIDE_ICONS, multi: true,
      useValue: new LucideIconProvider({ Settings }),
    },
  ],
  template: `
    <div class="coming-soon">
      <div class="cs-icon">
        <lucide-icon name="settings" [size]="40" />
      </div>
      <h2 class="cs-title">Settings</h2>
      <p class="cs-desc">System configuration and preferences will be available here.</p>
    </div>
  `,
  styles: [`
    @import url('https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=DM+Sans:wght@400;500&display=swap');
    .coming-soon { display:flex; flex-direction:column; align-items:center; justify-content:center; min-height:60vh; gap:14px; text-align:center; font-family:'DM Sans',sans-serif; }
    .cs-icon { width:80px; height:80px; border-radius:50%; background:rgba(43,62,198,0.08); border:2px solid rgba(43,62,198,0.15); display:flex; align-items:center; justify-content:center; lucide-icon { color:#2B3EC6; } }
    .cs-title { font-family:'Instrument Serif',serif; font-style:italic; font-size:26px; font-weight:400; color:#0f172a; margin:0; }
    .cs-desc  { font-size:13.5px; color:#94a3b8; margin:0; max-width:320px; line-height:1.6; }
  `],
})
export class SettingsComponent {}