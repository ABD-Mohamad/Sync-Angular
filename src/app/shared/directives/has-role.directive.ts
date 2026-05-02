// src/app/shared/directives/has-role.directive.ts
import { Directive, Input, TemplateRef, ViewContainerRef, inject } from '@angular/core';
import { AuthStore } from '@features/auth/store/auth.store';

/**
 * Structural directive that shows/hides elements based on the user's role.
 *
 * BUG FIX: Previously used store.role() directly.
 * Superusers with role=null would never see IT-gated elements.
 * Now uses store.isIT() for 'it' checks — which covers both
 * role='it' AND is_superuser=true — mirroring backend IsITOrAdmin.
 *
 * Usage:
 *   <button *appHasRole="['it']">Create User</button>
 *   <span *appHasRole="['department_head']">My Tasks</span>
 *   <div *appHasRole="['it', 'department_head']">Shared content</div>
 */
@Directive({ selector: '[appHasRole]', standalone: true })
export class HasRoleDirective {
  private store = inject(AuthStore);
  private tpl   = inject(TemplateRef<unknown>);
  private vcr   = inject(ViewContainerRef);

  private allowedRoles: string[] = [];

  @Input() set appHasRole(roles: string[]) {
    this.allowedRoles = roles;
    this.updateView();
  }

  private updateView(): void {
    this.vcr.clear();

    const hasAccess = this.allowedRoles.some(role => {
      if (role === 'it') {
        // 'it' means IT role OR superuser — matches IsITOrAdmin backend behaviour
        return this.store.isIT();
      }
      if (role === 'department_head') {
        return this.store.isDeptHead();
      }
      return false;
    });

    if (hasAccess) {
      this.vcr.createEmbeddedView(this.tpl);
    }
  }
}