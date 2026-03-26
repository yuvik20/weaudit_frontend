import type { CommonApiResponse } from '../../types/apiResponse';
import type { Classification, ClassificationCreatePayload, ClassificationUpdatePayload } from '../../types/classification.types';
import { ApiService } from '../common/apiService';

export type KeywordRule = {
  rule_id: number;
  category: string;
  keyword: string;
  severity: number;
  action: string | null;
  is_active: number;
  created_at?: string | null;
  updated_at?: string | null;
  created_by?: string | null;
};

export type KeywordRuleCreatePayload = {
  category: string;
  keyword: string;
  severity?: number;
  action?: string | null;
  is_active?: number;
};

export type KeywordRuleUpdatePayload = Partial<KeywordRuleCreatePayload>;

export class ClassificationService {
  public static async getClassifications(): Promise<CommonApiResponse<Classification[]>> {
    return ApiService.get<Classification[]>('classifications');
  }

  public static async createClassification(payload: ClassificationCreatePayload): Promise<CommonApiResponse<Classification>> {
    return ApiService.post<Classification>('classifications', payload);
  }

  public static async updateClassification(id: number, payload: ClassificationUpdatePayload): Promise<CommonApiResponse<Classification>> {
    return ApiService.put<Classification>(`classifications/${id}`, payload);
  }

  public static async deleteClassification(id: number): Promise<CommonApiResponse<null>> {
    return ApiService.delete<null>(`classifications/${id}`);
  }

  public static async getKeywordRules(): Promise<CommonApiResponse<KeywordRule[]>> {
    return ApiService.get<KeywordRule[]>('classifications/keywords');
  }

  public static async createKeywordRule(payload: KeywordRuleCreatePayload): Promise<CommonApiResponse<KeywordRule>> {
    return ApiService.post<KeywordRule>('classifications/keywords', payload);
  }

  public static async updateKeywordRule(ruleId: number, payload: KeywordRuleUpdatePayload): Promise<CommonApiResponse<KeywordRule>> {
    return ApiService.put<KeywordRule>(`classifications/keywords/${ruleId}`, payload);
  }

  public static async deleteKeywordRule(ruleId: number): Promise<CommonApiResponse<null>> {
    return ApiService.delete<null>(`classifications/keywords/${ruleId}`);
  }
}
