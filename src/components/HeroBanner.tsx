import React from 'react';
import { ArrowRight, BookOpen, Cpu, Sparkles } from 'lucide-react';
import { GradeCategory } from '../types';
import { GradeSelector } from './GradeSelector';

interface HeroBannerProps {
  selectedGrade: GradeCategory;
  onSelectGrade: (grade: GradeCategory) => void;
  onExploreCourses: () => void;
  onExploreProjects: () => void;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({
  selectedGrade,
  onSelectGrade,
  onExploreCourses,
  onExploreProjects
}) => {
  return (
    <section className="relative overflow-hidden pt-8 pb-10 border-b border-slate-800 bg-gradient-to-b from-[#0f172a] via-[#0b1120] to-[#0b1120]">
      {/* Subtle circuit grid background */}
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:24px_24px]" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <div className="max-w-3xl">
          {/* Natural human editorial kicker */}
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-400 mb-3 uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Қазақстан мектептеріне арналған STEM & Робототехника порталы</span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight text-balance leading-tight mb-4">
            Робототехника және инженерлік шығармашылық платформасы
          </h1>

          <p className="text-base sm:text-lg text-slate-300 leading-relaxed mb-6 text-balance">
            5–11 сынып оқушыларына арналған интерактивті онлайн курстар, дайын электрлік сұлбалар, C++/Python кодтары және республикалық жарыстарға арналған жобалық зертхана.
          </p>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-3 mb-8">
            <button
              onClick={onExploreCourses}
              className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-lg shadow-sm transition-colors whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4" />
              <span>Курстарды оқу</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={onExploreProjects}
              className="flex items-center gap-2 px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
            >
              <Cpu className="w-4 h-4" />
              <span>Жобалық жұмыстар</span>
            </button>
          </div>
        </div>

        {/* Grade Level Selector */}
        <div className="mt-2 pt-6 border-t border-slate-800/80">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Оқу сатысын таңдаңыз (сыныптар бойынша бейімделген):
            </span>
          </div>
          <GradeSelector selectedGrade={selectedGrade} onSelectGrade={onSelectGrade} />
        </div>
      </div>
    </section>
  );
};
