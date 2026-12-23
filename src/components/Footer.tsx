import React from 'react';
import { Bot, ExternalLink } from 'lucide-react';

interface FooterProps {
  onSelectTab: (tab: 'courses' | 'projects' | 'simulator' | 'profile') => void;
}

export const Footer: React.FC<FooterProps> = ({ onSelectTab }) => {
  return (
    <footer className="w-full bg-[#0a0f1d] border-t border-slate-800/80 text-slate-400 text-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Col 1: Brand & Purpose */}
          <div className="md:col-span-1 space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                <Bot className="w-4 h-4" />
              </div>
              <span className="text-base font-bold text-white tracking-tight">RoboBilim</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Қазақстанның 5–11 сынып оқушыларына арналған робототехника, схемотехника және қолданбалы бағдарламалаудың бірыңғай оқу-жобалық платформасы.
            </p>
          </div>

          {/* Col 2: Бөлімдер */}
          <div>
            <div className="font-semibold text-slate-200 uppercase tracking-wider text-[11px] mb-3">
              Платформа бөлімдері
            </div>
            <ul className="space-y-2">
              <li>
                <button
                  onClick={() => onSelectTab('courses')}
                  className="hover:text-indigo-400 transition-colors"
                >
                  Онлайн курстар (5-11 сынып)
                </button>
              </li>
              <li>
                <button
                  onClick={() => onSelectTab('projects')}
                  className="hover:text-indigo-400 transition-colors"
                >
                  Оқушылардың жобалық жұмыстары
                </button>
              </li>
              <li>
                <button
                  onClick={() => onSelectTab('simulator')}
                  className="hover:text-indigo-400 transition-colors"
                >
                  Виртуалды робо-зертхана (Симулятор)
                </button>
              </li>
              <li>
                <button
                  onClick={() => onSelectTab('profile')}
                  className="hover:text-indigo-400 transition-colors"
                >
                  Оқушы жетістіктері және XP
                </button>
              </li>
            </ul>
          </div>

          {/* Col 3: Сатылар */}
          <div>
            <div className="font-semibold text-slate-200 uppercase tracking-wider text-[11px] mb-3">
              Оқу сатылары
            </div>
            <ul className="space-y-2">
              <li className="text-slate-400">
                <strong className="text-slate-300">5–6 сынып:</strong> LEGO Spike & Блоктық бағдарламалау
              </li>
              <li className="text-slate-400">
                <strong className="text-slate-300">7–8 сынып:</strong> Arduino Uno & Схемотехника, C++
              </li>
              <li className="text-slate-400">
                <strong className="text-slate-300">9–11 сынып:</strong> Raspberry Pi & Python, ЖИ, WRO
              </li>
            </ul>
          </div>

          {/* Col 4: Республикалық жарыстар */}
          <div>
            <div className="font-semibold text-slate-200 uppercase tracking-wider text-[11px] mb-3">
              Жарыстар мен олимпиадалар
            </div>
            <ul className="space-y-2">
              <li className="flex items-center gap-1.5 hover:text-indigo-400 cursor-pointer">
                <span>World Robot Olympiad (WRO Qazaqstan)</span>
                <ExternalLink className="w-3 h-3 text-slate-600" />
              </li>
              <li className="flex items-center gap-1.5 hover:text-indigo-400 cursor-pointer">
                <span>KazRoboSport Республикалық Чемпионаты</span>
                <ExternalLink className="w-3 h-3 text-slate-600" />
              </li>
              <li className="flex items-center gap-1.5 hover:text-indigo-400 cursor-pointer">
                <span>FIRST LEGO League & FIRST Tech Challenge</span>
                <ExternalLink className="w-3 h-3 text-slate-600" />
              </li>
              <li className="flex items-center gap-1.5 hover:text-indigo-400 cursor-pointer">
                <span>«Дарын» ғылыми-зерттеу жобалар сайысы</span>
                <ExternalLink className="w-3 h-3 text-slate-600" />
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-slate-500">
          <div>
            © {new Date().getFullYear()} RoboBilim. Барлық құқықтар қорғалған. Қазақстан мектептеріне арналған робототехника ортасы.
          </div>
          <div className="flex items-center gap-4">
            <span>5–11 сыныптар</span>
            <span aria-hidden="true">·</span>
            <span>STEM Білім беру</span>
            <span aria-hidden="true">·</span>
            <span>Қазақ тілінде</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
