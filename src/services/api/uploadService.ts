import type { CommonApiResponse } from '../../types/apiResponse';
import { ApiService } from '../common/apiService';

export interface UploadResponse {
  filename: string;
  size: number;
  size_mb: number;
  path: string;
  audio_url?: string;
  audit_id?: number | null;
}

export interface ChatUploadResponse {
  transcription_id: number;
  analysis_type: 'chat';
  title: string;
  agent_name: string;
  created_at: string | null;
}

export interface EmailUploadResponse {
  transcription_id: number;
  analysis_type: 'email';
  title: string;
  agent_name: string;
  created_at: string | null;
}

export interface UploadStatusResponse {
  uploaded_files: Array<{
    filename: string;
    size: number;
    size_mb: number;
    uploaded_at: number;
  }>;
  transcription_status: Record<string, {
    transcribed_at: string | null;
    uploaded_at: number | null;
    classification_status: number;
  }>;
}

export interface ChatStatusResponse {
  chat_status: Array<{
    transcription_id: number;
    title: string;
    agent_name: string;
    created_at: string | null;
    uploaded_at: number | null;
    classification_status: number;
  }>;
}

export interface EmailStatusResponse {
  email_status: Array<{
    transcription_id: number;
    title: string;
    agent_name: string;
    created_at: string | null;
    uploaded_at: number | null;
    classification_status: number;
  }>;
}

export class UploadService {
  /**
   * Upload an audio file
   * @param formData FormData containing the file
   * @returns Promise resolving to upload response
   */
  public static async uploadAudio(formData: FormData): Promise<CommonApiResponse<UploadResponse>> {
    try {
      // Use axios directly for file upload with FormData
      const api = (await import('../../api/axios')).default;
      
      const response = await api.post('upload/audio', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      
      return response.data;
    } catch (error: any) {
      console.error('Upload error:', error);
      return {
        success: false,
        message: error.response?.data?.message || error.message || 'Upload failed',
      };
    }
  }

  /**
   * Get upload status and transcription status
   * @returns Promise resolving to upload status
   */
  public static async getUploadStatus(): Promise<CommonApiResponse<UploadStatusResponse>> {
    return ApiService.get<UploadStatusResponse>('upload/audio/status');
  }

  public static async uploadChat(payload: FormData | Record<string, unknown>): Promise<CommonApiResponse<ChatUploadResponse>> {
    try {
      const api = (await import('../../api/axios')).default;
      const isFormData = payload instanceof FormData;
      const response = await api.post('upload/chat', payload, {
        headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
      });
      return response.data;
    } catch (error: any) {
      console.error('Chat upload error:', error);
      return {
        success: false,
        message: error.response?.data?.message || error.message || 'Chat submission failed',
      };
    }
  }

  public static async getChatStatus(): Promise<CommonApiResponse<ChatStatusResponse>> {
    return ApiService.get<ChatStatusResponse>('upload/chat/status');
  }

  public static async uploadEmail(payload: FormData | Record<string, unknown>): Promise<CommonApiResponse<EmailUploadResponse>> {
    try {
      const api = (await import('../../api/axios')).default;
      const isFormData = payload instanceof FormData;
      const response = await api.post('upload/email', payload, {
        headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
      });
      return response.data;
    } catch (error: any) {
      console.error('Email upload error:', error);
      return {
        success: false,
        message: error.response?.data?.message || error.message || 'Email submission failed',
      };
    }
  }

  public static async getEmailStatus(): Promise<CommonApiResponse<EmailStatusResponse>> {
    return ApiService.get<EmailStatusResponse>('upload/email/status');
  }
}

