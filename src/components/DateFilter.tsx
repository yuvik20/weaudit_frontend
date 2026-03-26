import React from 'react';
import { Button, DatePicker } from 'antd';
import type { Dayjs } from 'dayjs';
import dayjs from 'dayjs';
import { Calendar, ChevronDown } from 'lucide-react';

const { RangePicker } = DatePicker;

export type DateRangeValue = [Dayjs | null, Dayjs | null] | null;

type DatePreset = {
  label: string;
  value: [Dayjs, Dayjs];
};

export interface DateFilterProps {
  selectedRange?: DateRangeValue;
  defaultRange?: DateRangeValue;
  onApply?: (startDate: string | undefined, endDate: string | undefined, range: DateRangeValue) => void;
  onChange?: (range: DateRangeValue) => void;
  loading?: boolean;
  showPresets?: boolean;
  showApplyButton?: boolean;
  buttonText?: string;
  presets?: DatePreset[];
}

const DEFAULT_PRESETS: DatePreset[] = [
  { label: 'Today', value: [dayjs(), dayjs()] },
  { label: 'Last 7 Days', value: [dayjs().subtract(7, 'day'), dayjs()] },
  { label: 'Last 30 Days', value: [dayjs().subtract(30, 'day'), dayjs()] },
  { label: 'This Month', value: [dayjs().startOf('month'), dayjs().endOf('month')] },
];

const DateFilter: React.FC<DateFilterProps> = ({
  selectedRange,
  defaultRange = [dayjs().subtract(7, 'day'), dayjs()],
  onApply,
  onChange,
  loading = false,
  showPresets = true,
  showApplyButton = true,
  buttonText = 'Apply',
  presets,
}) => {
  const [pendingRange, setPendingRange] = React.useState<DateRangeValue>(selectedRange ?? defaultRange);

  React.useEffect(() => {
    setPendingRange(selectedRange ?? defaultRange);
  }, [defaultRange, selectedRange]);

  const resolvedPresets = showPresets ? (presets ?? DEFAULT_PRESETS) : undefined;

  const handleRangeChange = (dates: DateRangeValue) => {
    setPendingRange(dates);
    onChange?.(dates);
  };

  const handleApply = () => {
    const startDate = pendingRange?.[0]?.format('YYYY-MM-DD');
    const endDate = pendingRange?.[1]?.format('YYYY-MM-DD');
    onApply?.(startDate, endDate, pendingRange);
  };

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <div className="weaudit-date-filter h-10 min-w-[280px] rounded-xl border transition-all duration-300">
        <div className="flex h-full items-center gap-2 px-3">
          <Calendar className="weaudit-date-filter-icon w-4 h-4 shrink-0" />
          <RangePicker
            value={pendingRange}
            onChange={(dates) => handleRangeChange((dates as DateRangeValue) ?? null)}
            format="DD MMM YYYY"
            presets={resolvedPresets}
            popupClassName="weaudit-date-filter-dropdown"
            disabled={loading}
            allowClear
            inputReadOnly
            placeholder={['Select Date Range', 'Select Date Range']}
            suffixIcon={<ChevronDown className="weaudit-date-filter-chevron w-4 h-4" />}
            className="weaudit-date-filter-picker h-full flex-1 !border-0 !bg-transparent !px-0 !shadow-none"
          />
        </div>
      </div>

      {showApplyButton && (
        <Button
          type="primary"
          onClick={handleApply}
          loading={loading}
          disabled={!pendingRange || !pendingRange[0] || !pendingRange[1]}
          className="!h-10 !rounded-xl !px-4"
        >
          {buttonText}
        </Button>
      )}
    </div>
  );
};

export default DateFilter;
