"use client";

import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';

type ConservatismLevel = 'Conservative' | 'Moderate' | 'Aggressive';

export interface AnalysisResult {
  id: string;
  timestamp: number;
  mode: 'Single-Agent' | 'Multi-Agent';
  analysis: string;
  signal?: {
    entry: string;
    takeProfit: string[];
    stopLoss: string;
  };
}

interface AppState {
  conservatism: ConservatismLevel;
  setConservatism: (level: ConservatismLevel) => void;
  history: AnalysisResult[];
  addToHistory: (result: Omit<AnalysisResult, 'id' | 'timestamp'>) => void;
  clearHistory: () => void;
}

const AppContext = createContext<AppState | undefined>(undefined);

const LOCAL_STORAGE_KEY = 'crypto-ai-charts';

export function AppProvider({ children }: { children: ReactNode }) {
  const [conservatism, setConservatism] = useState<ConservatismLevel>('Moderate');
  const [history, setHistory] = useState<AnalysisResult[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    try {
      const savedState = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (savedState) {
        const { conservatism, history } = JSON.parse(savedState);
        if (conservatism) setConservatism(conservatism);
        if (history) setHistory(history);
      }
    } catch (error) {
      console.error("Failed to load state from localStorage", error);
    }
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (isLoaded) {
      try {
        const stateToSave = JSON.stringify({ conservatism, history });
        localStorage.setItem(LOCAL_STORAGE_KEY, stateToSave);
      } catch (error) {
        console.error("Failed to save state to localStorage", error);
      }
    }
  }, [conservatism, history, isLoaded]);

  const addToHistory = (result: Omit<AnalysisResult, 'id' | 'timestamp'>) => {
    const newResult: AnalysisResult = {
      ...result,
      id: new Date().toISOString() + Math.random(),
      timestamp: Date.now(),
    };
    setHistory(prev => [newResult, ...prev]);
  };

  const clearHistory = () => {
    setHistory([]);
  };

  return (
    <AppContext.Provider value={{ conservatism, setConservatism, history, addToHistory, clearHistory }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
