import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Sliders, Terminal, ShieldAlert, Cpu, Sparkles, Navigation } from 'lucide-react';

export const VirtualRoboLab: React.FC = () => {
  const [activeSimulationMode, setActiveSimulationMode] = useState<'obstacle' | 'line' | 'pinout'>('obstacle');
  const [isRunning, setIsRunning] = useState<boolean>(false);
  
  // Obstacle avoidance simulation state
  const [robotX, setRobotX] = useState<number>(80);
  const [robotY, setRobotY] = useState<number>(140);
  const [robotAngle, setRobotAngle] = useState<number>(0); // in degrees
  const [obstacleX, setObstacleX] = useState<number>(320);
  const [obstacleY, setObstacleY] = useState<number>(140);
  const [speed, setSpeed] = useState<number>(40);
  const [sensorDistance, setSensorDistance] = useState<number>(100);
  const [alertState, setAlertState] = useState<'nominal' | 'alert'>('nominal');
  
  // Line follower simulation state
  const [lineProgress, setLineProgress] = useState<number>(0);
  const [leftSensorValue, setLeftSensorValue] = useState<number>(0); // 0: White, 1: Black
  const [rightSensorValue, setRightSensorValue] = useState<number>(0);
  
  // Pinout explorer interactive state
  const [pin13State, setPin13State] = useState<boolean>(false);
  const [servoAngle, setServoAngle] = useState<number>(90);
  const [buzzerActive, setBuzzerActive] = useState<boolean>(false);
  const [analogA0Val, setAnalogA0Val] = useState<number>(512);

  // Serial Monitor logs
  const [logs, setLogs] = useState<string[]>([
    '[ЖҮЙЕ] Робо-зертхана дайын. Порт: COM3 @ 9600 бод.',
    '[Arduino] setup() сәтті орындалды.'
  ]);

  const animationRef = useRef<number | null>(null);

  const addLog = (msg: string) => {
    setLogs((prev) => [...prev.slice(-40), `[${new Date().toLocaleTimeString()}] ${msg}`]);
  };

  // Obstacle loop
  useEffect(() => {
    if (!isRunning || activeSimulationMode !== 'obstacle') return;

    const interval = setInterval(() => {
      // Calculate distance between robot front and obstacle
      const rad = (robotAngle * Math.PI) / 180;
      const frontX = robotX + Math.cos(rad) * 25;
      const frontY = robotY + Math.sin(rad) * 25;

      const dx = obstacleX - frontX;
      const dy = obstacleY - frontY;
      const dist = Math.max(5, Math.round(Math.hypot(dx, dy) / 2));
      setSensorDistance(dist);

      if (dist < 28) {
        setAlertState('alert');
        // Avoid obstacle: turn right
        setRobotAngle((prev) => (prev + 15) % 360);
        addLog(`▲ КЕДЕРГІ! Қашықтық: ${dist} см. Оңға бұрылу (servo.write(120)).`);
      } else {
        setAlertState('nominal');
        // Move forward in current angle
        const step = speed * 0.05;
        setRobotX((prev) => {
          let next = prev + Math.cos(rad) * step;
          if (next > 460) next = 40;
          if (next < 30) next = 450;
          return next;
        });
        setRobotY((prev) => {
          let next = prev + Math.sin(rad) * step;
          if (next > 260) next = 40;
          if (next < 30) next = 250;
          return next;
        });
      }
    }, 50);

    return () => clearInterval(interval);
  }, [isRunning, activeSimulationMode, robotAngle, robotX, robotY, obstacleX, obstacleY, speed]);

  // Line follower loop
  useEffect(() => {
    if (!isRunning || activeSimulationMode !== 'line') return;

    const interval = setInterval(() => {
      setLineProgress((prev) => {
        const next = (prev + 0.015 * (speed / 40)) % 1;
        // Simulate reading line track
        const t = next * 2 * Math.PI;
        // Figure 8 track or oval
        const isTurning = Math.sin(t * 2) > 0.4;
        if (isTurning) {
          setLeftSensorValue(1);
          setRightSensorValue(0);
        } else {
          setLeftSensorValue(0);
          setRightSensorValue(0);
        }
        return next;
      });
    }, 40);

    return () => clearInterval(interval);
  }, [isRunning, activeSimulationMode, speed]);

  const handleReset = () => {
    setIsRunning(false);
    setRobotX(80);
    setRobotY(140);
    setRobotAngle(0);
    setSensorDistance(85);
    setAlertState('nominal');
    setLineProgress(0);
    addLog('[ЖҮЙЕ] Бастапқы күйге қайтарылды.');
  };

  const handleTogglePin13 = () => {
    const nextState = !pin13State;
    setPin13State(nextState);
    addLog(`digitalWrite(13, ${nextState ? 'HIGH' : 'LOW'}) -> LED ${nextState ? 'ЖАНДЫ' : 'СӨНДІ'}`);
  };

  const handleBuzzerBeep = () => {
    setBuzzerActive(true);
    addLog('tone(8, 2000, 300) -> 2000 Гц дыбыстық дабыл!');
    setTimeout(() => setBuzzerActive(false), 500);
  };

  return (
    <section className="py-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Title */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <div className="text-xs font-semibold text-cyan-400 uppercase tracking-wider mb-1">
            Интерактивті оқу полигоны
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Виртуалды робототехника зертханасы
          </h2>
          <p className="text-sm text-slate-400 mt-1 max-w-2xl">
            Нақты роботты құрастырмас бұрын оның алгоритмін, сенсорларын және сұлбасын осы виртуалды сынақ алаңында бақылаңыз.
          </p>
        </div>

        {/* Mode Selector */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-900 border border-slate-800 rounded-xl">
          <button
            onClick={() => { setActiveSimulationMode('obstacle'); setIsRunning(false); }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              activeSimulationMode === 'obstacle'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Кедергілерді айналу
          </button>
          <button
            onClick={() => { setActiveSimulationMode('line'); setIsRunning(false); }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              activeSimulationMode === 'line'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Сызық қуғыш (Line Follower)
          </button>
          <button
            onClick={() => { setActiveSimulationMode('pinout'); setIsRunning(false); }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              activeSimulationMode === 'pinout'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Arduino Сұлба сынағы
          </button>
        </div>
      </div>

      {/* Main Two-Zone Sandbox Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Zone: Interactive Stage (approx 65-70%) */}
        <div className="lg:col-span-8 flex flex-col space-y-4">
          <div className="relative w-full h-[380px] bg-[#070b14] border border-slate-800 rounded-2xl overflow-hidden shadow-inner flex items-center justify-center">
            {/* Grid pattern */}
            <div className="absolute inset-0 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:20px_20px] pointer-events-none opacity-40" />

            {/* Mode 1: Obstacle Avoidance Arena */}
            {activeSimulationMode === 'obstacle' && (
              <svg className="w-full h-full" viewBox="0 0 500 300">
                {/* Arena Walls */}
                <rect x="10" y="10" width="480" height="280" rx="12" fill="none" stroke="#1e293b" strokeWidth="2" strokeDasharray="4 4" />

                {/* Draggable/Target Obstacle Block */}
                <g
                  transform={`translate(${obstacleX - 25}, ${obstacleY - 25})`}
                  className="cursor-move"
                  onMouseDown={(e) => {
                    const svg = e.currentTarget.ownerSVGElement;
                    if (!svg) return;
                    const onMove = (moveEvt: MouseEvent) => {
                      const rect = svg.getBoundingClientRect();
                      const nx = Math.max(40, Math.min(460, ((moveEvt.clientX - rect.left) / rect.width) * 500));
                      const ny = Math.max(40, Math.min(260, ((moveEvt.clientY - rect.top) / rect.height) * 300));
                      setObstacleX(nx);
                      setObstacleY(ny);
                    };
                    const onUp = () => {
                      window.removeEventListener('mousemove', onMove);
                      window.removeEventListener('mouseup', onUp);
                    };
                    window.addEventListener('mousemove', onMove);
                    window.addEventListener('mouseup', onUp);
                  }}
                >
                  <rect width="50" height="50" rx="8" fill="#450a0a" stroke="#ef4444" strokeWidth="2" />
                  <text x="25" y="27" fill="#fca5a5" fontSize="10" textAnchor="middle" fontWeight="bold">БӨГЕТ</text>
                  <text x="25" y="40" fill="#f87171" fontSize="8" textAnchor="middle">Жылжытыңыз</text>
                </g>

                {/* Ultrasonic Sensor Beam */}
                <g transform={`translate(${robotX}, ${robotY}) rotate(${robotAngle})`}>
                  {/* Beam cone */}
                  <path
                    d={`M 25 -10 L ${25 + Math.min(sensorDistance * 2.2, 140)} -40 L ${25 + Math.min(sensorDistance * 2.2, 140)} 40 L 25 10 Z`}
                    fill={alertState === 'alert' ? 'rgba(239, 68, 68, 0.25)' : 'rgba(56, 189, 248, 0.12)'}
                    stroke={alertState === 'alert' ? '#ef4444' : '#38bdf8'}
                    strokeWidth="1"
                    strokeDasharray="2 2"
                  />

                  {/* Robot Chassis */}
                  <rect x="-24" y="-20" width="48" height="40" rx="8" fill="#131b38" stroke="#6366f1" strokeWidth="2" />
                  {/* Wheels */}
                  <rect x="-20" y="-27" width="16" height="7" rx="2" fill="#312e81" stroke="#818cf8" />
                  <rect x="-20" y="20" width="16" height="7" rx="2" fill="#312e81" stroke="#818cf8" />
                  {/* Sensor Eyes */}
                  <circle cx="20" cy="-7" r="4.5" fill="#1e1b4b" stroke="#38bdf8" strokeWidth="1.5" />
                  <circle cx="20" cy="7" r="4.5" fill="#1e1b4b" stroke="#38bdf8" strokeWidth="1.5" />
                  {/* Direction Arrow */}
                  <path d="M -8 0 L 8 0 M 4 -4 L 8 0 L 4 4" stroke="#a5b4fc" strokeWidth="1.5" />
                </g>
              </svg>
            )}

            {/* Mode 2: Line Follower Arena */}
            {activeSimulationMode === 'line' && (
              <svg className="w-full h-full" viewBox="0 0 500 300">
                {/* Oval/Race Track Path */}
                <path
                  id="robotTrack"
                  d="M 120 70 C 250 40, 380 40, 420 120 C 460 200, 380 250, 250 250 C 120 250, 40 200, 60 140 C 70 90, 100 80, 120 70 Z"
                  fill="none"
                  stroke="#334155"
                  strokeWidth="24"
                  strokeLinecap="round"
                />
                <path
                  d="M 120 70 C 250 40, 380 40, 420 120 C 460 200, 380 250, 250 250 C 120 250, 40 200, 60 140 C 70 90, 100 80, 120 70 Z"
                  fill="none"
                  stroke="#020617"
                  strokeWidth="14"
                  strokeLinecap="round"
                />

                {/* Animated Line Robot following track mathematically */}
                {(() => {
                  const t = lineProgress * 2 * Math.PI;
                  const rx = 250 + Math.cos(t) * 170;
                  const ry = 150 + Math.sin(t) * 85;
                  const angleDeg = (t * 180) / Math.PI + 90;

                  return (
                    <g transform={`translate(${rx}, ${ry}) rotate(${angleDeg})`}>
                      <rect x="-18" y="-14" width="36" height="28" rx="6" fill="#1e1b4b" stroke="#818cf8" strokeWidth="2" />
                      {/* Left & Right IR Sensors */}
                      <circle cx="14" cy="-8" r="3.5" fill={leftSensorValue ? '#ef4444' : '#10b981'} stroke="#ffffff" strokeWidth="1" />
                      <circle cx="14" cy="8" r="3.5" fill={rightSensorValue ? '#ef4444' : '#10b981'} stroke="#ffffff" strokeWidth="1" />
                      <text x="-12" y="4" fill="#a5b4fc" fontSize="7" fontFamily="monospace">ROBO</text>
                    </g>
                  );
                })()}

                <text x="250" y="150" fill="#475569" fontSize="12" textAnchor="middle" fontWeight="bold">
                  WRO Сызық сынағы трассасы
                </text>
              </svg>
            )}

            {/* Mode 3: Circuit & Pinout Explorer */}
            {activeSimulationMode === 'pinout' && (
              <div className="w-full h-full p-6 flex flex-col justify-between">
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span className="font-semibold text-cyan-400">Интерактивті Arduino тақтасы мен датчиктер</span>
                  <span className="text-slate-500 font-mono">VCC: 5.0V · GND: 0V</span>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  {/* Component 1: LED on Pin 13 */}
                  <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 flex flex-col items-center justify-between">
                    <div className="text-xs font-semibold text-slate-300">Pin 13: Жарықдиод</div>
                    <div className="my-3 flex flex-col items-center">
                      <div
                        className={`w-12 h-12 rounded-full border-2 transition-all flex items-center justify-center ${
                          pin13State
                            ? 'bg-amber-400 border-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.8)] text-slate-950 font-bold'
                            : 'bg-slate-800 border-slate-700 text-slate-600'
                        }`}
                      >
                        LED
                      </div>
                      <span className="text-[11px] font-mono mt-2 text-slate-400">
                        {pin13State ? 'Күйі: HIGH (5V)' : 'Күйі: LOW (0V)'}
                      </span>
                    </div>
                    <button
                      onClick={handleTogglePin13}
                      className="w-full py-1.5 text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition-colors"
                    >
                      {pin13State ? 'Өшіру (LOW)' : 'Қосу (HIGH)'}
                    </button>
                  </div>

                  {/* Component 2: SG90 Servo on Pin 9 */}
                  <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 flex flex-col items-center justify-between">
                    <div className="text-xs font-semibold text-slate-300">Pin 9: Сервожетек</div>
                    <div className="my-2 flex flex-col items-center">
                      <div className="w-16 h-16 rounded-full border border-slate-700 relative flex items-center justify-center bg-slate-950">
                        <div
                          className="w-1 h-8 bg-cyan-400 origin-bottom transition-transform duration-200"
                          style={{ transform: `rotate(${servoAngle - 90}deg)` }}
                        />
                      </div>
                      <span className="text-xs font-mono text-cyan-300 mt-1">{servoAngle}° бұрыш</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="180"
                      value={servoAngle}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setServoAngle(val);
                        addLog(`myServo.write(${val}) -> Серво бұрышы өзгерді.`);
                      }}
                      className="w-full accent-cyan-400 cursor-pointer"
                    />
                  </div>

                  {/* Component 3: Buzzer on Pin 8 */}
                  <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 flex flex-col items-center justify-between">
                    <div className="text-xs font-semibold text-slate-300">Pin 8: Пьезо-зуммер</div>
                    <div className="my-3 flex flex-col items-center">
                      <div
                        className={`w-12 h-12 rounded-full border-2 transition-all flex items-center justify-center ${
                          buzzerActive
                            ? 'bg-rose-500 border-rose-400 shadow-[0_0_20px_rgba(244,63,94,0.8)] text-white animate-pulse'
                            : 'bg-slate-800 border-slate-700 text-slate-500'
                        }`}
                      >
                        BEEP
                      </div>
                      <span className="text-[11px] font-mono mt-2 text-slate-400">2000 Hz</span>
                    </div>
                    <button
                      onClick={handleBuzzerBeep}
                      className="w-full py-1.5 text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white rounded-lg transition-colors"
                    >
                      Дыбыс беру
                    </button>
                  </div>
                </div>

                <div className="text-[11px] text-slate-400 flex items-center justify-between bg-slate-950/60 p-2 rounded border border-slate-800">
                  <span>A0 Аналогтық потенциометр:</span>
                  <input
                    type="range"
                    min="0"
                    max="1023"
                    value={analogA0Val}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setAnalogA0Val(v);
                      addLog(`analogRead(A0) -> ${v} (${((v/1023)*5).toFixed(2)}V)`);
                    }}
                    className="w-48 accent-indigo-400"
                  />
                  <span className="font-mono text-indigo-300">{analogA0Val} (10-bit)</span>
                </div>
              </div>
            )}

            {/* Live Visual Status Badges in Stage */}
            <div className="absolute top-3 left-3 flex items-center gap-2">
              {activeSimulationMode === 'obstacle' && (
                <div
                  className={`text-xs px-2.5 py-1 rounded border flex items-center gap-1.5 font-semibold ${
                    alertState === 'alert'
                      ? 'bg-rose-950/80 border-rose-600 text-rose-300'
                      : 'bg-emerald-950/80 border-emerald-600 text-emerald-300'
                  }`}
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>
                    {alertState === 'alert'
                      ? `▲ НАЗАР: БӨГЕТ ${sensorDistance} см!`
                      : `● ҚАЛЫПТЫ / КЕДЕРГІ ЖОҚ (${sensorDistance} см)`}
                  </span>
                </div>
              )}

              {activeSimulationMode === 'line' && (
                <div className="text-xs px-2.5 py-1 rounded border bg-slate-900/80 border-slate-700 text-slate-300 font-mono">
                  Сенсорлар: Сол={leftSensorValue ? 'ҚАРА' : 'АҚ'} · Оң={rightSensorValue ? 'ҚАРА' : 'АҚ'}
                </div>
              )}
            </div>
          </div>

          {/* Interactive Control Deck */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsRunning(!isRunning)}
                className={`flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg text-white transition-colors shadow-sm ${
                  isRunning
                    ? 'bg-amber-600 hover:bg-amber-500'
                    : 'bg-emerald-600 hover:bg-emerald-500'
                }`}
              >
                {isRunning ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>Тоқтату</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>Іске қосу</span>
                  </>
                )}
              </button>

              <button
                onClick={handleReset}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Бастапқы күй</span>
              </button>
            </div>

            {/* Speed slider with unit */}
            <div className="flex items-center gap-3 text-xs text-slate-300">
              <span className="font-medium">Мотор қуаты (PWM):</span>
              <input
                type="range"
                min="10"
                max="100"
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
                className="w-28 accent-indigo-400 cursor-pointer"
              />
              <span className="font-mono tabular-nums text-indigo-300 w-12">{speed}%</span>
            </div>
          </div>
        </div>

        {/* Right Zone: Concept Deck & Live Serial Terminal */}
        <div className="lg:col-span-4 flex flex-col space-y-4">
          {/* Concept Annotation */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-3">
            <div className="text-xs font-semibold text-indigo-400 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" />
              <span>Алгоритм қағидасы</span>
            </div>

            {activeSimulationMode === 'obstacle' && (
              <div className="text-xs text-slate-300 leading-relaxed space-y-2">
                <p>
                  <strong>HC-SR04 датчигі:</strong> Ультрадыбыс толқыны 40 кГц жиілікте тарайды. Егер бөгет 28 см-ден жақын болса, микроконтроллер моторлардың біреуін тоқтатып, оңға бұрылыс жасайды.
                </p>
                <p className="text-slate-400 font-mono text-[11px] bg-slate-950 p-2 rounded">
                  if (dist &lt; 28) &#123; turnRight(); &#125; else &#123; forward(); &#125;
                </p>
              </div>
            )}

            {activeSimulationMode === 'line' && (
              <div className="text-xs text-slate-300 leading-relaxed space-y-2">
                <p>
                  <strong>Line Follower:</strong> Инфрақызыл сенсорлар қара бетте сәулені жұтып, ақ бетте шағылыстырады.
                </p>
                <p className="text-slate-400 font-mono text-[11px] bg-slate-950 p-2 rounded">
                  L=1, R=0 -&gt; Оңға бұрылу<br />
                  L=0, R=1 -&gt; Солға бұрылу
                </p>
              </div>
            )}

            {activeSimulationMode === 'pinout' && (
              <div className="text-xs text-slate-300 leading-relaxed space-y-2">
                <p>
                  <strong>Сұлба сынағы:</strong> Pin 13-ке жарықдиод, Pin 9-ға серво, Pin 8-ге зуммер қосылған. Түймелерді басып, нақты уақытта жауапты көріңіз.
                </p>
              </div>
            )}
          </div>

          {/* Serial Monitor */}
          <div className="flex-1 bg-[#050811] border border-slate-800 rounded-2xl p-4 flex flex-col min-h-[220px]">
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800/80">
              <div className="flex items-center gap-1.5 text-xs font-mono text-emerald-400">
                <Terminal className="w-3.5 h-3.5" />
                <span>Serial Monitor (9600 baud)</span>
              </div>
              <button
                onClick={() => setLogs(['[ЖҮЙЕ] Экран тазаланды.'])}
                className="text-[10px] text-slate-500 hover:text-slate-300"
              >
                Тазалау
              </button>
            </div>

            <div className="flex-1 overflow-y-auto font-mono text-[11px] text-slate-300 space-y-1 max-h-56 pr-1 scrollbar-none">
              {logs.map((log, idx) => (
                <div key={idx} className="leading-tight text-slate-300">
                  {log}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
