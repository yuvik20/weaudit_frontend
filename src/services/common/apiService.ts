import api from '../../api/axios'; 

import type { CommonApiResponse } from '../../types/apiResponse';
import { AxiosError } from 'axios';

/**
 * A generic API service to handle all HTTP requests for the application.
 * This version is refactored to use the central Axios instance to leverage global interceptors.
 */
export class ApiService {
  /**
   * Performs a GET request.
   */
  public static async get<T>(endpoint: string): Promise<CommonApiResponse<T>> {
    return this.request<T>({ method: 'get', url: endpoint });
  }

  /**
   * Performs a POST request.
   */
  public static async post<T>(endpoint: string, body: any): Promise<CommonApiResponse<T>> {
    return this.request<T>({ method: 'post', url: endpoint, data: body });
  }

  /**
   * Performs a PUT request.
   */
  public static async put<T>(endpoint: string, body: any): Promise<CommonApiResponse<T>> {
    return this.request<T>({ method: 'put', url: endpoint, data: body });
  }

  /**
   * Performs a DELETE request.
   */
  public static async delete<T>(endpoint: string): Promise<CommonApiResponse<T>> {
    return this.request<T>({ method: 'delete', url: endpoint });
  }



  /**
   * Performs a GET request for binary data and returns it as a Blob.
   * This is ideal for fetching files like audio or images.
   */
  public static async getBlob(endpoint: string): Promise<Blob | null> {
    try {
      // The key is setting responseType to 'blob'
      const response = await api.get<Blob>(endpoint, {
        responseType: 'blob',
      });
      // For a blob response, the data is the blob itself
      return response.data;
    } catch (error) {
      console.error(`ApiService Error [GET BLOB ${endpoint}]:`, error);
      // Return null to indicate failure, allowing the caller to handle it
      return null;
    }
  }

  /**
   * Performs a HEAD request to check resource headers or existence.
   * Returns true if the request is successful (status 2xx).
   */


  public static async head(endpoint: string): Promise<boolean> {
    try {
      await api.head(endpoint);
      // If the request succeeds (doesn't throw), the resource is accessible.
      return true;
    } catch (error) {
      console.error(`ApiService Error [HEAD ${endpoint}]:`, error);
      return false;
    }
  }
  

  /**
   * The core request handling logic, now simplified to use the Axios instance.
   */
  private static async request<T>(config: { method: 'get' | 'post' | 'put' | 'delete', url: string, data?: any }): Promise<CommonApiResponse<T>> {
    try {
      const response = await api(config);
      return response.data as CommonApiResponse<T>;

    } catch (error) {
      console.error(`ApiService Error [${config.method.toUpperCase()} ${config.url}]:`, error);

      if (error instanceof AxiosError && error.response) {
        return error.response.data;
      }
      return {
        success: false,
        message: error instanceof Error ? error.message : 'An unexpected network error occurred.',
      };
    }
  }
}