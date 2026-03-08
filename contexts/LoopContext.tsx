
import { createContext } from 'react';
import { LoopContextType } from '../types';

export const LoopContext = createContext<LoopContextType | null>(null);
