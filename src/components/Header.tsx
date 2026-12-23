import React from 'react';
import { Bot, BookOpen, Cpu, Award, PlusCircle, UserCheck } from 'lucide-react';
import { UserProgress } from '../types';

interface HeaderProps {
  activeTab: 'courses' | 'projects' | 'simulator' | 'profile';
  setActiveTab: (tab: 'courses' | 'projects' | 'simulator' | 'profile') => void;
  onOpenSubmitModal: () => void;
  progress: UserProgress;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  onOpenSubmitModal,
  progress
}) => {
  return (
    <header className="sticky top-0 z-40 w-full bg-[#0f172a]/95 backdrop-blur border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Zone 1: Single text element wordmark */}
        <button
          onClick={() => setActiveTab('courses')}
          className="flex items-center gap-2.5 text-left group"
        >
          <div className="w-9 h-9 rounded-lg bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 group-hover:border-indigo-400 transition-colors">
            <Bot className="w-5 h-5" />
          </div>
          <span className="text-lg font-bold tracking-tight text-white group-hover:text-indigo-300 transition-colors">
            RoboBilim
          </span>
        </button>

        {/* Zone 2: 4-6 clean text navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
          <button
            onClick={() => setActiveTab('courses')}
            className={`flex items-center gap-1.5 transition-colors ${
              activeTab === 'courses'
                ? 'text-indigo-400 border-b-2 border-indigo-400 pb-0.5'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Онлайн курстар</span>
          </button>

          <button
            onClick={() => setActiveTab('projects')}
            className={`flex items-center gap-1.5 transition-colors ${
              activeTab === 'projects'
                ? 'text-indigo-400 border-b-2 border-indigo-400 pb-0.5'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Cpu className="w-4 h-4" />
            <span>Жобалық жұмыстар</span>
          </button>

          <button
            onClick={() => setActiveTab('simulator')}
            className={`flex items-center gap-1.5 transition-colors ${
              activeTab === 'simulator'
                ? 'text-indigo-400 border-b-2 border-indigo-400 pb-0.5'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Bot className="w-4 h-4" />
            <span>Виртуалды зертхана</span>
          </button>

          <button
            onClick={() => setActiveTab('profile')}
            className={`flex items-center gap-1.5 transition-colors ${
              activeTab === 'profile'
                ? 'text-indigo-400 border-b-2 border-indigo-400 pb-0.5'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Award className="w-4 h-4" />
            <span>Жетістіктер ({progress.xp} XP)</span>
          </button>
        </nav>

        {/* Zone 3: 1-2 primary actions */}
        <div className="flex items-center gap-3">
          <button
            onClick={onOpenSubmitModal}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-500 transition-colors shadow-sm whitespace-nowrap"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Жоба ұсыну</span>
          </button>

          <button
            onClick={() => setActiveTab('profile')}
            className="hidden sm:flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-slate-300 bg-slate-800/80 hover:bg-slate-800 border border-slate-700 rounded-lg transition-colors"
          >
            <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span className="font-mono tabular-nums">{progress.completedLessons.length} сабақ</span>
          </button>
        </div>
      </div>

      {/* Mobile nav row */}
      <div className="md:hidden flex items-center justify-around border-t border-slate-800/70 bg-[#0f172a] px-2 py-2 text-xs">
        <button
          onClick={() => setActiveTab('courses')}
          className={`px-2.5 py-1 rounded ${activeTab === 'courses' ? 'text-indigo-400 font-semibold' : 'text-slate-400'}`}
        >
          Курстар
        </button>
        <button
          onClick={() => setActiveTab('projects')}
          className={`px-2.5 py-1 rounded ${activeTab === 'projects' ? 'text-indigo-400 font-semibold' : 'text-slate-400'}`}
        >
          Жобалар
        </button>
        <button
          onClick={() => setActiveTab('simulator')}
          className={`px-2.5 py-1 rounded ${activeTab === 'simulator' ? 'text-indigo-400 font-semibold' : 'text-slate-400'}`}
        >
          Зертхана
        </button>
        <button
          onClick={() => setActiveTab('profile')}
          className={`px-2.5 py-1 rounded ${activeTab === 'profile' ? 'text-indigo-400 font-semibold' : 'text-slate-400'}`}
        >
          Профиль
        </button>
      </div>
    </header>
  );
};
