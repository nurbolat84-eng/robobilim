import React from 'react';
import { GradeCategory } from '../types';

interface GradeSelectorProps {
  selectedGrade: GradeCategory;
  onSelectGrade: (grade: GradeCategory) => void;
}

export const GradeSelector: React.FC<GradeSelectorProps> = ({
  selectedGrade,
  onSelectGrade
}) => {
  const options: { id: GradeCategory; label: string; sub: string }[] = [
    { id: 'all', label: 'Барлық сыныптар', sub: '5–11 сынып' },
    { id: 'grade_5_6', label: '5–6 сыныптар', sub: 'LEGO Spike & Блоктар' },
    { id: 'grade_7_8', label: '7–8 сыныптар', sub: 'Arduino & Схемотехника' },
    { id: 'grade_9_11', label: '9–11 сыныптар', sub: 'Raspberry Pi & Python / ЖИ' }
  ];

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-900/90 border border-slate-800 rounded-xl">
        {options.map((opt) => {
          const isActive = selectedGrade === opt.id;
          return (
            <button
              key={opt.id}
              onClick={() => onSelectGrade(opt.id)}
              className={`flex-1 min-w-[140px] px-3.5 py-2 rounded-lg text-left transition-all ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <div className="text-xs font-semibold whitespace-nowrap">{opt.label}</div>
              <div
                className={`text-[11px] font-normal truncate ${
                  isActive ? 'text-indigo-200' : 'text-slate-500'
                }`}
              >
                {opt.sub}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
