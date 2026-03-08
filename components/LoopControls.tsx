import React, { useEffect } from 'react';
import { useFrameLoopManager } from '../lib/frameLoopManager';

export const LoopControls: React.FC = () => {
    const frameLoopManager = useFrameLoopManager();

    // Reset the timer state when the component mounts
    useEffect(() => {
        frameLoopManager.reset();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []); 

    const handleTogglePause = () => {
        if (frameLoopManager.isPaused) {
            frameLoopManager.resume();
        } else {
            frameLoopManager.pause();
        }
    };

    const baseButtonClass = "px-5 py-2 text-sm font-medium rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 transition-all duration-200 ease-in-out transform hover:scale-105";
    const primaryButtonClass = "text-white bg-indigo-600 hover:bg-indigo-700 focus:ring-indigo-500";
    const secondaryButtonClass = "text-gray-700 bg-gray-200 hover:bg-gray-300 focus:ring-gray-400";
    
    return (
        <div className="mt-6 flex flex-col items-center space-y-4 w-full max-w-xs">
            <div className="flex space-x-4">
                <button 
                    onClick={handleTogglePause}
                    className={`${baseButtonClass} ${primaryButtonClass} w-28`}
                    aria-live="polite"
                >
                    {frameLoopManager.isPaused ? 'Start Timer' : 'Pause Timer'}
                </button>
                <button 
                    onClick={() => frameLoopManager.reset()} 
                    className={`${baseButtonClass} ${secondaryButtonClass} w-28`}
                >
                    Reset Timer
                </button>
            </div>

            <div className="w-full pt-4">
                <label htmlFor="framerate-slider" className="block text-sm font-medium text-gray-700 mb-2 text-center">
                    Framerate: {frameLoopManager.getFramerate() === 0 ? 'Uncapped' : `${frameLoopManager.getFramerate()} FPS`}
                </label>
                <input
                    id="framerate-slider"
                    type="range"
                    min="0"
                    max="120"
                    step="1"
                    value={frameLoopManager.getFramerate()}
                    onChange={(e) => frameLoopManager.setFixedFrameRate(parseInt(e.target.value, 10))}
                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                    aria-label="Framerate control slider"
                />
            </div>
        </div>
    );
};