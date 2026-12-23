import React from 'react';
import { UserProgress, Course } from '../types';
import { X, Award, CheckCircle2, Trophy, BookOpen, Star, Flame } from 'lucide-react';

interface StudentProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  progress: UserProgress;
  courses: Course[];
}

export const StudentProfileModal: React.FC<StudentProfileModalProps> = ({
  isOpen,
  onClose,
  progress,
  courses
}) => {
  if (!isOpen) return null;

  // Level calculation
  const level = Math.floor(progress.xp / 100) + 1;
  const currentLevelXp = progress.xp % 100;

  // Achievement badges
  const badges = [
    {
      id: 'first-step',
      name: 'Алғашқы қадам',
      desc: 'Алғашқы робототехника сабағын сәтті аяқтадыңыз',
      icon: '🌱',
      isUnlocked: progress.completedLessons.length >= 1
    },
    {
      id: 'schematic-pro',
      name: 'Схемотехник',
      desc: 'Сұлба және пиндер бойынша 3 сабақты меңгердіңіз',
      icon: '⚡',
      isUnlocked: progress.completedLessons.length >= 3
    },
    {
      id: 'project-creator',
      name: 'Жас өнертапқыш',
      desc: 'Платформаға өз робот жобаңызды жүктедіңіз',
      icon: '🚀',
      isUnlocked: progress.submittedProjects.length >= 1
    },
    {
      id: 'master-builder',
      name: 'Робо-шебер',
      desc: '300-ден астам тәжірибелік XP ұпайын жинадыңыз',
      icon: '🏆',
      isUnlocked: progress.xp >= 300
    }
  ];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 md:p-6 animate-fadeIn">
      <div className="bg-[#0f172a] border border-slate-700/80 rounded-2xl w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/90">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            <h2 className="text-lg font-bold text-white">Оқушының жетістіктері мен бейіні</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 p-6 overflow-y-auto space-y-6">
          {/* Level card */}
          <div className="bg-gradient-to-r from-indigo-950/80 via-slate-900 to-slate-900 border border-indigo-900/50 rounded-xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-indigo-600/30 border border-indigo-500/60 flex flex-col items-center justify-center text-indigo-300">
                <span className="text-xs uppercase font-bold text-indigo-400">Деңгей</span>
                <span className="text-2xl font-black text-white font-mono">{level}</span>
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold text-white">Жас инженер</h3>
                  <span className="flex items-center gap-1 text-xs text-amber-400 font-semibold">
                    <Flame className="w-3.5 h-3.5 fill-amber-400" />
                    Белсенді оқушы
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  5–11 сыныптар арасындағы робототехника курстарының қатысушысы
                </p>
              </div>
            </div>

            <div className="w-full sm:w-48 text-right">
              <div className="text-xs font-semibold text-slate-300 font-mono tabular-nums mb-1">
                {progress.xp} жалпы XP
              </div>
              <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-indigo-500 rounded-full transition-all"
                  style={{ width: `${currentLevelXp}%` }}
                />
              </div>
              <div className="text-[10px] text-slate-500 mt-1">
                Келесі деңгейге дейін: {100 - currentLevelXp} XP
              </div>
            </div>
          </div>

          {/* Stats Bar */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3 text-center">
              <div className="text-lg font-bold text-indigo-400 font-mono tabular-nums">
                {progress.completedLessons.length}
              </div>
              <div className="text-xs text-slate-400 mt-0.5">Аяқталған сабақ</div>
            </div>

            <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3 text-center">
              <div className="text-lg font-bold text-emerald-400 font-mono tabular-nums">
                {progress.submittedProjects.length}
              </div>
              <div className="text-xs text-slate-400 mt-0.5">Жүктелген жоба</div>
            </div>

            <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3 text-center">
              <div className="text-lg font-bold text-amber-400 font-mono tabular-nums">
                {progress.likedProjects.length}
              </div>
              <div className="text-xs text-slate-400 mt-0.5">Ұнатылған жоба</div>
            </div>
          </div>

          {/* Badges Gallery */}
          <div>
            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <Award className="w-4 h-4 text-indigo-400" />
              <span>Қол жеткізілген медальдар мен марапаттар</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {badges.map((b) => (
                <div
                  key={b.id}
                  className={`p-3.5 rounded-xl border flex items-start gap-3 transition-colors ${
                    b.isUnlocked
                      ? 'bg-slate-900/90 border-indigo-900/60'
                      : 'bg-slate-950/40 border-slate-800/60 opacity-50'
                  }`}
                >
                  <div className="text-2xl">{b.icon}</div>
                  <div>
                    <div className="text-xs font-bold text-white flex items-center gap-2">
                      <span>{b.name}</span>
                      {b.isUnlocked && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      )}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                      {b.desc}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Course enrollment status */}
          <div>
            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-cyan-400" />
              <span>Оқылу үстіндегі курстар</span>
            </h4>

            <div className="space-y-2">
              {courses.slice(0, 3).map((c) => {
                const courseLessonIds = c.modules.flatMap((m) => m.lessons.map((l) => l.id));
                const completedInCourse = courseLessonIds.filter((id) =>
                  progress.completedLessons.includes(id)
                ).length;
                const percent = Math.round((completedInCourse / courseLessonIds.length) * 100);

                return (
                  <div
                    key={c.id}
                    className="p-3 bg-slate-900/60 border border-slate-800 rounded-lg flex items-center justify-between"
                  >
                    <div>
                      <div className="text-xs font-semibold text-white">{c.title}</div>
                      <div className="text-[11px] text-slate-400">
                        {c.gradeLevel} · {c.platformName}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-mono text-indigo-400">{percent}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-800 bg-slate-900/80 flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 rounded-lg transition-colors"
          >
            Жабу
          </button>
        </div>
      </div>
    </div>
  );
};
