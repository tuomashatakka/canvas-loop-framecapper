
export interface LoopContextType {
  totalTime: number;
  deltaTime: number;
  isRunning: boolean;
  startLoop: () => void;
  stopLoop: () => void;
  resetLoop: () => void;
  fixedFrameRate: number;
}
