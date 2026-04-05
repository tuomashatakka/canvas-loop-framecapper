import React, { useState, useEffect } from 'react';
import { TimerCanvas } from './components/TimerCanvas';
import { LoopControls } from './components/LoopControls';
import { Modal } from './components/Modal';
import { frameLoopManager } from './lib/frameLoopManager';

const CodeBlock: React.FC<{ children: string }> = ({ children }) => (
    <pre className="bg-slate-800 text-slate-100 text-sm rounded-lg p-4 text-left overflow-x-auto">
        <code>{children}</code>
    </pre>
);

const App: React.FC = () => {
    const [isModalOpen, setIsModalOpen] = useState(false);

    useEffect(() => {
        frameLoopManager.setFixedFrameRate(60);
    }, []);

    return (
        <div className="min-h-screen bg-slate-100 text-slate-800">

            {/* Hero */}
            <header className="bg-indigo-700 text-white py-16 px-6 text-center">
                <p className="text-indigo-300 text-sm font-mono mb-2">@tuomashatakka/canvas-loop-framecapper</p>
                <h1 className="text-4xl font-bold mb-4">Canvas Loop Framecapper</h1>
                <p className="text-indigo-200 text-lg max-w-xl mx-auto mb-8">
                    A tiny React library for <code className="bg-indigo-600 rounded px-1">requestAnimationFrame</code> loops
                    with cappable FPS, double-buffered canvas rendering, and seamless React integration
                    via <code className="bg-indigo-600 rounded px-1">useSyncExternalStore</code>.
                </p>
                <div className="flex justify-center gap-4 flex-wrap">
                    <a
                        href="https://github.com/tuomashatakka/canvas-loop-framecapper"
                        className="px-5 py-2 bg-white text-indigo-700 font-semibold rounded-lg shadow hover:bg-indigo-50 transition-colors"
                    >
                        GitHub
                    </a>
                    <button
                        onClick={() => setIsModalOpen(true)}
                        className="px-5 py-2 bg-indigo-500 text-white font-semibold rounded-lg shadow hover:bg-indigo-400 transition-colors"
                    >
                        Open Live Demo
                    </button>
                </div>
            </header>

            <main className="max-w-3xl mx-auto px-6 py-14 space-y-14">

                {/* Install */}
                <section>
                    <h2 className="text-2xl font-bold mb-4">Install</h2>
                    <CodeBlock>npm install @tuomashatakka/canvas-loop-framecapper</CodeBlock>
                </section>

                {/* API */}
                <section>
                    <h2 className="text-2xl font-bold mb-6">API</h2>
                    <div className="space-y-6">

                        <div>
                            <h3 className="font-mono text-indigo-700 font-semibold mb-1">useFrameLoop(callback)</h3>
                            <p className="text-slate-600 text-sm mb-3">
                                Registers a per-frame callback. Use this to drive canvas drawing or any side-effect that
                                runs every frame. The callback receives the manager instance so you can read
                                <code className="bg-slate-200 rounded px-1 mx-1">totalTime</code> and
                                <code className="bg-slate-200 rounded px-1 mx-1">deltaTime</code>.
                            </p>
                            <CodeBlock>{`import { useFrameLoop } from '@tuomashatakka/canvas-loop-framecapper';

function MyCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useFrameLoop((manager) => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, 300, 150);
    ctx.fillText(\`t = \${manager.totalTime.toFixed(2)}s\`, 10, 75);
  });

  return <canvas ref={canvasRef} width={300} height={150} />;
}`}</CodeBlock>
                        </div>

                        <div>
                            <h3 className="font-mono text-indigo-700 font-semibold mb-1">useFrameLoopManager()</h3>
                            <p className="text-slate-600 text-sm mb-3">
                                Subscribes a component to loop state changes (pause/resume, FPS). Returns the singleton
                                manager so you can call its imperative API.
                            </p>
                            <CodeBlock>{`import { useFrameLoopManager } from '@tuomashatakka/canvas-loop-framecapper';

function Controls() {
  const manager = useFrameLoopManager(); // re-renders on pause/fps change

  return (
    <button onClick={() => manager.isPaused ? manager.resume() : manager.pause()}>
      {manager.isPaused ? 'Play' : 'Pause'}
    </button>
  );
}`}</CodeBlock>
                        </div>

                        <div>
                            <h3 className="font-mono text-indigo-700 font-semibold mb-1">frameLoopManager</h3>
                            <p className="text-slate-600 text-sm mb-3">
                                The global singleton. Call its methods directly from anywhere — no React context required.
                            </p>
                            <CodeBlock>{`import { frameLoopManager } from '@tuomashatakka/canvas-loop-framecapper';

frameLoopManager.setFixedFrameRate(60); // cap at 60 FPS (0 = uncapped)
frameLoopManager.resume();
frameLoopManager.pause();
frameLoopManager.reset();              // also pauses`}</CodeBlock>
                        </div>

                    </div>
                </section>

                {/* How it works */}
                <section>
                    <h2 className="text-2xl font-bold mb-3">How it works</h2>
                    <ul className="list-disc list-inside space-y-2 text-slate-600">
                        <li>A single <code className="bg-slate-200 rounded px-1">requestAnimationFrame</code> loop runs whenever at least one callback is registered — pausing skips execution but keeps the loop alive to avoid restart latency.</li>
                        <li>Frame rate capping uses an accumulator: elapsed ms builds up each rAF tick and callbacks only fire once the target interval is exceeded.</li>
                        <li>Per-frame callbacks (registered via <code className="bg-slate-200 rounded px-1">useFrameLoop</code>) are deferred with <code className="bg-slate-200 rounded px-1">Promise.resolve().then()</code> to avoid blocking the rAF callback.</li>
                        <li>React integration uses <code className="bg-slate-200 rounded px-1">useSyncExternalStore</code> so components only re-render when pause state or FPS actually changes — not every frame.</li>
                    </ul>
                </section>

            </main>

            <footer className="text-center text-slate-400 text-sm py-8 border-t border-slate-200">
                MIT licence · <a href="https://github.com/tuomashatakka/canvas-loop-framecapper" className="underline hover:text-slate-600">tuomashatakka/canvas-loop-framecapper</a>
            </footer>

            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)}>
                <div className="text-center">
                    <h2 className="text-2xl font-bold text-gray-800 mb-4">Canvas Timer Demo</h2>
                    <div className="flex flex-col items-center justify-center">
                        <TimerCanvas />
                        <LoopControls />
                    </div>
                </div>
            </Modal>
        </div>
    );
};

export default App;
