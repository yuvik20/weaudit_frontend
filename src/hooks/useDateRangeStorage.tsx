// hooks/useDateRangeStorage.ts
import { useState } from 'react';
import dayjs, { Dayjs } from 'dayjs';

export interface DateRangeStorageConfig {
  pageKey: string; // Unique identifier for each page (e.g., 'analytics', 'call-quality-dashboard')
  defaultRange?: [Dayjs | null, Dayjs | null] | null;
}

export interface StoredDateRange {
  startDate: string;
  endDate: string;
  timestamp: number; // When it was saved
}

const STORAGE_PREFIX = 'dateRange_';

/** Key for user preference: default date range in days (7, 30, or 90). Used when a page has no stored range. */
export const PREFERENCES_DEFAULT_DATE_RANGE_KEY = 'preferences_defaultDateRangeDays';
export const DEFAULT_DATE_RANGE_DAYS = 7;

export function getDefaultDateRangeFromPreference(): [Dayjs, Dayjs] {
  if (typeof window === 'undefined') return [dayjs().subtract(DEFAULT_DATE_RANGE_DAYS, 'd'), dayjs()];
  try {
    const stored = localStorage.getItem(PREFERENCES_DEFAULT_DATE_RANGE_KEY);
    const days = stored ? parseInt(stored, 10) : DEFAULT_DATE_RANGE_DAYS;
    const d = [7, 30, 90].includes(days) ? days : DEFAULT_DATE_RANGE_DAYS;
    return [dayjs().subtract(d, 'd'), dayjs()];
  } catch {
    return [dayjs().subtract(DEFAULT_DATE_RANGE_DAYS, 'd'), dayjs()];
  }
}

export function setDefaultDateRangePreference(days: 7 | 30 | 90): void {
  try {
    localStorage.setItem(PREFERENCES_DEFAULT_DATE_RANGE_KEY, String(days));
  } catch {
    // ignore
  }
}

export const useDateRangeStorage = ({ 
  pageKey, 
  defaultRange
}: DateRangeStorageConfig) => {
  const storageKey = `${STORAGE_PREFIX}${pageKey}`;
  // When no defaultRange is passed, use user preference (Last 7/30/90 days); otherwise use provided default
  const computedDefault = defaultRange ?? getDefaultDateRangeFromPreference();

  // Initialize state with stored value or default (from preference or prop)
  const [dateRange, setDateRange] = useState<[Dayjs | null, Dayjs | null] | null>(() => {
    if (typeof window === 'undefined') return computedDefault; // SSR check
    
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        const parsed: StoredDateRange = JSON.parse(stored);
        return [
          dayjs(parsed.startDate),
          dayjs(parsed.endDate)
        ];
      }
    } catch {
      // Silently fall back to default range
    }
    return computedDefault;
  });

  // Save to localStorage whenever dateRange changes
  const saveDateRange = (range: [Dayjs | null, Dayjs | null] | null) => {
    setDateRange(range);
    
    if (typeof window === 'undefined') return; // SSR check
    
    if (range && range[0] && range[1]) {
      const toStore: StoredDateRange = {
        startDate: range[0].format('YYYY-MM-DD'),
        endDate: range[1].format('YYYY-MM-DD'),
        timestamp: Date.now()
      };
      
      try {
        localStorage.setItem(storageKey, JSON.stringify(toStore));
      } catch {
        // Silently fail if localStorage is not available
      }
    }
  };

  // Get formatted dates for API calls
  const getFormattedDates = (): { startDate?: string; endDate?: string } => {
    if (dateRange && dateRange[0] && dateRange[1]) {
      return {
        startDate: dateRange[0].format('YYYY-MM-DD'),
        endDate: dateRange[1].format('YYYY-MM-DD')
      };
    }
    return {};
  };

  // Clear stored date range for this page
  const clearStoredRange = () => {
    if (typeof window === 'undefined') return; // SSR check
    
    try {
      localStorage.removeItem(storageKey);
      setDateRange(computedDefault);
    } catch {
      // Silently fail if localStorage is not available
    }
  };

  return {
    dateRange,
    saveDateRange,
    getFormattedDates,
    clearStoredRange
  };
};