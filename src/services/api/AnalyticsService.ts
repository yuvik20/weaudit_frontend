import type {
  CallStats,
  CallDetail,
  WeeklyData,
  QualityTrendData,
  AnalysisType,
} from "../../types/dashboard.types";
import type { CommonApiResponse } from "../../types/apiResponse";
import { ApiService } from "../common/apiService";

// Updated interface to match the actual API response structure
interface AnalyticsGraphApiResponse {
  totalCalls: Array<{ date: string; value: number }>;
  highQualityCalls: Array<{ date: string; value: number }>;
  mediumQualityCalls: Array<{ date: string; value: number }>;
  lowQualityCalls: Array<{ date: string; value: number }>;
}

// Interface for the processed analytics data (totals)
interface AnalyticsGraphData {
  totalCalls: number;
  highQualityCalls: number;
  mediumQualityCalls: number;
  lowQualityCalls: number;
}

// Interface that includes both time series and totals
interface AnalyticsGraphWithTimeSeries extends AnalyticsGraphData {
  timeSeriesData: {
    totalCalls: Array<{ date: string; value: number }>;
    highQualityCalls: Array<{ date: string; value: number }>;
    mediumQualityCalls: Array<{ date: string; value: number }>;
    lowQualityCalls: Array<{ date: string; value: number }>;
  };
}

export class AnalyticsService {
  // Keep track of created blob URLs to prevent memory leaks
  private static activeBlobUrls = new Set<string>();

  /**
   * Build query params for API requests
   */
  private static buildQueryParamsManual(params: {
    startDate?: string;
    endDate?: string;
    pageNo?: number;
    perPage?: number;
    search?: string;
    analysisType?: AnalysisType;
  }): string {
    const queryParts: string[] = [];

    if (params.startDate) {
      queryParts.push(`from_date=${encodeURIComponent(params.startDate)}`);
    }
    if (params.endDate) {
      queryParts.push(`to_date=${encodeURIComponent(params.endDate)}`);
    }
    if (params.pageNo) {
      queryParts.push(`pageNo=${params.pageNo}`);
    }
    if (params.perPage) {
      queryParts.push(`per_page=${params.perPage}`);
    }
    if (params.search) {
      queryParts.push(`search=${encodeURIComponent(params.search)}`);
    }
    if (params.analysisType) {
      queryParts.push(`analysis_type=${encodeURIComponent(params.analysisType)}`);
    }

    return queryParts.length > 0 ? `?${queryParts.join("&")}` : "";
  }

  /**
   * Helper function to calculate totals from time series data
   */
  private static calculateTotalsFromTimeSeries(
    timeSeriesData: Array<{ date: string; value: number }>
  ): number {
    return timeSeriesData.reduce((sum, item) => sum + item.value, 0);
  }

  /**
   * Transforms call detail to include audio URL
   */
  private static async transformCallDetailWithAuthenticatedAudio(
    callDetail: any
  ): Promise<CallDetail & { audioBlobUrl?: string }> {
    const isCall = (callDetail.analysisType || 'call') === 'call';
    const base = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api').replace(/\/+$/, '');
    const audioUrl = isCall ? `${base}/audio/stream/${encodeURIComponent(callDetail.audioFileName)}` : undefined;
   
    return {
      transcriptionId: callDetail.transcriptionId,
      analysisType: callDetail.analysisType || 'call',
      itemName: callDetail.itemName || callDetail.audioFileName,
      telecallerId: callDetail.telecallerId,
      agentName: callDetail.agentName,
      quality: callDetail.quality,
      reasonForScore: callDetail.reasonForScore,
      evaluationDomains: callDetail.evaluationDomains,
      transcript: callDetail.transcript,
      diarization: callDetail.diarization,
      audioUrl: audioUrl,
      audioFileName: callDetail.audioFileName,
      callDuration: callDetail.callDuration,
      callStartTime: callDetail.callStartTime,
      createdAt: callDetail.createdAt,
      silenceTime: callDetail.silenceTime,
      silenceCount: callDetail.silenceCount,
      talkOverCount: callDetail.talkOverCount,
      talkOverPercentage: callDetail.talkOverPercentage,
      sentimentScore: callDetail.sentimentScore,
      sentimentLabel: callDetail.sentimentLabel,
      emotionScores: callDetail.emotionScores,
      tags: callDetail.tags,
    };
  }

  public static async getSentimentTrend(
    startDate?: string,
    endDate?: string,
    analysisType: AnalysisType = 'call'
  ): Promise<CommonApiResponse<Array<{ date: string; positive: number; negative: number; neutral: number }>>> {
    const queryParams = this.buildQueryParamsManual({ startDate, endDate, analysisType });
    const endpoint = `analytics/sentiment-trend${queryParams}`;
    return ApiService.get<Array<{ date: string; positive: number; negative: number; neutral: number }>>(endpoint);
  }

  public static async getCallNotes(transcriptionId: number): Promise<CommonApiResponse<Array<{
    note_id: number;
    transcription_id: number;
    user_id: number | null;
    note_text: string;
    timestamp_sec: number | null;
    created_at: string | null;
    user_name?: string | null;
    user_email?: string | null;
  }>>> {
    return ApiService.get(`analytics/calls/${transcriptionId}/notes`);
  }

  public static async addCallNote(transcriptionId: number, payload: { note_text: string; timestamp_sec?: number | null }): Promise<CommonApiResponse<{
    note_id: number;
    transcription_id: number;
    user_id: number | null;
    note_text: string;
    timestamp_sec: number | null;
    created_at: string | null;
  }>> {
    return ApiService.post(`analytics/calls/${transcriptionId}/notes`, payload);
  }

  public static async bulkUpdateCallTags(payload: { transcription_ids: number[]; tag: string; action: 'add' | 'remove' }): Promise<CommonApiResponse<null>> {
    return ApiService.post('analytics/calls/tags', payload);
  }

  public static async getConversationNotes(transcriptionId: number): Promise<CommonApiResponse<Array<{
    note_id: number;
    transcription_id: number;
    user_id: number | null;
    note_text: string;
    timestamp_sec: number | null;
    created_at: string | null;
    user_name?: string | null;
    user_email?: string | null;
  }>>> {
    return this.getCallNotes(transcriptionId);
  }

  public static async addConversationNote(transcriptionId: number, payload: { note_text: string; timestamp_sec?: number | null }): Promise<CommonApiResponse<{
    note_id: number;
    transcription_id: number;
    user_id: number | null;
    note_text: string;
    timestamp_sec: number | null;
    created_at: string | null;
  }>> {
    return this.addCallNote(transcriptionId, payload);
  }

  public static async bulkUpdateConversationTags(payload: { transcription_ids: number[]; tag: string; action: 'add' | 'remove' }): Promise<CommonApiResponse<null>> {
    return this.bulkUpdateCallTags(payload);
  }

  /**
   * Fetches analytics graph data and processes it to return both totals and time series
   */
  public static async getAnalyticsGraph(
    startDate?: string,
    endDate?: string,
    analysisType: AnalysisType = 'call'
  ): Promise<CommonApiResponse<AnalyticsGraphWithTimeSeries>> {
    try {
      const queryParams = this.buildQueryParamsManual({ startDate, endDate, analysisType });
      const endpoint = `analytics/analytics-graph${queryParams}`;

      const response = await ApiService.get<AnalyticsGraphApiResponse>(endpoint);

      if (response.success && response.data) {
        const totalCalls = this.calculateTotalsFromTimeSeries(response.data.totalCalls);
        const highQualityCalls = this.calculateTotalsFromTimeSeries(response.data.highQualityCalls);
        const mediumQualityCalls = this.calculateTotalsFromTimeSeries(response.data.mediumQualityCalls);
        const lowQualityCalls = this.calculateTotalsFromTimeSeries(response.data.lowQualityCalls);

        const processedData: AnalyticsGraphWithTimeSeries = {
          totalCalls,
          highQualityCalls,
          mediumQualityCalls,
          lowQualityCalls,
          timeSeriesData: {
            totalCalls: response.data.totalCalls,
            highQualityCalls: response.data.highQualityCalls,
            mediumQualityCalls: response.data.mediumQualityCalls,
            lowQualityCalls: response.data.lowQualityCalls,
          },
        };

        return {
          success: response.success,
          message: response.message,
          data: processedData,
        };
      }

      return {
        success: false,
        message: response.message || "Failed to fetch analytics graph data",
        data: undefined as any,
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Fetches only the totals from analytics graph data (for backward compatibility)
   */
  public static async getAnalyticsGraphTotals(
    startDate?: string,
    endDate?: string,
    analysisType: AnalysisType = 'call'
  ): Promise<CommonApiResponse<AnalyticsGraphData>> {
    try {
      const response = await this.getAnalyticsGraph(startDate, endDate, analysisType);
      
      if (response.success && response.data) {
        const totalsData: AnalyticsGraphData = {
          totalCalls: response.data.totalCalls,
          highQualityCalls: response.data.highQualityCalls,
          mediumQualityCalls: response.data.mediumQualityCalls,
          lowQualityCalls: response.data.lowQualityCalls,
        };

        return {
          ...response,
          data: totalsData,
        };
      }

      return response as CommonApiResponse<AnalyticsGraphData>;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Fetches call statistics for a given date range
   */
  public static async getCallStats(
    startDate?: string,
    endDate?: string,
    analysisType: AnalysisType = 'call'
  ): Promise<CommonApiResponse<{ callStats: CallStats }>> {
    try {
      const queryParams = this.buildQueryParamsManual({ startDate, endDate, analysisType });
      const endpoint = `analytics/days-quality${queryParams}`;
      return await ApiService.get<{ callStats: CallStats }>(endpoint);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Fetches paginated call details with optional date filtering and adds authenticated audio URLs
   */
  public static async getCallDetails(
    page: number = 1,
    startDate?: string,
    endDate?: string,
    search?: string,
    analysisType: AnalysisType = 'call',
    perPage?: number
  ): Promise<
    CommonApiResponse<{
      callDetails: (CallDetail & { audioBlobUrl?: string })[];
      pagination: any;
    }>
  > {
    try {
      const queryParams = this.buildQueryParamsManual({
        pageNo: page,
        perPage,
        startDate,
        endDate,
        search,
        analysisType,
      });
      const endpoint = `analytics/call-details${queryParams}`;

      const response = await ApiService.get<{
        callDetails: any[];
        pagination: any;
      }>(endpoint);

      if (response.success && response.data) {
        const transformedCallDetails = await Promise.all(
          response.data.callDetails.map(async (callDetail) => {
            return await this.transformCallDetailWithAuthenticatedAudio(callDetail);
          })
        );

        return {
          ...response,
          data: {
            callDetails: transformedCallDetails,
            pagination: response.data.pagination,
          },
        };
      }

      return response as CommonApiResponse<{
        callDetails: (CallDetail & { audioBlobUrl?: string })[];
        pagination: any;
      }>;
    } catch (error) {
      throw error;
    }
  }

  public static async getAllCallDetails(
    startDate?: string,
    endDate?: string,
    search?: string,
    analysisType: AnalysisType = 'call',
    perPage: number = 100
  ): Promise<(CallDetail & { audioBlobUrl?: string })[]> {
    const firstPageResponse = await this.getCallDetails(1, startDate, endDate, search, analysisType, perPage);

    if (!firstPageResponse.success || !firstPageResponse.data) {
      throw new Error(firstPageResponse.message || 'Failed to fetch call details');
    }

    const allCallDetails = [...firstPageResponse.data.callDetails];
    const totalPages = firstPageResponse.data.pagination?.totalPages || 1;

    if (totalPages <= 1) {
      return allCallDetails;
    }

    const concurrency = 4;
    for (let pageStart = 2; pageStart <= totalPages; pageStart += concurrency) {
      const pages = Array.from(
        { length: Math.min(concurrency, totalPages - pageStart + 1) },
        (_, index) => pageStart + index
      );

      const batchResponses = await Promise.all(
        pages.map((pageNo) => this.getCallDetails(pageNo, startDate, endDate, search, analysisType, perPage))
      );

      batchResponses.forEach((response) => {
        if (!response.success || !response.data) {
          throw new Error(response.message || 'Failed to fetch all call details');
        }

        allCallDetails.push(...response.data.callDetails);
      });
    }

    return allCallDetails;
  }

  /**
   * Fetches quality trend data for analytics charts
   */
  public static async getQualityTrends(
    startDate?: string,
    endDate?: string,
    analysisType: AnalysisType = 'call'
  ): Promise<CommonApiResponse<{ qualityTrends: QualityTrendData[] }>> {
    try {
      const queryParams = this.buildQueryParamsManual({ startDate, endDate, analysisType });
      const endpoint = `analytics/days-quality${queryParams}`;
      return await ApiService.get<{ qualityTrends: QualityTrendData[] }>(endpoint);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Fetches and transforms analytics graph data into weekly format with actual call counts
   */
  public static async getWeeklyData(
    startDate?: string,
    endDate?: string,
    analysisType: AnalysisType = 'call'
  ): Promise<WeeklyData[]> {
    try {
      const response = await this.getAnalyticsGraph(startDate, endDate, analysisType);

      if (!response.success || !response.data) {
        throw new Error(response.message || "Failed to fetch weekly data");
      }

      const { timeSeriesData } = response.data;

      // Transform time series data into weekly format
      const dateMap = new Map<string, WeeklyData>();

      // Process all data points
      timeSeriesData.totalCalls.forEach((item) => {
        if (!dateMap.has(item.date)) {
          dateMap.set(item.date, {
            week: item.date,
            totalCalls: 0,
            highQualityCalls: 0,
            mediumQualityCalls: 0,
            lowQualityCalls: 0,
          });
        }
        const entry = dateMap.get(item.date)!;
        entry.totalCalls = item.value;
      });

      timeSeriesData.highQualityCalls.forEach((item) => {
        const entry = dateMap.get(item.date);
        if (entry) entry.highQualityCalls = item.value;
      });

      timeSeriesData.mediumQualityCalls.forEach((item) => {
        const entry = dateMap.get(item.date);
        if (entry) entry.mediumQualityCalls = item.value;
      });

      timeSeriesData.lowQualityCalls.forEach((item) => {
        const entry = dateMap.get(item.date);
        if (entry) entry.lowQualityCalls = item.value;
      });

      // Sort by date and return as array
      return Array.from(dateMap.values()).sort((a, b) => 
        a.week.localeCompare(b.week)
      );
    } catch (error) {
      throw error;
    }
  }

  /**
   * Combined method to fetch call details with total call count
   */
  public static async getCallDetailsWithStats(
    page: number = 1,
    startDate?: string,
    endDate?: string,
    search?: string,
    analysisType: AnalysisType = 'call'
  ): Promise<{
    callDetails: (CallDetail & { audioBlobUrl?: string })[];
    callcount: number;
    pagination: any;
  }> {
    try {
      const [detailsResponse, statsResponse] = await Promise.all([
        this.getCallDetails(page, startDate, endDate, search, analysisType),
        this.getCallStats(startDate, endDate, analysisType),
      ]);

      if (!detailsResponse.success || !detailsResponse.data) {
        throw new Error(detailsResponse.message || "Failed to fetch call details");
      }

      if (!statsResponse.success || !statsResponse.data) {
        throw new Error(statsResponse.message || "Failed to fetch call stats");
      }

      return {
        callDetails: detailsResponse.data.callDetails,
        callcount: detailsResponse.data.pagination?.total || statsResponse.data.callStats.totalCalls,
        pagination: detailsResponse.data.pagination,
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Combined method to fetch analytics graph data with quality breakdown percentages
   */
  public static async getAnalyticsGraphWithPercentages(
    startDate?: string,
    endDate?: string,
    analysisType: AnalysisType = 'call'
  ): Promise<AnalyticsGraphData & {
    highQualityPercent: number;
    mediumQualityPercent: number;
    lowQualityPercent: number;
  }> {
    try {
      const response = await this.getAnalyticsGraphTotals(startDate, endDate, analysisType);

      if (!response.success || !response.data) {
        throw new Error(response.message || "Failed to fetch analytics graph data");
      }

      const data = response.data;
      const totalCalls = data.totalCalls;

      const highQualityPercent = totalCalls > 0 ? Math.round((data.highQualityCalls / totalCalls) * 100) : 0;
      const mediumQualityPercent = totalCalls > 0 ? Math.round((data.mediumQualityCalls / totalCalls) * 100) : 0;
      const lowQualityPercent = totalCalls > 0 ? Math.round((data.lowQualityCalls / totalCalls) * 100) : 0;

      return {
        ...data,
        highQualityPercent,
        mediumQualityPercent,
        lowQualityPercent,
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Utility method to test audio URL accessibility with authentication
   */
  public static async testAudioUrl(audioUrl: string): Promise<boolean> {
    try {
      return await ApiService.head(audioUrl);
    } catch {
      return false;
    }
  }

  /**
   * Fetches audio blob with authentication for secure playback
   */
  public static async getAuthenticatedAudioBlob(audioUrl: string): Promise<string | null> {
    try {
      const blob = await ApiService.getBlob(audioUrl);
      
      if (!blob) {
        return null;
      }
      
      const blobUrl = URL.createObjectURL(blob);
      this.activeBlobUrls.add(blobUrl);
      return blobUrl;
    } catch {
      return null;
    }
  }

  /**
   * Cleanup method to revoke blob URLs to prevent memory leaks
   */
  public static revokeAudioBlob(blobUrl: string): void {
    try {
      if (blobUrl && blobUrl.startsWith("blob:")) {
        URL.revokeObjectURL(blobUrl);
        this.activeBlobUrls.delete(blobUrl);
      }
    } catch {
      // Silently handle errors
    }
  }

  /**
   * Cleanup all active blob URLs
   */
  public static cleanupAllBlobUrls(): void {
    this.activeBlobUrls.forEach((blobUrl) => {
      try {
        URL.revokeObjectURL(blobUrl);
      } catch {
        // Silently handle errors
      }
    });
    this.activeBlobUrls.clear();
  }

  /**
   * Get all currently active blob URLs (for debugging)
   */
  public static getActiveBlobUrls(): string[] {
    return Array.from(this.activeBlobUrls);
  }
}
