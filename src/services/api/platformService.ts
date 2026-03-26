import { ApiService } from '../common/apiService';
import type { CommonApiResponse } from '../../types/apiResponse';

export interface PlatformTenant {
  id: number;
  companyName: string;
  slug: string;
  isActive: boolean;
  dbAccessSuspended?: boolean;
  plan: string;
  billingStatus: string;
  maxUsers: number;
  activeUsers: number;
}

export interface PlatformOverview {
  totalTenants: number;
  activeTenants: number;
  totalLicensedSeats: number;
  totalActiveUsers: number;
  billingIssues: number;
}

export interface PlatformTenantUser {
  id: number;
  name: string;
  email: string;
  isActive: boolean;
  role: string;
  createdAt?: string | null;
}

export interface PlatformTenantWorkspace {
  tenant: {
    id: number;
    companyName: string;
    slug: string;
    gstNumber?: string | null;
    isActive: boolean;
    dbAccessSuspended?: boolean;
    plan: string;
    billingStatus: string;
    maxUsers: number;
    activeUsers: number;
    dbUrlMasked: string;
  };
  users: PlatformTenantUser[];
  features: Record<string, boolean>;
  permissionsMatrix?: Record<string, Record<string, boolean>>;
  licenses: {
    maxUsers: number;
    activeUsers: number;
    availableSeats: number;
  };
  billing: {
    status: string;
    plan: string;
  };
}

export interface PlatformInvitation {
  id: number;
  tenantId: number;
  email: string;
  name?: string | null;
  role: string;
  status: string;
  expiresAt?: string | null;
  invitedAt?: string | null;
  acceptedAt?: string | null;
  inviteLink?: string;
  inviteToken?: string;
  emailSent?: boolean;
}

export class PlatformService {
  static bootstrapSuperAdmin(payload: { email: string; password: string; name?: string }) {
    return ApiService.post<null>('platform/bootstrap-super-admin', payload);
  }

  static getOverview(): Promise<CommonApiResponse<PlatformOverview>> {
    return ApiService.get<PlatformOverview>('platform/overview');
  }

  static listTenants(): Promise<CommonApiResponse<PlatformTenant[]>> {
    return ApiService.get<PlatformTenant[]>('platform/tenants');
  }

  static createTenant(payload: {
    companyName: string;
    companySlug: string;
    gstNumber?: string;
    plan?: string;
    billingStatus?: string;
    maxUsers: number;
  }): Promise<CommonApiResponse<PlatformTenant>> {
    return ApiService.post<PlatformTenant>('platform/tenants', payload);
  }

  static updateTenant(
    tenantId: number,
    payload: Partial<{ companyName: string; isActive: boolean; plan: string; billingStatus: string; maxUsers: number }>
  ): Promise<CommonApiResponse<PlatformTenant>> {
    return ApiService.put<PlatformTenant>(`platform/tenants/${tenantId}`, payload);
  }

  static inviteTenantAdmin(
    tenantId: number,
    payload: { email: string; name?: string; role?: 'tenant_admin' | 'admin' | 'user' | 'viewer' | 'auditor' }
  ): Promise<CommonApiResponse<{
    invitationId: number;
    inviteToken: string;
    expiresAt: string;
    email: string;
    name?: string;
    role: string;
    inviteLink?: string;
    emailSent?: boolean;
  }>> {
    return ApiService.post(`platform/tenants/${tenantId}/invite-admin`, payload);
  }

  static getTenantWorkspace(tenantId: number): Promise<CommonApiResponse<PlatformTenantWorkspace>> {
    return ApiService.get<PlatformTenantWorkspace>(`platform/tenants/${tenantId}/workspace`);
  }

  static suspendTenantDbAccess(
    tenantId: number,
    payload?: { reason?: string }
  ): Promise<CommonApiResponse<{ dbAccessSuspended: boolean; reason?: string | null }>> {
    return ApiService.post(`platform/tenants/${tenantId}/data-controls/suspend`, payload ?? {});
  }

  static resumeTenantDbAccess(
    tenantId: number,
    payload?: { reason?: string }
  ): Promise<CommonApiResponse<{ dbAccessSuspended: boolean; reason?: string | null }>> {
    return ApiService.post(`platform/tenants/${tenantId}/data-controls/resume`, payload ?? {});
  }

  static getTenantUsers(tenantId: number): Promise<CommonApiResponse<PlatformTenantUser[]>> {
    return ApiService.get<PlatformTenantUser[]>(`platform/tenants/${tenantId}/users`);
  }

  static updateTenantUser(
    tenantId: number,
    userId: number,
    payload: Partial<{ role: string; isActive: boolean }>
  ): Promise<CommonApiResponse<null>> {
    return ApiService.put<null>(`platform/tenants/${tenantId}/users/${userId}`, payload);
  }

  static updateTenantLicenses(tenantId: number, maxUsers: number): Promise<CommonApiResponse<{ maxUsers: number; activeUsers: number }>> {
    return ApiService.put(`platform/tenants/${tenantId}/licenses`, { maxUsers });
  }

  static updateTenantBilling(
    tenantId: number,
    payload: Partial<{ plan: string; billingStatus: string }>
  ): Promise<CommonApiResponse<{ plan: string; billingStatus: string }>> {
    return ApiService.put(`platform/tenants/${tenantId}/billing`, payload);
  }

  static getTenantFeatures(tenantId: number): Promise<CommonApiResponse<Record<string, boolean>>> {
    return ApiService.get(`platform/tenants/${tenantId}/features`);
  }

  static updateTenantFeatures(tenantId: number, payload: Record<string, boolean>): Promise<CommonApiResponse<Record<string, boolean>>> {
    return ApiService.put(`platform/tenants/${tenantId}/features`, payload);
  }

  static updateTenantPermissionsMatrix(
    tenantId: number,
    payload: { roles: Record<string, Record<string, boolean>> } | Record<string, Record<string, boolean>>
  ): Promise<CommonApiResponse<{ permissionsMatrix: Record<string, Record<string, boolean>> }>> {
    return ApiService.put(`platform/tenants/${tenantId}/permissions/matrix`, payload);
  }

  static listTenantInvitations(
    tenantId: number,
    status = 'pending'
  ): Promise<CommonApiResponse<PlatformInvitation[]>> {
    return ApiService.get<PlatformInvitation[]>(`platform/tenants/${tenantId}/invitations?status=${encodeURIComponent(status)}`);
  }

  static revokeTenantInvitation(
    tenantId: number,
    invitationId: number
  ): Promise<CommonApiResponse<PlatformInvitation>> {
    return ApiService.post<PlatformInvitation>(`platform/tenants/${tenantId}/invitations/${invitationId}/revoke`, {});
  }

  static resendTenantInvitation(
    tenantId: number,
    payload: { invitationId?: number; email?: string; role?: string; name?: string }
  ): Promise<CommonApiResponse<PlatformInvitation>> {
    return ApiService.post<PlatformInvitation>(`platform/tenants/${tenantId}/invitations/resend`, payload);
  }

  static inviteTenantUser(
    tenantId: number,
    payload: { email: string; name?: string; role?: 'tenant_admin' | 'admin' | 'user' | 'viewer' | 'auditor' }
  ): Promise<CommonApiResponse<{
    inviteToken: string;
    expiresAt: string;
    email: string;
    role: string;
    inviteLink?: string;
    emailSent?: boolean;
  }>> {
    return ApiService.post(`platform/tenants/${tenantId}/users/invite`, payload);
  }
}
