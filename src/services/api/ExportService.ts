const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
type AnalysisType = 'call' | 'chat' | 'email';
type ExportReportKind = 'dataset' | 'call_details' | 'anomalies' | 'compliance' | 'agent_performance';

class ExportServiceClass {
  private buildAuthHeaders(accept: string): HeadersInit {
    const token = localStorage.getItem('authToken');
    return {
      Accept: accept,
      ...(token ? { Authorization: `Bearer ${token}`, 'x-auth-token': token } : {}),
    };
  }

  private buildQuery(
    fromDate?: string,
    toDate?: string,
    analysisType: AnalysisType = 'call',
    opts?: { report?: ExportReportKind }
  ): string {
    const queryParams = new URLSearchParams();
    if (fromDate) queryParams.append('from_date', fromDate);
    if (toDate) queryParams.append('to_date', toDate);
    queryParams.append('analysis_type', analysisType);
    if (opts?.report && opts.report !== 'dataset') queryParams.append('report', opts.report);
    return queryParams.toString() ? `?${queryParams.toString()}` : '';
  }

  /**
   * Export data as Excel and trigger download
   */
  async exportExcel(
    fromDate?: string,
    toDate?: string,
    analysisType: AnalysisType = 'call',
    opts?: { report?: ExportReportKind }
  ): Promise<void> {
    try {
      const url = `${API_BASE_URL}/export/excel${this.buildQuery(fromDate, toDate, analysisType, opts)}`;
      
      const response = await fetch(url, {
        method: 'GET',
        headers: this.buildAuthHeaders('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'),
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Export failed');
      }
      
      const blob = await response.blob();
      const label = opts?.report && opts.report !== 'dataset' ? `${analysisType}_${opts.report}` : `${analysisType}s`;
      this.downloadBlob(blob, `weaudit_${label}_${this.getTimestamp()}.xlsx`);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Helper to trigger file download
   */
  private downloadBlob(blob: Blob, filename: string): void {
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  }

  /**
   * Get formatted timestamp for filenames
   */
  private getTimestamp(): string {
    const now = new Date();
    return now.toISOString().slice(0, 19).replace(/[-:T]/g, '').slice(0, 14);
  }
}

export const ExportService = new ExportServiceClass();
