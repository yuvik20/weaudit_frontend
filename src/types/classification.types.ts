export type Classification = {
  classification_id: number;
  classification_description: string;
  classification_score: number;
  is_system: boolean;
};

export type ClassificationCreatePayload = {
  classification_description: string;
  classification_score?: number;
};

export type ClassificationUpdatePayload = {
  classification_description?: string;
  classification_score?: number;
};
