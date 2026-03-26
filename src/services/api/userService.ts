// src/services/api/UserService.ts

import type { LoginSuccessData } from '../../models/auth';
import type { CommonApiResponse } from '../../types/apiResponse';
import type { UserStatus } from '../../types/user.types';
import { ApiService } from '../common/apiService';
import type { User } from '../../interfaces/user.interface';

export class UserService {
  /**
  * Fetches a list of users, with an optional search query.
  * @param query The search string to filter users by.
  * @returns A promise that resolves to a CommonApiResponse containing an array of Users.
  */
  public static async getUsers(query?: string): Promise<CommonApiResponse<User[]>> {
    const endpoint = query ? `user?q=${encodeURIComponent(query)}` : 'user';
    return ApiService.get<User[]>(endpoint);
  }

    public static async signup(data: {
    name: string;
    email: string;
    password: string;
    companyName: string;
    gstNumber: string;
    companySlug?: string;
  }): Promise<CommonApiResponse<LoginSuccessData>> {
    return ApiService.post<LoginSuccessData>('auth/signup', data);
  }

  /**
   * Sends an invitation to a new user.
   * @param userData The name and email of the user to invite.
   * @returns A promise that resolves to a CommonApiResponse.
   */
  public static async inviteUser(userData: { name: string; email: string; role?: string }): Promise<CommonApiResponse<{
    invitationId: number;
    email: string;
    name: string;
    role: string;
    expiresAt: string;
    inviteLink: string;
    emailSent?: boolean;
  }>> {
    return ApiService.post('user/invite', userData);
  }

  public static async lookupInvite(token: string): Promise<CommonApiResponse<{
    email: string;
    name: string | null;
    role: string;
    tenant: { id: number; slug: string; companyName: string };
    expiresAt: string;
  }>> {
    return ApiService.get(`user/invite/lookup?token=${encodeURIComponent(token)}`);
  }

  public static async acceptInvite(data: { token: string; password: string; name?: string }): Promise<CommonApiResponse<LoginSuccessData>> {
    return ApiService.post<LoginSuccessData>('auth/accept-invite', data);
  }

  public static async deleteUser(userId: string): Promise<CommonApiResponse<null>> {
    return ApiService.delete<null>(`user/${userId}`);
  }

  /**
   * Updates a user's status (e.g., to active or disabled).
   * @param userId The ID of the user to update.
   * @param status The new status object.
   * @returns A promise that resolves to a CommonApiResponse.
   */
  public static async updateUserStatus(
    userId: string,
    status: { status?: number; role?: string }
  ): Promise<CommonApiResponse<null>> {
    return ApiService.put<null>(`user/${userId}`, status);
  }

  /**
   * Fetches user data by their ID.
   * @param emailID The ID of the user to fetch.
   * @returns A promise that resolves to a CommonApiResponse containing UserData.
   */
  public static async checkUser(emailID: string): Promise<CommonApiResponse<UserStatus>> {
    return ApiService.get<UserStatus>(`auth/checkUserExists?email=${emailID}`);
  }
  /**
   * Logs in a user.
   * @param emailID The email ID of the user to log in.
   * @param password The password of the user.
   * @returns A promise that resolves to a CommonApiResponse containing UserStatus.
   */
    public static async login(
    email: string,
    password: string,
    companySlug?: string
  ): Promise<CommonApiResponse<LoginSuccessData>> {
    return ApiService.post<LoginSuccessData>(`auth/login`, { email, password, companySlug });
  }

  public static async requestPasswordReset(email: string): Promise<CommonApiResponse<null>> {
    return ApiService.post<null>('auth/forgot-password', { email });
  }

  public static async resetPassword(token: string, password: string): Promise<CommonApiResponse<null>> {
    return ApiService.post<null>('auth/reset-password', { token, password });
  }

  public static async getAuditLog(params?: {
    event_type?: string;
    from_date?: string;
    to_date?: string;
    user?: string;
    request_ip?: string;
    limit?: number;
  }): Promise<CommonApiResponse<Array<{
    event_id: number;
    event_type: string;
    event_source: string;
    event_description: string;
    created_at: string | null;
    created_by: string | null;
    request_ip: string | null;
  }>>> {
    const qp = new URLSearchParams();
    if (params?.event_type) qp.set('event_type', params.event_type);
    if (params?.from_date) qp.set('from_date', params.from_date);
    if (params?.to_date) qp.set('to_date', params.to_date);
    if (params?.user) qp.set('user', params.user);
    if (params?.request_ip) qp.set('request_ip', params.request_ip);
    if (params?.limit) qp.set('limit', String(params.limit));
    const endpoint = qp.toString() ? `user/audit-log?${qp.toString()}` : 'user/audit-log';
    return ApiService.get(endpoint);
  }
}