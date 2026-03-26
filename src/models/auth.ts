// src/models/Auth.ts

/**
 * The payload (body) to be sent to the POST /login endpoint.
 * (This interface does not need to change)
 */
export interface LoginPayload {
  email: string;
  password: string;
  companySlug?: string;
}


/**
 * The shape of the data object within a successful login API response.
 * This now directly matches the new, flatter structure.
 */
export interface TenantData {
  id: number;
  slug: string;
  companyName: string;
}

export interface LoginSuccessData {
  id: number;
  name: string;
  email: string;
  role: string[];
  token: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
  tenant: TenantData;
}