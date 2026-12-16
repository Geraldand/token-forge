import React from 'react';
import { RotateCcw } from 'lucide-react';

interface SliderControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  defaultValue?: number;
  formatValue?: (v: number) => string;
  onChange: (value: number) => void;
  onDragStart?: () => void;
  onDragEnd?: () => void;
}

export const SliderControl: React.FC<SliderControlProps> = ({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  defaultValue,
  formatValue,
  onChange,
  onDragStart,
  onDragEnd,
}) => {
  const display = formatValue
    ? formatValue(value)
    : `${step < 1 ? value.toFixed(step < 0.1 ? 2 : 1) : Math.round(value)}${unit}`;

  const isModified =
    defaultValue !== undefined && Math.abs(value - defaultValue) > (step || 1) * 0.4;

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-[#a8a8b3] truncate pr-2">{label}</span>
        <div className="flex items-center gap-1 shrink-0">
          {isModified && defaultValue !== undefined && (
            <button
              type="button"
              onClick={() => onChange(defaultValue)}
              className="text-[#6e6e7a] hover:text-[#e5a93c] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-2.5 h-2.5" />
            </button>
          )}
          <span className="font-mono text-[11px] text-[#d4d4dc] min-w-[36px] text-right">
            {display}
          </span>
        </div>
      </div>
      <input
        type="range"
        className="studio-slider w-full block"
        min={min}
        max={max}
        step={step}
        value={value}
        onPointerDown={onDragStart}
        onPointerUp={onDragEnd}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
    </div>
  );
};

export const SectionHeader: React.FC<{
  title: string;
  action?: React.ReactNode;
}> = ({ title, action }) => (
  <div className="flex items-center justify-between mb-2">
    <h3 className="text-[11px] font-semibold tracking-wide text-[#8e8e9c] uppercase">{title}</h3>
    {action}
  </div>
);
