import React, { useState } from 'react';
import { ProjectWork, GradeCategory, PlatformType } from '../types';
import { X, Plus, Trash2, CheckCircle2, Sparkles } from 'lucide-react';

interface SubmitProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (project: ProjectWork) => void;
}

export const SubmitProjectModal: React.FC<SubmitProjectModalProps> = ({
  isOpen,
  onClose,
  onSubmit
}) => {
  const [title, setTitle] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [authorGrade, setAuthorGrade] = useState('');
  const [gradeCategory, setGradeCategory] = useState<GradeCategory>('grade_7_8');
  const [platform, setPlatform] = useState<PlatformType>('arduino');
  const [category, setCategory] = useState<ProjectWork['category']>('Автоматтандыру');
  const [summary, setSummary] = useState('');
  const [problemStatement, setProblemStatement] = useState('');
  const [hypothesis, setHypothesis] = useState('');
  const [circuitDescription, setCircuitDescription] = useState('');
  const [codeLanguage, setCodeLanguage] = useState<'cpp' | 'python' | 'blockly'>('cpp');
  const [codeSnippet, setCodeSnippet] = useState('');
  const [resultsSummary, setResultsSummary] = useState('');
  const [tagInput, setTagInput] = useState('Arduino, Робототехника');

  // Dynamic components
  const [components, setComponents] = useState<{ name: string; quantity: string; purpose: string }[]>([
    { name: 'Arduino Uno R3', quantity: '1 дана', purpose: 'Басқарушы тақта' },
    { name: 'HC-SR04 датчигі', quantity: '1 дана', purpose: 'Қашықтықты өлшеу' }
  ]);

  if (!isOpen) return null;

  const handleAddComponent = () => {
    setComponents((prev) => [...prev, { name: '', quantity: '1 дана', purpose: '' }]);
  };

  const handleRemoveComponent = (idx: number) => {
    setComponents((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleComponentChange = (idx: number, field: 'name' | 'quantity' | 'purpose', val: string) => {
    setComponents((prev) => {
      const copy = [...prev];
      copy[idx][field] = val;
      return copy;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !authorName.trim() || !summary.trim()) {
      return;
    }

    const platformNames: Record<PlatformType, string> = {
      lego: 'LEGO Spike Prime',
      arduino: 'Arduino Uno / C++',
      raspberry: 'Raspberry Pi / Linux',
      python: 'Python 3',
      cpp: 'C++ / AVR',
      iot: 'ESP32 / IoT'
    };

    const newProject: ProjectWork = {
      id: `proj-user-${Date.now()}`,
      title,
      authorName,
      authorGrade: authorGrade || '8-сынып оқушысы',
      gradeCategory,
      platform,
      platformName: platformNames[platform] || 'Arduino',
      category,
      summary,
      problemStatement: problemStatement || 'Мектеп және тұрмыстық қажеттіліктерді автоматтандыру.',
      hypothesis: hypothesis || 'Автономды датчиктерді қолдану жұмыс тиімділігін арттырады.',
      objectives: [
        'Сұлбаны құрастыру және компоненттерді тестілеу',
        'Бағдарламалық кодты оңтайландыру',
        'Тәжірибелік прототип жасау'
      ],
      components: components.filter((c) => c.name.trim().length > 0),
      circuitDescription: circuitDescription || 'Бақылаушы пиндер микроконтроллерге сәйкес жалғанған.',
      codeSnippet: codeSnippet || '// Негізгі бағдарлама коды\nvoid setup() {\n  // Баптаулар\n}\nvoid loop() {\n  // Негізгі цикл\n}',
      codeLanguage,
      resultsSummary: resultsSummary || 'Жоба мектеп шеңберінде сынақтан сәтті өтті.',
      tags: tagInput.split(',').map((t) => t.trim()).filter(Boolean),
      likes: 1,
      isUserSubmitted: true
    };

    onSubmit(newProject);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 md:p-6 animate-fadeIn">
      <div className="bg-[#0f172a] border border-slate-700/80 rounded-2xl w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/90">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-400" />
            <div>
              <h2 className="text-lg font-bold text-white">Жаңа робототехника жобасын қосу</h2>
              <p className="text-xs text-slate-400">Өз мектебіңіз бен зерттеуіңізді республикалық платформаға жариялаңыз (+100 XP)</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form */}
        <form onSubmit={handleSubmit} className="flex-1 p-6 overflow-y-auto space-y-5">
          {/* Title */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
              Жоба атауы *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Мысалы: Автоматтандырылған күн панелінің бұрылу жүйесі"
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Author info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                Автор(лар) аты-жөні *
              </label>
              <input
                type="text"
                required
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="Мысалы: Арман Серікұлы"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                Сыныбы және мектебі
              </label>
              <input
                type="text"
                value={authorGrade}
                onChange={(e) => setAuthorGrade(e.target.value)}
                placeholder="Мысалы: 9 'А' сынып, №24 мектеп-лицей"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Grade, Platform, Category */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                Сынып сатысы
              </label>
              <select
                value={gradeCategory}
                onChange={(e) => setGradeCategory(e.target.value as GradeCategory)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="grade_5_6">5–6 сыныптар</option>
                <option value="grade_7_8">7–8 сыныптар</option>
                <option value="grade_9_11">9–11 сыныптар</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                Платформа / Құрал
              </label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value as PlatformType)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="arduino">Arduino Uno / C++</option>
                <option value="lego">LEGO Spike / Mindstorms</option>
                <option value="raspberry">Raspberry Pi / Linux</option>
                <option value="python">Python / OpenCV</option>
                <option value="iot">ESP32 / IoT</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                Бағыты
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProjectWork['category'])}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="Автоматтандыру">Автоматтандыру</option>
                <option value="Мобильді роботтар">Мобильді роботтар</option>
                <option value="ЖИ және Көру">ЖИ және Көру</option>
                <option value="IoT және Экология">IoT және Экология</option>
                <option value="Жарыс роботтары">Жарыс роботтары</option>
              </select>
            </div>
          </div>

          {/* Summary */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
              Қысқаша аңдатпа (сипаттама) *
            </label>
            <textarea
              required
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Жобаңыздың негізгі идеясы мен жұмыс істеу мақсатын сипаттаңыз..."
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Problem & Hypothesis */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                Мәселе (Problem)
              </label>
              <textarea
                rows={2}
                value={problemStatement}
                onChange={(e) => setProblemStatement(e.target.value)}
                placeholder="Қандай мәселені шешеді?"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                Гипотеза (Hypothesis)
              </label>
              <textarea
                rows={2}
                value={hypothesis}
                onChange={(e) => setHypothesis(e.target.value)}
                placeholder="Ғылыми болжамыңыз қандай?"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Dynamic Components List */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                Құрамдас бөлшектер (BOM)
              </label>
              <button
                type="button"
                onClick={handleAddComponent}
                className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 font-medium"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Бөлшек қосу</span>
              </button>
            </div>

            <div className="space-y-2">
              {components.map((comp, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Атауы (мысалы: Сервомотор SG90)"
                    value={comp.name}
                    onChange={(e) => handleComponentChange(idx, 'name', e.target.value)}
                    className="flex-1 bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-white"
                  />
                  <input
                    type="text"
                    placeholder="Саны"
                    value={comp.quantity}
                    onChange={(e) => handleComponentChange(idx, 'quantity', e.target.value)}
                    className="w-24 bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-white"
                  />
                  <input
                    type="text"
                    placeholder="Қызметі"
                    value={comp.purpose}
                    onChange={(e) => handleComponentChange(idx, 'purpose', e.target.value)}
                    className="flex-1 bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-white"
                  />
                  {components.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveComponent(idx)}
                      className="p-1.5 text-slate-500 hover:text-rose-400 rounded"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Circuit description */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
              Электрлік қосылу сұлбасы
            </label>
            <textarea
              rows={2}
              value={circuitDescription}
              onChange={(e) => setCircuitDescription(e.target.value)}
              placeholder="Мысалы: D2 - Сенсор Trig, D3 - Echo, D9 - Серво PWM..."
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Source Code */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                Бағдарлама коды
              </label>
              <select
                value={codeLanguage}
                onChange={(e) => setCodeLanguage(e.target.value as 'cpp' | 'python' | 'blockly')}
                className="bg-slate-900 border border-slate-700 rounded px-2 py-0.5 text-xs text-slate-300"
              >
                <option value="cpp">C++ (Arduino IDE)</option>
                <option value="python">Python 3</option>
                <option value="blockly">Блоктық / Scratch</option>
              </select>
            </div>
            <textarea
              rows={4}
              value={codeSnippet}
              onChange={(e) => setCodeSnippet(e.target.value)}
              placeholder="// Бағдарламалық кодты осында енгізіңіз..."
              className="w-full bg-[#090d16] border border-slate-700 font-mono rounded-lg p-3 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Results & Tags */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                Сынақ нәтижелері
              </label>
              <input
                type="text"
                value={resultsSummary}
                onChange={(e) => setResultsSummary(e.target.value)}
                placeholder="Мысалы: Олимпиадада 1-орын алды"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                Тегтер (үтірмен бөліңіз)
              </label>
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                placeholder="Arduino, Мотор, Сенсор"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Form Actions */}
          <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
            >
              Болдырмау
            </button>
            <button
              type="submit"
              className="flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg shadow-sm transition-colors"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Жобаны жариялау (+100 XP)</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
