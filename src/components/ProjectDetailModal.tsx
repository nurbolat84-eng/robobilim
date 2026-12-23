import React, { useState } from 'react';
import { ProjectWork } from '../types';
import { X, Check, Copy, Heart, Layers, Cpu, Award, FileCode, CheckCircle2 } from 'lucide-react';

interface ProjectDetailModalProps {
  project: ProjectWork;
  onClose: () => void;
  onToggleLike: (projectId: string) => void;
  isLiked: boolean;
}

export const ProjectDetailModal: React.FC<ProjectDetailModalProps> = ({
  project,
  onClose,
  onToggleLike,
  isLiked
}) => {
  const [copiedCode, setCopiedCode] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(project.codeSnippet);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const totalLikes = project.likes;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 md:p-6 animate-fadeIn">
      <div className="bg-[#0f172a] border border-slate-700/80 rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Top Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-start justify-between bg-slate-900/90 gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
              <span className="font-semibold text-indigo-400">{project.category}</span>
              <span aria-hidden="true">·</span>
              <span>{project.platformName}</span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-400">{project.authorGrade}</span>
            </div>
            <h2 className="text-xl font-bold text-white leading-snug">
              {project.title}
            </h2>
            <div className="text-xs text-slate-300 mt-1">
              Автор(лар): <span className="font-semibold text-indigo-300">{project.authorName}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => onToggleLike(project.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border transition-colors ${
                isLiked
                  ? 'bg-rose-950/60 border-rose-800 text-rose-300'
                  : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-rose-400 text-rose-400' : ''}`} />
              <span className="font-mono tabular-nums">{totalLikes}</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 p-6 overflow-y-auto space-y-6">
          {/* Section 1: Overview & Problem */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
              <div className="text-xs font-semibold text-indigo-400 uppercase tracking-wider mb-1.5">
                01. Мәселенің өзектілігі
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {project.problemStatement}
              </p>
            </div>

            <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
              <div className="text-xs font-semibold text-indigo-400 uppercase tracking-wider mb-1.5">
                02. Ғылыми гипотеза
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {project.hypothesis}
              </p>
            </div>
          </div>

          {/* Section 2: Objectives */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
            <div className="text-xs font-semibold text-indigo-400 uppercase tracking-wider mb-2">
              03. Жобаның негізгі міндеттері
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {project.objectives.map((obj, idx) => (
                <div key={idx} className="flex items-start gap-2 text-xs text-slate-300">
                  <CheckCircle2 className="w-3.5 h-3.5 text-indigo-400 shrink-0 mt-0.5" />
                  <span>{obj}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Section 3: Bill of Materials (BOM) */}
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
              <Layers className="w-4 h-4 text-amber-400" />
              <span>04. Құрамдас бөлшектер спецификациясы (BOM)</span>
            </div>
            <div className="overflow-x-auto border border-slate-800 rounded-xl">
              <table className="w-full text-xs text-left text-slate-300">
                <thead className="bg-slate-900 text-slate-400 uppercase text-[10px]">
                  <tr>
                    <th className="py-2.5 px-3">№</th>
                    <th className="py-2.5 px-3">Бөлшек атауы</th>
                    <th className="py-2.5 px-3">Саны</th>
                    <th className="py-2.5 px-3">Жүйедегі қызметі</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 bg-slate-950/40">
                  {project.components.map((comp, idx) => (
                    <tr key={idx} className="hover:bg-slate-900/40">
                      <td className="py-2 px-3 font-mono text-slate-500">{idx + 1}</td>
                      <td className="py-2 px-3 font-semibold text-slate-200">{comp.name}</td>
                      <td className="py-2 px-3 font-mono text-cyan-400">{comp.quantity}</td>
                      <td className="py-2 px-3 text-slate-400">{comp.purpose}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Section 4: Circuit Description */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
              <Cpu className="w-4 h-4 text-cyan-400" />
              <span>05. Электрлік қосылу сұлбасы және пиндер сипаттамасы</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed font-mono bg-[#090d16] p-3 rounded border border-slate-800">
              {project.circuitDescription}
            </p>
          </div>

          {/* Section 5: Source Code */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-300 uppercase tracking-wider">
                <FileCode className="w-4 h-4 text-emerald-400" />
                <span>06. Бастапқы бағдарламалық коды ({project.codeLanguage.toUpperCase()})</span>
              </div>

              <button
                onClick={handleCopy}
                className="flex items-center gap-1.5 px-2.5 py-1 text-xs text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded transition-colors"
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

            <div className="rounded-xl overflow-hidden border border-slate-800 bg-[#090d16]">
              <pre className="p-4 text-xs font-mono text-slate-200 overflow-x-auto leading-relaxed max-h-80">
                <code>{project.codeSnippet}</code>
              </pre>
            </div>
          </div>

          {/* Section 6: Results & Summary */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
              <Award className="w-4 h-4 text-amber-400" />
              <span>07. Тәжірибелік сынақ нәтижелері мен жетістіктері</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {project.resultsSummary}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-800 bg-slate-900/80 flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors"
          >
            Жабу
          </button>
        </div>
      </div>
    </div>
  );
};
