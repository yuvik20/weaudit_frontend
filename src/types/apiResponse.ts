// src/services/api/apiResponse.ts

/**
 * A generic interface for a standardized API response.
 * @template T The type of the data payload in the response.
 */
export interface CommonApiResponse<T> {
  success: boolean;
  message: string;
  data?: T; // Data is optional, as it might not be present in error responses
  error?: string; // Optional field for detailed error messages from the server
}