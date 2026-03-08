
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { LoopContext } from '../contexts/LoopContext';
import { LoopContextType } from '../types';

interface LoopManagerProps {
    fixedFrameRate?: number;
    children: React.ReactNode;
}

export const LoopManager: React.FC<LoopManagerProps> = ({ fixedFrameRate = 0, children }) => {
    const animationFrameId = useRef<number | null>(null);
    const lastFrameTime = useRef<number>(performance.now());
    const elapsedTimeAccumulator = useRef<number>(0);
    const [isRunning, setIsRunning] = useState<boolean>(false);
    const [totalTime, setTotalTime] = useState<number>(0);
    const [deltaTime, setDeltaTime] = useState<number>(0);

    const msPerFrame = fixedFrameRate > 0 ? 1000 / fixedFrameRate : 0;

    const animate = useRef((currentTime: number) => {
        const currentDeltaMs = currentTime - lastFrameTime.current;
        lastFrameTime.current = currentTime;
        elapsedTimeAccumulator.current += currentDeltaMs;

        if (msPerFrame > 0 && elapsedTimeAccumulator.current < msPerFrame) {
            animationFrameId.current = requestAnimationFrame(animate.current);
            return;
        }

        let actualDeltaMs = currentDeltaMs;
        if (msPerFrame > 0) {
            actualDeltaMs = msPerFrame;
            elapsedTimeAccumulator.current -= msPerFrame;
        }

        const actualDeltaSeconds = actualDeltaMs / 1000;
        setDeltaTime(actualDeltaSeconds);
        setTotalTime(prevTotalTime => prevTotalTime + actualDeltaSeconds);

        animationFrameId.current = requestAnimationFrame(animate.current);
    });
    
    // We need a ref to isRunning to be used inside animate.current without re-creating animate.current
    const isRunningRef = useRef(isRunning);
    useEffect(() => {
        isRunningRef.current = isRunning;
    }, [isRunning]);

    useEffect(() => {
        const loopingAnimate = (currentTime: number) => {
            if (isRunningRef.current) {
                animate.current(currentTime);
            }
        };

        if (isRunning) {
            lastFrameTime.current = performance.now();
            elapsedTimeAccumulator.current = 0;
            animationFrameId.current = requestAnimationFrame(loopingAnimate);
        } else {
            if (animationFrameId.current) {
                cancelAnimationFrame(animationFrameId.current);
            }
        }

        return () => {
            if (animationFrameId.current) {
                cancelAnimationFrame(animationFrameId.current);
            }
        };
    }, [isRunning]);

    const startLoop = useCallback(() => setIsRunning(true), []);
    const stopLoop = useCallback(() => setIsRunning(false), []);

    const resetLoop = useCallback(() => {
        setTotalTime(0);
        setDeltaTime(0);
        elapsedTimeAccumulator.current = 0;
        lastFrameTime.current = performance.now();
    }, []);

    const loopContextValue: LoopContextType = {
        totalTime,
        deltaTime,
        isRunning,
        startLoop,
        stopLoop,
        resetLoop,
        fixedFrameRate
    };

    return (
        <LoopContext.Provider value={loopContextValue}>
            {children}
        </LoopContext.Provider>
    );
};
