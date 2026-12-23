import React, { useState, useMemo } from 'react';
import { ProjectWork, GradeCategory } from '../types';
import { Search, PlusCircle, Heart, Cpu, FileCode, Users, Layers, ExternalLink } from 'lucide-react';

interface ProjectsSectionProps {
  projects: ProjectWork[];
  selectedGrade: GradeCategory;
  onSelectProject: (project: ProjectWork) => void;
  onOpenSubmitModal: () => void;
  onToggleLike: (projectId: string) => void;
  likedProjectIds: string[];
}

export const ProjectsSection: React.FC<ProjectsSectionProps> = ({
  projects,
  selectedGrade,
  onSelectProject,
  onOpenSubmitModal,
  onToggleLike,
  likedProjectIds
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const categories = [
    { id: 'all', label: 'Барлық бағыттар' },
    { id: 'Автоматтандыру', label: 'Автоматтандыру' },
    { id: 'Мобильді роботтар', label: 'Мобильді роботтар' },
    { id: 'ЖИ және Көру', label: 'ЖИ және Көру' },
    { id: 'IoT және Экология', label: 'IoT және Экология' },
    { id: 'Жарыс роботтары', label: 'Жарыс роботтары' }
  ];

  const filteredProjects = useMemo(() => {
    return projects.filter((project) => {
      const matchesGrade =
        selectedGrade === 'all' || project.gradeCategory === selectedGrade;
      const matchesCategory =
        selectedCategory === 'all' || project.category === selectedCategory;
      const matchesSearch =
        project.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        project.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
        project.authorName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        project.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesGrade && matchesCategory && matchesSearch;
    });
  }, [projects, selectedGrade, selectedCategory, searchQuery]);

  return (
    <section className="py-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <div className="text-xs font-semibold text-indigo-400 uppercase tracking-wider mb-1">
            Оқушылардың ғылыми-тәжірибелік базасы
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Оқушылардың жобалық жұмыстары
          </h2>
          <p className="text-sm text-slate-400 mt-1 max-w-2xl">
            5–11 сынып оқушылары жасаған нақты инженерлік шешімдер: схемотехника, бөлшектер спецификациясы, бастапқы код және ғылыми нәтижелер.
          </p>
        </div>

        {/* Primary Action Button */}
        <div className="flex items-center gap-3">
          <button
            onClick={onOpenSubmitModal}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors whitespace-nowrap"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Өз жобаңды қосу</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="space-y-3 mb-8">
        <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
          {/* Category Filter Pills (Functional interactive buttons) */}
          <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0 scrollbar-none">
            {categories.map((cat) => {
              const isActive = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {/* Search box */}
          <div className="relative w-full sm:w-72 shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Жобаны немесе авторды іздеу..."
              className="w-full bg-slate-900 border border-slate-700/80 rounded-lg pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>
        </div>
      </div>

      {/* Projects Grid */}
      {filteredProjects.length === 0 ? (
        <div className="py-16 text-center border border-dashed border-slate-800 rounded-2xl bg-slate-900/40">
          <Cpu className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <p className="text-slate-300 font-medium text-sm">Таңдалған санат бойынша жоба табылмады</p>
          <p className="text-slate-500 text-xs mt-1">Жоба қосу батырмасын басып, алғашқы жобаны сіз енгізе аласыз!</p>
          <button
            onClick={onOpenSubmitModal}
            className="mt-4 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg transition-colors inline-flex items-center gap-1.5"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Жоба қосу</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map((project) => {
            const isLiked = likedProjectIds.includes(project.id);
            const totalLikes = project.likes;

            return (
              <div
                key={project.id}
                className="group flex flex-col justify-between bg-slate-900/90 border border-slate-800 rounded-xl p-5 hover:border-slate-700 transition-all duration-200"
              >
                <div>
                  {/* Top unboxed metadata */}
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-400 mb-2.5">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-indigo-400">{project.category}</span>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span className="text-slate-400">{project.platformName}</span>
                    </div>

                    {project.isUserSubmitted && (
                      <span className="text-[11px] text-emerald-400 font-medium">Жаңа</span>
                    )}
                  </div>

                  <h3 className="text-base font-bold text-white group-hover:text-indigo-300 transition-colors leading-snug mb-2">
                    {project.title}
                  </h3>

                  <p className="text-xs text-slate-400 line-clamp-3 leading-relaxed mb-4">
                    {project.summary}
                  </p>

                  {/* Author attribution with school */}
                  <div className="flex items-center gap-2 text-xs text-slate-300 bg-slate-950/60 border border-slate-800/80 rounded-lg p-2.5 mb-4">
                    <Users className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                    <div className="truncate">
                      <div className="font-semibold text-slate-200 truncate">{project.authorName}</div>
                      <div className="text-[11px] text-slate-400 truncate">{project.authorGrade}</div>
                    </div>
                  </div>

                  {/* Tags */}
                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {project.tags.slice(0, 3).map((tag, idx) => (
                      <span
                        key={idx}
                        className="text-[11px] text-slate-400 bg-slate-800/80 px-2 py-0.5 rounded"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  {/* Project Metrics & Actions */}
                  <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-3 text-xs text-slate-400 font-mono tabular-nums">
                      <div className="flex items-center gap-1">
                        <Layers className="w-3.5 h-3.5 text-slate-500" />
                        <span>{project.components.length} бөлшек</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <FileCode className="w-3.5 h-3.5 text-slate-500" />
                        <span>{project.codeLanguage.toUpperCase()}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onToggleLike(project.id)}
                        className={`flex items-center gap-1 px-2.5 py-1 text-xs rounded-lg border transition-colors ${
                          isLiked
                            ? 'bg-rose-950/50 border-rose-800/60 text-rose-300'
                            : 'bg-slate-800/60 border-slate-700/60 text-slate-400 hover:text-white'
                        }`}
                        title="Ұнату"
                      >
                        <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-rose-400 text-rose-400' : ''}`} />
                        <span className="font-mono tabular-nums">{totalLikes}</span>
                      </button>

                      <button
                        onClick={() => onSelectProject(project)}
                        className="flex items-center gap-1 px-3 py-1 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg transition-colors"
                      >
                        <span>Толық</span>
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
