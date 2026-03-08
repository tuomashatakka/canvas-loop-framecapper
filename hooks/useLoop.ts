
import { useContext } from 'react';
import { LoopContext } from '../contexts/LoopContext';
import { LoopContextType } from '../types';

export const useLoop = (): LoopContextType => {
  const context = useContext(LoopContext);
  if (!context) {
    throw new Error('useLoop must be used within a LoopManager provider');
  }
  return context;
};
