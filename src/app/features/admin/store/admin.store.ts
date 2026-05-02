import { Injectable, signal, computed } from '@angular/core';
import { AdminUser, AdminEmployee } from '../models/admin.model';

interface AdminState {
  users: AdminUser[];
  employees: AdminEmployee[];
  usersLoading: boolean;
  employeesLoading: boolean;
  usersError: string | null;
  employeesError: string | null;
}

/**
 * Centralized admin state management using Angular signals.
 * Provides fine-grained reactivity for user and employee management.
 */
@Injectable({ providedIn: 'root' })
export class AdminStore {
  
  // ── Users State ──────────────────────────────────────────────────────────
  private readonly _users = signal<AdminUser[]>([]);
  private readonly _usersLoading = signal<boolean>(true);
  private readonly _usersError = signal<string | null>(null);

  readonly users = computed(() => this._users());
  readonly usersLoading = computed(() => this._usersLoading());
  readonly usersError = computed(() => this._usersError());
  readonly usersTotal = computed(() => this._users().length);
  readonly usersEmpty = computed(() => 
    !this._usersLoading() && this._users().length === 0
  );

  // ── Employees State ──────────────────────────────────────────────────────
  private readonly _employees = signal<AdminEmployee[]>([]);
  private readonly _employeesLoading = signal<boolean>(true);
  private readonly _employeesError = signal<string | null>(null);

  readonly employees = computed(() => this._employees());
  readonly employeesLoading = computed(() => this._employeesLoading());
  readonly employeesError = computed(() => this._employeesError());
  readonly employeesTotal = computed(() => this._employees().length);
  readonly employeesEmpty = computed(() => 
    !this._employeesLoading() && this._employees().length === 0
  );
  readonly activeEmployees = computed(() => 
    this._employees().filter(e => e.status === 'active').length
  );

  // ── User Mutations ───────────────────────────────────────────────────────
  
  setUsers(users: AdminUser[]): void {
    this._users.set(users);
  }

  setUsersLoading(loading: boolean): void {
    this._usersLoading.set(loading);
  }

  setUsersError(error: string | null): void {
    this._usersError.set(error);
  }

  addUser(user: AdminUser): void {
    this._users.update(list => [user, ...list]);
  }

  updateUser(updatedUser: AdminUser): void {
    this._users.update(list => 
      list.map(u => u.id === updatedUser.id ? updatedUser : u)
    );
  }

  removeUser(id: number): void {
    this._users.update(list => list.filter(u => u.id !== id));
  }

  // ── Employee Mutations ───────────────────────────────────────────────────
  
  setEmployees(employees: AdminEmployee[]): void {
    this._employees.set(employees);
  }

  setEmployeesLoading(loading: boolean): void {
    this._employeesLoading.set(loading);
  }

  setEmployeesError(error: string | null): void {
    this._employeesError.set(error);
  }

  addEmployee(employee: AdminEmployee): void {
    this._employees.update(list => [employee, ...list]);
  }

  updateEmployee(updatedEmployee: AdminEmployee): void {
    this._employees.update(list => 
      list.map(e => e.id === updatedEmployee.id ? updatedEmployee : e)
    );
  }

  removeEmployee(id: number): void {
    this._employees.update(list => list.filter(e => e.id !== id));
  }
}