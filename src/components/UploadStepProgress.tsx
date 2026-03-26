import React from 'react';
import { CheckCircle, Circle, Loader2 } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export type UploadPipelineStep = 'uploaded' | 'transcribing' | 'classifying' | 'done' | 'error';

const steps: Array<{ key: Exclude<UploadPipelineStep, 'error'>; label: string }> = [
  { key: 'uploaded', label: 'Uploaded' },
  { key: 'transcribing', label: 'Transcribing' },
  { key: 'classifying', label: 'Classifying' },
  { key: 'done', label: 'Done' },
];

function stepIndex(step: UploadPipelineStep) {
  if (step === 'error') return -1;
  return steps.findIndex((s) => s.key === step);
}

export const UploadStepProgress: React.FC<{
  step: UploadPipelineStep;
}> = ({ step }) => {
  const { theme } = useTheme();

  if (step === 'error') {
    return (
      <div className={`text-xs font-medium ${theme === 'dark' ? 'text-red-300' : 'text-red-600'}`}>
        Error
      </div>
    );
  }

  const current = stepIndex(step);

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {steps.map((s, idx) => {
        const isDone = idx < current || step === 'done';
        const isCurrent = idx === current && step !== 'done';
        const textClass =
          isDone
            ? theme === 'dark'
              ? 'text-green-300'
              : 'text-green-700'
            : isCurrent
              ? theme === 'dark'
                ? 'text-primary-300'
                : 'text-primary-700'
              : theme === 'dark'
                ? 'text-dark-500'
                : 'text-dark-400';

        return (
          <div key={s.key} className="flex items-center gap-2">
            <div className={`flex items-center gap-1.5 ${textClass}`}>
              {isDone ? (
                <CheckCircle className="w-3.5 h-3.5" />
              ) : isCurrent ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Circle className="w-3.5 h-3.5" />
              )}
              <span className="text-[11px] font-semibold">{s.label}</span>
            </div>
            {idx < steps.length - 1 && (
              <span className={theme === 'dark' ? 'text-dark-600' : 'text-dark-300'}>→</span>
            )}
          </div>
        );
      })}
    </div>
  );
};

