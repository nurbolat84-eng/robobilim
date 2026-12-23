import React, { useState } from 'react';
import { Course, Lesson } from '../types';
import { X, BookOpen, CheckCircle, Clock, Copy, Check, Play, HelpCircle, ArrowLeft, ArrowRight, Sparkles } from 'lucide-react';

interface CourseDetailModalProps {
  course: Course;
  onClose: () => void;
  onCompleteLesson: (lessonId: string, courseId: string) => void;
  completedLessonIds: string[];
  onOpenSimulatorWithTopic?: (topic: string) => void;
}

export const CourseDetailModal: React.FC<CourseDetailModalProps> = ({
  course,
  onClose,
  onCompleteLesson,
  completedLessonIds,
  onOpenSimulatorWithTopic
}) => {
  // Collect all lessons flatly
  const allLessons = course.modules.flatMap((m) => m.lessons);
  const [currentLessonIndex, setCurrentLessonIndex] = useState(0);
  const activeLesson: Lesson = allLessons[currentLessonIndex] || allLessons[0];

  const [copiedCode, setCopiedCode] = useState(false);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState<Record<string, boolean>>({});

  const isCompleted = completedLessonIds.includes(activeLesson.id);

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleSelectOption = (questionId: string, optionIndex: number) => {
    if (quizSubmitted[questionId]) return;
    setSelectedAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));
  };

  const handleSubmitQuiz = (questionId: string) => {
    setQuizSubmitted((prev) => ({ ...prev, [questionId]: true }));
  };

  const handleMarkComplete = () => {
    onCompleteLesson(activeLesson.id, course.id);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 md:p-6 animate-fadeIn">
      <div className="bg-[#0f172a] border border-slate-700/80 rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Modal Top Bar */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/80">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span className="font-semibold text-indigo-400">{course.gradeLevel}</span>
              <span aria-hidden="true">·</span>
              <span>{course.platformName}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{currentLessonIndex + 1}/{allLessons.length} сабақ</span>
            </div>
            <h2 className="text-lg font-bold text-white truncate max-w-xl">
              {course.title}
            </h2>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body: Sidebar + Main Viewer */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
          {/* Sidebar / Lesson index */}
          <div className="w-full lg:w-72 bg-slate-950/70 border-b lg:border-b-0 lg:border-r border-slate-800 p-4 overflow-y-auto max-h-48 lg:max-h-none shrink-0">
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
              Оқу жоспары
            </div>

            <div className="space-y-4">
              {course.modules.map((mod, modIdx) => (
                <div key={mod.id}>
                  <div className="text-xs font-semibold text-slate-300 mb-2">
                    {mod.title}
                  </div>
                  <div className="space-y-1">
                    {mod.lessons.map((lesson) => {
                      const lessonGlobalIdx = allLessons.findIndex((l) => l.id === lesson.id);
                      const isCurrent = lessonGlobalIdx === currentLessonIndex;
                      const isDone = completedLessonIds.includes(lesson.id);

                      return (
                        <button
                          key={lesson.id}
                          onClick={() => {
                            setCurrentLessonIndex(lessonGlobalIdx);
                            setSelectedAnswers({});
                            setQuizSubmitted({});
                          }}
                          className={`w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center justify-between transition-colors ${
                            isCurrent
                              ? 'bg-indigo-600/30 border border-indigo-500/50 text-white font-medium'
                              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                          }`}
                        >
                          <span className="truncate pr-2">{lesson.title}</span>
                          {isDone ? (
                            <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          ) : (
                            <Clock className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Main Lesson Viewer */}
          <div className="flex-1 p-6 overflow-y-auto space-y-6">
            {/* Lesson Title & Progress header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
              <div>
                <span className="text-xs font-medium text-indigo-400">
                  Сабақ {currentLessonIndex + 1}
                </span>
                <h3 className="text-xl font-bold text-white mt-0.5">
                  {activeLesson.title}
                </h3>
                <div className="flex items-center gap-2 text-xs text-slate-400 mt-1">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Ұзақтығы: {activeLesson.durationMinutes} минут</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {onOpenSimulatorWithTopic && (
                  <button
                    onClick={() => {
                      onClose();
                      onOpenSimulatorWithTopic(activeLesson.title);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-cyan-300 bg-cyan-950/50 border border-cyan-800/60 hover:bg-cyan-900/60 rounded-lg transition-colors"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Зертханада сынау</span>
                  </button>
                )}

                <button
                  onClick={handleMarkComplete}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                    isCompleted
                      ? 'bg-emerald-950/60 border border-emerald-700/60 text-emerald-300'
                      : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                  }`}
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>{isCompleted ? 'Орындалды (+50 XP)' : 'Сабақты аяқтау'}</span>
                </button>
              </div>
            </div>

            {/* Theory Content */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-indigo-400" />
                <span>Теориялық нұсқаулық</span>
              </h4>
              <div className="text-sm text-slate-300 leading-relaxed bg-slate-900/60 border border-slate-800/80 rounded-xl p-4">
                {activeLesson.theory}
              </div>
            </div>

            {/* Hardware Guide if available */}
            {activeLesson.hardwareGuide && (
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>Қажетті құралдар және қосылу сұлбасы (Pinout)</span>
                </h4>
                <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-4 space-y-3">
                  <div>
                    <div className="text-xs text-slate-400 mb-1.5 font-semibold">Компоненттер:</div>
                    <div className="flex flex-wrap gap-2 text-xs text-slate-300">
                      {activeLesson.hardwareGuide.components.map((comp, idx) => (
                        <span key={idx} className="bg-slate-800/80 border border-slate-700/60 rounded px-2.5 py-1">
                          {comp}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs text-slate-400 mb-1.5 font-semibold">Пиндердің байланысу кестесі:</div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left text-slate-300">
                        <thead className="bg-slate-800/60 text-slate-400 uppercase text-[10px]">
                          <tr>
                            <th className="py-2 px-3">Бастапқы пин</th>
                            <th className="py-2 px-3">Қайда қосылады</th>
                            <th className="py-2 px-3">Мақсаты</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800">
                          {activeLesson.hardwareGuide.connections.map((conn, idx) => (
                            <tr key={idx} className="hover:bg-slate-800/30">
                              <td className="py-2 px-3 font-mono text-cyan-400">{conn.pinFrom}</td>
                              <td className="py-2 px-3 font-mono text-amber-300">{conn.pinTo}</td>
                              <td className="py-2 px-3 text-slate-400">{conn.description}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Sample Code if available */}
            {activeLesson.sampleCode && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                    <span className="font-mono text-cyan-400">{activeLesson.sampleCode.language.toUpperCase()}</span>
                    <span>Бағдарламалық коды</span>
                  </h4>
                  <button
                    onClick={() => handleCopyCode(activeLesson.sampleCode!.code)}
                    className="flex items-center gap-1 text-xs text-slate-400 hover:text-white bg-slate-800 px-2.5 py-1 rounded transition-colors"
                  >
                    {copiedCode ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Көшірілді</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Кодты көшіру</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-[#090d16]">
                  <pre className="p-4 text-xs font-mono text-slate-200 overflow-x-auto leading-relaxed">
                    <code>{activeLesson.sampleCode.code}</code>
                  </pre>
                </div>
                <p className="text-xs text-slate-400 italic">
                  💡 {activeLesson.sampleCode.explanation}
                </p>
              </div>
            )}

            {/* Knowledge Check Quiz */}
            {activeLesson.quiz && activeLesson.quiz.length > 0 && (
              <div className="space-y-4 pt-4 border-t border-slate-800">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-indigo-400" />
                  <span>Өз біліміңді тексер (Интерактивті тест)</span>
                </h4>

                {activeLesson.quiz.map((q) => {
                  const isAnswered = selectedAnswers[q.id] !== undefined;
                  const isSubmitted = quizSubmitted[q.id];
                  const userChoice = selectedAnswers[q.id];
                  const isCorrect = userChoice === q.correctIndex;

                  return (
                    <div
                      key={q.id}
                      className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 space-y-3"
                    >
                      <p className="text-sm font-semibold text-white">{q.question}</p>

                      <div className="space-y-2">
                        {q.options.map((opt, optIdx) => {
                          const isOptionSelected = userChoice === optIdx;
                          let btnStyle = 'bg-slate-800/60 border-slate-700/60 text-slate-300 hover:bg-slate-800';

                          if (isSubmitted) {
                            if (optIdx === q.correctIndex) {
                              btnStyle = 'bg-emerald-950/60 border-emerald-500 text-emerald-200 font-semibold';
                            } else if (isOptionSelected && !isCorrect) {
                              btnStyle = 'bg-rose-950/60 border-rose-500 text-rose-200';
                            } else {
                              btnStyle = 'opacity-50 bg-slate-900 border-slate-800 text-slate-500';
                            }
                          } else if (isOptionSelected) {
                            btnStyle = 'bg-indigo-600/30 border-indigo-500 text-white font-medium';
                          }

                          return (
                            <button
                              key={optIdx}
                              disabled={isSubmitted}
                              onClick={() => handleSelectOption(q.id, optIdx)}
                              className={`w-full text-left px-3 py-2 rounded-lg text-xs border transition-colors ${btnStyle}`}
                            >
                              <span className="font-mono mr-2">{String.fromCharCode(65 + optIdx)})</span>
                              {opt}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex items-center justify-between pt-2">
                        {!isSubmitted ? (
                          <button
                            disabled={!isAnswered}
                            onClick={() => handleSubmitQuiz(q.id)}
                            className="px-3.5 py-1.5 text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white rounded-lg transition-colors"
                          >
                            Жауапты тексеру
                          </button>
                        ) : (
                          <div className="text-xs">
                            {isCorrect ? (
                              <span className="text-emerald-400 font-semibold">✓ Дұрыс жауап! (+20 XP)</span>
                            ) : (
                              <span className="text-rose-400 font-semibold">✗ Қате, дұрыс жауабы белгіленді.</span>
                            )}
                          </div>
                        )}
                      </div>

                      {isSubmitted && (
                        <div className="text-xs text-slate-400 bg-slate-950/60 p-2.5 rounded border border-slate-800/80">
                          <span className="font-semibold text-slate-300">Түсіндірме:</span> {q.explanation}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Bottom Navigation between lessons */}
            <div className="pt-6 border-t border-slate-800 flex items-center justify-between">
              <button
                disabled={currentLessonIndex === 0}
                onClick={() => {
                  setCurrentLessonIndex((prev) => Math.max(0, prev - 1));
                  setSelectedAnswers({});
                  setQuizSubmitted({});
                }}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 disabled:opacity-40 rounded-lg transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Алдыңғы сабақ</span>
              </button>

              <button
                disabled={currentLessonIndex === allLessons.length - 1}
                onClick={() => {
                  setCurrentLessonIndex((prev) => Math.min(allLessons.length - 1, prev + 1));
                  setSelectedAnswers({});
                  setQuizSubmitted({});
                }}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 rounded-lg transition-colors"
              >
                <span>Келесі сабақ</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
