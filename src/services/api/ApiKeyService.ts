import type { CommonApiResponse } from '../../types/apiResponse';
import { ApiService } from '../common/apiService';

export type ApiKeyListItem = {
  id: number;
  name: string;
  role: string;
  active: boolean;
  createdAt?: string | null;
  createdIp?: string | null;
  revokedAt?: string | null;
  lastUsedAt?: string | null;
  lastUsedIp?: string | null;
  key_preview?: string;
};

export type ApiKeyCreateResponse = {
  id: number;
  name: string;
  role: string;
  key: string;
  note?: string;
};

export class ApiKeyService {
  public static async list(): Promise<CommonApiResponse<ApiKeyListItem[]>> {
    return ApiService.get<ApiKeyListItem[]>('auth/api-keys');
  }

  public static async create(payload: { name: string; role?: string }): Promise<CommonApiResponse<ApiKeyCreateResponse>> {
    return ApiService.post<ApiKeyCreateResponse>('auth/generate-api-key', payload);
  }

  public static async revoke(id: number): Promise<CommonApiResponse<null>> {
    return ApiService.post<null>(`auth/revoke-api-key/${id}`, {});
  }
}

