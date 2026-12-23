import React from 'react';

interface TechGraphicProps {
  type: 'lego' | 'arduino' | 'chip' | 'code' | 'robot';
  className?: string;
}

export const TechGraphic: React.FC<TechGraphicProps> = ({ type, className = 'w-full h-44' }) => {
  switch (type) {
    case 'lego':
      return (
        <div className={`relative overflow-hidden rounded-t-xl bg-gradient-to-br from-amber-950/40 via-slate-900 to-slate-950 border-b border-slate-800 flex items-center justify-center p-6 ${className}`}>
          <svg className="w-32 h-32 text-amber-500/90 drop-shadow-md" viewBox="0 0 120 120" fill="none">
            {/* Lego Brick body */}
            <rect x="20" y="35" width="80" height="60" rx="8" fill="#1e293b" stroke="#f59e0b" strokeWidth="2.5" />
            {/* Studs */}
            <rect x="30" y="24" width="16" height="12" rx="3" fill="#f59e0b" />
            <rect x="74" y="24" width="16" height="12" rx="3" fill="#f59e0b" />
            {/* 5x5 Hub LED Matrix */}
            <g fill="#fbbf24">
              <circle cx="45" cy="55" r="2.5" />
              <circle cx="55" cy="55" r="2.5" />
              <circle cx="65" cy="55" r="2.5" />
              <circle cx="75" cy="55" r="2.5" />
              
              <circle cx="45" cy="65" r="2.5" />
              <circle cx="55" cy="65" r="3.5" fill="#f59e0b" />
              <circle cx="65" cy="65" r="3.5" fill="#f59e0b" />
              <circle cx="75" cy="65" r="2.5" />

              <circle cx="45" cy="75" r="2.5" />
              <circle cx="55" cy="75" r="2.5" />
              <circle cx="65" cy="75" r="2.5" />
              <circle cx="75" cy="75" r="2.5" />
            </g>
            {/* Ports A-F */}
            <rect x="25" y="85" width="8" height="6" rx="1.5" fill="#38bdf8" />
            <rect x="37" y="85" width="8" height="6" rx="1.5" fill="#38bdf8" />
            <rect x="75" y="85" width="8" height="6" rx="1.5" fill="#38bdf8" />
            <rect x="87" y="85" width="8" height="6" rx="1.5" fill="#38bdf8" />
          </svg>
          <div className="absolute bottom-2.5 left-3 text-[11px] text-amber-400/90 font-mono">LEGO® Spike Hub</div>
        </div>
      );

    case 'arduino':
      return (
        <div className={`relative overflow-hidden rounded-t-xl bg-gradient-to-br from-cyan-950/40 via-slate-900 to-slate-950 border-b border-slate-800 flex items-center justify-center p-6 ${className}`}>
          <svg className="w-32 h-32 text-cyan-400 drop-shadow-md" viewBox="0 0 120 120" fill="none">
            {/* Arduino Board */}
            <path d="M15 25H95L105 35V95H15V25Z" fill="#0f2b38" stroke="#06b6d4" strokeWidth="2.5" />
            {/* MCU Chip ATmega328P */}
            <rect x="35" y="45" width="50" height="22" rx="3" fill="#1e293b" stroke="#67e8f9" strokeWidth="1.5" />
            {/* Pins on Chip */}
            <line x1="42" y1="41" x2="42" y2="45" stroke="#67e8f9" strokeWidth="1.5" />
            <line x1="50" y1="41" x2="50" y2="45" stroke="#67e8f9" strokeWidth="1.5" />
            <line x1="58" y1="41" x2="58" y2="45" stroke="#67e8f9" strokeWidth="1.5" />
            <line x1="66" y1="41" x2="66" y2="45" stroke="#67e8f9" strokeWidth="1.5" />
            <line x1="74" y1="41" x2="74" y2="45" stroke="#67e8f9" strokeWidth="1.5" />
            {/* USB connector */}
            <rect x="10" y="32" width="14" height="18" rx="2" fill="#94a3b8" />
            {/* Power jack */}
            <rect x="10" y="68" width="16" height="20" rx="3" fill="#334155" />
            {/* Digital Pin Headers */}
            <rect x="32" y="27" width="55" height="6" rx="1" fill="#0284c7" />
            {/* Analog Pin Headers */}
            <rect x="45" y="87" width="42" height="6" rx="1" fill="#0284c7" />
            {/* Reset button */}
            <circle cx="28" cy="85" r="4" fill="#ef4444" />
          </svg>
          <div className="absolute bottom-2.5 left-3 text-[11px] text-cyan-400 font-mono">Arduino Uno R3</div>
        </div>
      );

    case 'chip':
      return (
        <div className={`relative overflow-hidden rounded-t-xl bg-gradient-to-br from-rose-950/40 via-slate-900 to-slate-950 border-b border-slate-800 flex items-center justify-center p-6 ${className}`}>
          <svg className="w-32 h-32 text-rose-400 drop-shadow-md" viewBox="0 0 120 120" fill="none">
            {/* Board */}
            <rect x="15" y="20" width="90" height="80" rx="6" fill="#1f1524" stroke="#f43f5e" strokeWidth="2.5" />
            {/* Broadcom SoC */}
            <rect x="42" y="42" width="32" height="32" rx="3" fill="#0f172a" stroke="#fb7185" strokeWidth="1.5" />
            <text x="46" y="62" fill="#fb7185" fontSize="8" fontFamily="monospace" fontWeight="bold">ARM 64</text>
            {/* 40-Pin GPIO Header */}
            <rect x="22" y="25" width="76" height="7" rx="1" fill="#334155" />
            {/* Ethernet & Dual USB ports */}
            <rect x="88" y="40" width="20" height="18" rx="2" fill="#64748b" />
            <rect x="88" y="66" width="20" height="22" rx="2" fill="#3b82f6" />
            {/* HDMI Ports */}
            <rect x="22" y="93" width="12" height="8" rx="1" fill="#94a3b8" />
            <rect x="40" y="93" width="12" height="8" rx="1" fill="#94a3b8" />
          </svg>
          <div className="absolute bottom-2.5 left-3 text-[11px] text-rose-400 font-mono">Raspberry Pi 4B</div>
        </div>
      );

    case 'code':
      return (
        <div className={`relative overflow-hidden rounded-t-xl bg-gradient-to-br from-emerald-950/40 via-slate-900 to-slate-950 border-b border-slate-800 flex items-center justify-center p-6 ${className}`}>
          <svg className="w-32 h-32 text-emerald-400 drop-shadow-md" viewBox="0 0 120 120" fill="none">
            <rect x="15" y="25" width="90" height="70" rx="8" fill="#061c16" stroke="#10b981" strokeWidth="2.5" />
            {/* Camera Eye & Contour lines */}
            <circle cx="60" cy="55" r="18" stroke="#34d399" strokeWidth="2" strokeDasharray="3 3" />
            <circle cx="60" cy="55" r="10" fill="#059669" />
            <circle cx="57" cy="52" r="3" fill="#ffffff" />
            {/* Bounding box corners */}
            <path d="M40 38H35V43" stroke="#a7f3d0" strokeWidth="2" />
            <path d="M80 38H85V43" stroke="#a7f3d0" strokeWidth="2" />
            <path d="M40 72H35V67" stroke="#a7f3d0" strokeWidth="2" />
            <path d="M80 72H85V67" stroke="#a7f3d0" strokeWidth="2" />
            {/* Code tag */}
            <text x="35" y="87" fill="#6ee7b7" fontSize="8" fontFamily="monospace">cv2.findContours()</text>
          </svg>
          <div className="absolute bottom-2.5 left-3 text-[11px] text-emerald-400 font-mono">Computer Vision</div>
        </div>
      );

    case 'robot':
    default:
      return (
        <div className={`relative overflow-hidden rounded-t-xl bg-gradient-to-br from-indigo-950/40 via-slate-900 to-slate-950 border-b border-slate-800 flex items-center justify-center p-6 ${className}`}>
          <svg className="w-32 h-32 text-indigo-400 drop-shadow-md" viewBox="0 0 120 120" fill="none">
            {/* Robot Chassis */}
            <rect x="25" y="30" width="70" height="60" rx="10" fill="#131b38" stroke="#6366f1" strokeWidth="2.5" />
            {/* Wheels */}
            <rect x="12" y="40" width="11" height="40" rx="3" fill="#312e81" stroke="#818cf8" strokeWidth="1.5" />
            <rect x="97" y="40" width="11" height="40" rx="3" fill="#312e81" stroke="#818cf8" strokeWidth="1.5" />
            {/* Ultrasonic sensor eyes */}
            <circle cx="48" cy="45" r="8" fill="#1e1b4b" stroke="#818cf8" strokeWidth="2" />
            <circle cx="72" cy="45" r="8" fill="#1e1b4b" stroke="#818cf8" strokeWidth="2" />
            <circle cx="48" cy="45" r="4" fill="#a5b4fc" />
            <circle cx="72" cy="45" r="4" fill="#a5b4fc" />
            {/* IR Sensors at front */}
            <rect x="42" y="82" width="6" height="8" rx="1" fill="#ef4444" />
            <rect x="72" y="82" width="6" height="8" rx="1" fill="#ef4444" />
            {/* Track line underneath */}
            <path d="M60 85V105" stroke="#94a3b8" strokeWidth="3" strokeDasharray="2 2" />
          </svg>
          <div className="absolute bottom-2.5 left-3 text-[11px] text-indigo-400 font-mono">Mobile Rover</div>
        </div>
      );
  }
};
