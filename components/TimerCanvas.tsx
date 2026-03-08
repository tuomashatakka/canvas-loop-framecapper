import React, { useRef, useEffect, useCallback } from 'react';
import { useFrameLoop } from '../lib/frameLoopManager';

interface TimerCanvasProps {
    width?: number;
    height?: number;
}

export const TimerCanvas: React.FC<TimerCanvasProps> = ({ width = 300, height = 150 }) => {
    const visibleCanvasRef = useRef<HTMLCanvasElement>(null);
    const hiddenCanvasRef = useRef<HTMLCanvasElement>(null);
    const visibleCtx = useRef<CanvasRenderingContext2D | null>(null);
    const hiddenCtx = useRef<CanvasRenderingContext2D | null>(null);

    useEffect(() => {
        if (visibleCanvasRef.current) {
            visibleCtx.current = visibleCanvasRef.current.getContext('2d');
        }
        if (hiddenCanvasRef.current) {
            hiddenCanvasRef.current.width = width;
            hiddenCanvasRef.current.height = height;
            hiddenCtx.current = hiddenCanvasRef.current.getContext('2d');
        }
    }, [width, height]);

    const drawTimer = useCallback((seconds: number) => {
        const hCtx = hiddenCtx.current;
        if (!hCtx) return;

        // Draw on the hidden canvas
        hCtx.clearRect(0, 0, width, height);
        hCtx.fillStyle = '#1f2937'; // gray-800
        hCtx.font = 'bold 40px sans-serif'; // Adjusted font size for milliseconds
        hCtx.textAlign = 'center';
        hCtx.textBaseline = 'middle';

        const minutes = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        const milliseconds = Math.floor((seconds * 1000) % 1000);
        const formattedTime = `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}:${String(milliseconds).padStart(3, '0')}`;
        hCtx.fillText(formattedTime, width / 2, height / 2);

        // Copy to the visible canvas
        const vCtx = visibleCtx.current;
        if (vCtx && hiddenCanvasRef.current) {
            vCtx.clearRect(0, 0, width, height);
            vCtx.drawImage(hiddenCanvasRef.current, 0, 0);
        }
    }, [width, height]);
    
    // Draw the initial state of the timer
    useEffect(() => {
        drawTimer(0);
    }, [drawTimer]);
    
    // Register a callback to the frame loop to update the timer display
    useFrameLoop(manager => {
        drawTimer(manager.totalTime);
    });

    return (
        <div className="relative">
            <canvas
                ref={visibleCanvasRef}
                width={width}
                height={height}
                className="border-2 border-gray-300 bg-gray-50 rounded-lg shadow-inner"
                aria-label="Canvas displaying the timer"
                role="timer"
            ></canvas>
            <canvas
                ref={hiddenCanvasRef}
                className="hidden"
                aria-hidden="true"
            ></canvas>
        </div>
    );
};