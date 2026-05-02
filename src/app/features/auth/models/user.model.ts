// src/app/features/auth/models/user.model.ts
//
// FIX: All field names are now camelCase.
//
// The caseInterceptor converts Django's snake_case response keys to camelCase
// before they reach the store.  If these interfaces kept snake_case names
// (full_name, must_change_password, is_superuser), every property access
// would return `undefined` at runtime — no compile error, silent failure.
//
// Django backend returns (UserProfileSerializer / UserResponseSerializer):
//   full_name           → fullName
//   must_change_password → mustChangePassword
//   is_superuser        → isSuperuser
//   (role, department, email, id — already lowercase, unchanged by caseInterceptor)

export type UserRole    = 'it' | 'department_head' | 'employee';
export type AccountType = 'user' | 'employee' | null;

export interface AuthUser {
  id:                   number;
  email:                string;
  fullName:             string;    // was full_name
  role:                 UserRole | null;
  department:           string | null;
  mustChangePassword:   boolean;   // was must_change_password
  isSuperuser:          boolean;   // was is_superuser
}