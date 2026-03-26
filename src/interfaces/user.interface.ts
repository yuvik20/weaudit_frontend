// src/interfaces/user.interface.ts
export interface User {
  key: string;
  id: number;
  name: string;
  email: string;
  status: 'active' | 'disabled' | 'invited';
  role?: string;
}