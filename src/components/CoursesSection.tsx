import React, { useState, useMemo } from 'react';
import { Course, GradeCategory } from '../types';
import { TechGraphic } from './TechGraphic';
import { Search, Clock, BookOpen, CheckCircle2, ChevronRight, Layers } from 'lucide-react';

interface CoursesSectionProps {
  courses: Course[];
  selectedGrade: GradeCategory;
  onSelectCourse: (course: Course) => void;
  completedLessonIds: string[];
}

export const CoursesSection: React.FC<CoursesSectionProps> = ({
  courses,
  selectedGrade,
  onSelectCourse,
  completedLessonIds
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredCourses = useMemo(() => {
    return courses.filter((course) => {
      const matchesGrade =
        selectedGrade === 'all' || course.gradeCategory === selectedGrade;
      const matchesSearch =
        course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        course.platformName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        course.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesGrade && matchesSearch;
    });
  }, [courses, selectedGrade, searchQuery]);

  return (
    <section className="py-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <div className="text-xs font-semibold text-indigo-400 uppercase tracking-wider mb-1">
            Білім беру бағдарламалары
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Робототехника онлайн курстары
          </h2>
          <p className="text-sm text-slate-400 mt-1 max-w-2xl">
            Әрбір курс мемлекеттік білім стандарты мен халықаралық робототехника жарыстарының талаптарына сай жасалған.
          </p>
        </div>

        {/* Search input */}
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Курсты іздеу (LEGO, Arduino, Python)..."
            className="w-full bg-slate-900 border border-slate-700/80 rounded-lg pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
          />
        </div>
      </div>

      {/* Courses Grid */}
      {filteredCourses.length === 0 ? (
        <div className="py-16 text-center border border-dashed border-slate-800 rounded-2xl bg-slate-900/40">
          <BookOpen className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <p className="text-slate-300 font-medium text-sm">Бұл сүзгі бойынша курстар табылмады</p>
          <p className="text-slate-500 text-xs mt-1">Іздеу сөзін өзгертіп көріңіз немесе басқа сыныпты таңдаңыз.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCourses.map((course) => {
            // Count total completed lessons for this course
            const courseLessonIds = course.modules.flatMap((m) => m.lessons.map((l) => l.id));
            const completedCount = courseLessonIds.filter((id) => completedLessonIds.includes(id)).length;
            const progressPercent = courseLessonIds.length > 0
              ? Math.round((completedCount / courseLessonIds.length) * 100)
              : 0;

            return (
              <div
                key={course.id}
                className="group flex flex-col bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden hover:border-slate-700 transition-all duration-200"
              >
                {/* Tech graphic */}
                <TechGraphic type={course.iconType} />

                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    {/* Unboxed metadata with typographic separators */}
                    <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
                      <span className="font-semibold text-indigo-400">{course.gradeLevel}</span>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span className="text-slate-300">{course.platformName}</span>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span className="text-slate-400">{course.difficulty}</span>
                    </div>

                    <h3 className="text-base font-bold text-white group-hover:text-indigo-300 transition-colors leading-snug mb-2">
                      {course.title}
                    </h3>

                    <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed mb-4">
                      {course.description}
                    </p>

                    {/* Quick outcomes check */}
                    <div className="space-y-1.5 pt-2 border-t border-slate-800/80 mb-4">
                      {course.learningOutcomes.slice(0, 2).map((outcome, idx) => (
                        <div key={idx} className="flex items-start gap-2 text-xs text-slate-300">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                          <span className="line-clamp-1">{outcome}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    {/* Progress bar if student has completed lessons */}
                    {completedCount > 0 && (
                      <div className="mb-3">
                        <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                          <span>Прогресс</span>
                          <span className="font-mono">{progressPercent}% ({completedCount}/{courseLessonIds.length})</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                            style={{ width: `${progressPercent}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Metrics and action */}
                    <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                      <div className="flex items-center gap-3 text-xs text-slate-400 font-mono tabular-nums">
                        <div className="flex items-center gap-1">
                          <Layers className="w-3.5 h-3.5 text-slate-500" />
                          <span>{course.modules.length} модуль</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-500" />
                          <span>{course.durationHours} сағат</span>
                        </div>
                      </div>

                      <button
                        onClick={() => onSelectCourse(course)}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-300 bg-indigo-950/60 border border-indigo-800/60 hover:bg-indigo-900/80 hover:text-white rounded-lg transition-colors"
                      >
                        <span>Оқу</span>
                        <ChevronRight className="w-3.5 h-3.5" />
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
