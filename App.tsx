import React, { useState, useEffect } from 'react';
import { TimerCanvas } from './components/TimerCanvas';
import { LoopControls } from './components/LoopControls';
import { Modal } from './components/Modal';
import { frameLoopManager } from './lib/frameLoopManager';

const App: React.FC = () => {
    const [isModalOpen, setIsModalOpen] = useState(false);

    const handleOpenModal = () => setIsModalOpen(true);
    const handleCloseModal = () => setIsModalOpen(false);

    // Set the fixed frame rate for the global manager instance once
    useEffect(() => {
        frameLoopManager.setFixedFrameRate(60);
    }, []);

    return (
        <div className="flex items-center justify-center min-h-screen bg-slate-200">
            <div className="text-center">
                <h1 className="text-4xl font-bold text-slate-800 mb-6">Canvas Animation Timer</h1>
                <p className="text-slate-600 mb-8">
                    Click the button below to open a modal with a canvas-based timer running on a fixed-rate animation loop.
                </p>
                <button
                    onClick={handleOpenModal}
                    className="px-6 py-3 bg-indigo-600 text-white font-semibold rounded-lg shadow-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-opacity-75 transition-transform transform hover:scale-105"
                >
                    Open Timer Modal
                </button>
            </div>

            <Modal isOpen={isModalOpen} onClose={handleCloseModal}>
                <div className="text-center">
                    <h2 className="text-2xl font-bold text-gray-800 mb-4">Canvas Timer</h2>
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
