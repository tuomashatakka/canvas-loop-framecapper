import { useEffect, useCallback, useSyncExternalStore } from 'react';

class FrameLoopManager {
    private _syncCallbacks: Set<(manager: FrameLoopManager) => void> = new Set();
    private _asyncCallbacks: Set<(manager: FrameLoopManager) => void> = new Set();
    private _listeners: Set<() => void> = new Set();
    
    private _animationFrameId: number | null = null;
    private _lastFrameTime: number = performance.now();
    private _elapsedTimeAccumulator: number = 0;
    
    public totalTime: number = 0;
    public deltaTime: number = 0;
    public isPaused: boolean = true;
    
    private _fixedFrameRate: number = 0;
    private _msPerFrame: number = 0;

    constructor() {
        this._loop = this._loop.bind(this);
    }

    public setFixedFrameRate(fps: number): void {
        this._fixedFrameRate = fps;
        this._msPerFrame = fps > 0 ? 1000 / fps : 0;
        this._notify();
    }
    
    public getFramerate(): number {
        return this._fixedFrameRate;
    }

    public registerSyncCallback(callback: (manager: FrameLoopManager) => void): void {
        this._syncCallbacks.add(callback);
        this._manageLoop();
    }

    public unregisterSyncCallback(callback: (manager: FrameLoopManager) => void): void {
        this._syncCallbacks.delete(callback);
        this._manageLoop();
    }
    
    public registerAsyncCallback(callback: (manager: FrameLoopManager) => void): void {
        this._asyncCallbacks.add(callback);
        this._manageLoop();
    }

    public unregisterAsyncCallback(callback: (manager: FrameLoopManager) => void): void {
        this._asyncCallbacks.delete(callback);
        this._manageLoop();
    }
    
    public resume(): void {
        if (this.isPaused) {
            this.isPaused = false;
            this._lastFrameTime = performance.now(); // Prevent large deltaTime jump
            this._notify();
        }
    }

    public pause(): void {
        if (!this.isPaused) {
            this.isPaused = true;
            this._notify();
        }
    }

    public reset(): void {
        this.totalTime = 0;
        this.deltaTime = 0;
        this.isPaused = true; // Resetting also pauses the loop
        this._elapsedTimeAccumulator = 0;
        this._lastFrameTime = performance.now();
        this._notify();
    }

    public subscribe(listener: () => void): () => void {
        this._listeners.add(listener);
        return () => this._listeners.delete(listener);
    }

    private _notify(): void {
        this._listeners.forEach(listener => listener());
    }

    private _manageLoop(): void {
        const hasCallbacks = this._syncCallbacks.size > 0 || this._asyncCallbacks.size > 0;
        if (hasCallbacks && this._animationFrameId === null) {
            this._start();
        } else if (!hasCallbacks && this._animationFrameId !== null) {
            this._stop();
        }
    }

    private _start(): void {
        if (this._animationFrameId === null) {
            this._lastFrameTime = performance.now();
            this._animationFrameId = requestAnimationFrame(this._loop);
        }
    }

    private _stop(): void {
        if (this._animationFrameId !== null) {
            cancelAnimationFrame(this._animationFrameId);
            this._animationFrameId = null;
        }
    }

    private _loop(currentTime: number): void {
        // Always schedule the next frame
        this._animationFrameId = requestAnimationFrame(this._loop);

        if (this.isPaused) {
            return;
        }

        const currentDeltaMs = currentTime - this._lastFrameTime;
        this._lastFrameTime = currentTime;
        this._elapsedTimeAccumulator += currentDeltaMs;

        if (this._msPerFrame > 0 && this._elapsedTimeAccumulator < this._msPerFrame) {
            return;
        }

        let actualDeltaMs = currentDeltaMs;
        if (this._msPerFrame > 0) {
            actualDeltaMs = this._msPerFrame;
            this._elapsedTimeAccumulator -= this._msPerFrame;
        }

        this.deltaTime = actualDeltaMs / 1000;
        this.totalTime += this.deltaTime;

        // Execute callbacks
        this._syncCallbacks.forEach(cb => cb(this));
        this._asyncCallbacks.forEach(cb => Promise.resolve().then(() => cb(this)));
    }
}

export const frameLoopManager = new FrameLoopManager();

export const useFrameLoop = (callback: (manager: FrameLoopManager) => void) => {
    const memoizedCallback = useCallback(callback, [callback]);

    useEffect(() => {
        frameLoopManager.registerAsyncCallback(memoizedCallback);
        return () => {
            frameLoopManager.unregisterAsyncCallback(memoizedCallback);
        };
    }, [memoizedCallback]);
};

// This hook subscribes a component to the manager's state for re-renders
// and returns the manager instance for imperative actions.
export const useFrameLoopManager = () => {
    useSyncExternalStore(
        frameLoopManager.subscribe.bind(frameLoopManager),
        // We track a combined string of state, so the component re-renders if any part changes.
        () => `${frameLoopManager.isPaused}:${frameLoopManager.getFramerate()}`
    );
    return frameLoopManager;
};