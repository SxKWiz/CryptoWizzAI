
"use client";

import React, { createContext, useContext, useState, ReactNode, useEffect, useCallback } from 'react';
import { auth, db } from '@/lib/firebase';
import { User, onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut, createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { doc, setDoc, onSnapshot, collection, query, orderBy, limit, writeBatch, getDocs } from "firebase/firestore";
import { Timeframe } from '@/components/crypto-chart';

type ConservatismLevel = 'Conservative' | 'Moderate' | 'Aggressive';
type Theme = 'light' | 'dark' | 'system';

export interface ChartTheme {
    upColor: string;
    downColor: string;
    backgroundColor: string;
    gridColor: string;
    textColor: string;
}

const defaultChartTheme: ChartTheme = {
    upColor: '#26a69a',
    downColor: '#ef5350',
    backgroundColor: '#212121',
    gridColor: 'rgba(255, 255, 255, 0.1)',
    textColor: 'rgba(255, 255, 255, 0.9)',
};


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
  user: User | null;
  authLoading: boolean;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  signUpWithEmail: (email: string, password: string) => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  conservatism: ConservatismLevel;
  setConservatism: (level: ConservatismLevel) => void;
  history: AnalysisResult[];
  addToHistory: (result: Omit<AnalysisResult, 'id' | 'timestamp'>) => void;
  clearHistory: () => void;
  theme: Theme;
  setTheme: (theme: Theme) => void;
  chartTheme: ChartTheme;
  setChartTheme: (theme: ChartTheme) => void;
  resetChartTheme: () => void;
  selectedPair: string;
  setSelectedPair: (pair: string) => void;
  selectedTimeframe: Timeframe;
  setSelectedTimeframe: (timeframe: Timeframe) => void;
}

const AppContext = createContext<AppState | undefined>(undefined);

const LOCAL_STORAGE_KEY = 'crypto-ai-charts';

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  
  const [conservatism, setConservatismState] = useState<ConservatismLevel>('Moderate');
  const [history, setHistory] = useState<AnalysisResult[]>([]);
  const [theme, setThemeState] = useState<Theme>('system');
  const [chartTheme, setChartThemeState] = useState<ChartTheme>(defaultChartTheme);
  const [selectedPair, setSelectedPairState] = useState<string>('BTCUSDT');
  const [selectedTimeframe, setSelectedTimeframeState] = useState<Timeframe>('1d');

  const [isDataLoaded, setIsDataLoaded] = useState(false);

  // Auth Functions
  const signInWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  };
  
  const signUpWithEmail = async (email: string, password: string) => {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(userCredential.user, {
        displayName: email.split('@')[0],
    });
  };

  const signInWithEmail = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password);
  };

  const signOutUser = async () => {
    await signOut(auth);
  };


  // Load data from local storage for anonymous users
  const loadLocalData = useCallback(() => {
    try {
      const savedState = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (savedState) {
        const { conservatism, history, theme, chartTheme, selectedPair, selectedTimeframe } = JSON.parse(savedState);
        if (conservatism) setConservatismState(conservatism);
        if (history) setHistory(history);
        if (theme) setThemeState(theme);
        if (chartTheme) setChartThemeState(chartTheme);
        else setChartThemeState(defaultChartTheme);
        if (selectedPair) setSelectedPairState(selectedPair);
        if (selectedTimeframe) setSelectedTimeframeState(selectedTimeframe);
      }
    } catch (error) {
      console.error("Failed to load state from localStorage", error);
    }
    setIsDataLoaded(true);
  }, []);

  // Save data to local storage for anonymous users
  const saveLocalData = useCallback(() => {
    if (isDataLoaded && !user) {
      try {
        const stateToSave = JSON.stringify({ conservatism, history, theme, chartTheme, selectedPair, selectedTimeframe });
        localStorage.setItem(LOCAL_STORAGE_KEY, stateToSave);
      } catch (error) {
        console.error("Failed to save state to localStorage", error);
      }
    }
  }, [conservatism, history, isDataLoaded, user, theme, chartTheme, selectedPair, selectedTimeframe]);

  useEffect(() => {
    saveLocalData();
  }, [saveLocalData]);


  // Auth state listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
      setIsDataLoaded(false); 
      if (!currentUser) {
        loadLocalData();
      }
    });
    return () => unsubscribe();
  }, [loadLocalData]);
  
  // Firestore data sync for logged-in users
  useEffect(() => {
    if (user && !isDataLoaded) {
      const settingsDocRef = doc(db, 'users', user.uid);
      const unsubscribeSettings = onSnapshot(settingsDocRef, (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (data.conservatism) setConservatismState(data.conservatism);
          if (data.theme) setThemeState(data.theme);
          if (data.chartTheme) setChartThemeState(data.chartTheme);
          else setChartThemeState(defaultChartTheme);
          if (data.selectedPair) setSelectedPairState(data.selectedPair);
          if (data.selectedTimeframe) setSelectedTimeframeState(data.selectedTimeframe);
        }
        setIsDataLoaded(true);
      });

      const historyCollRef = collection(db, 'users', user.uid, 'history');
      const q = query(historyCollRef, orderBy('timestamp', 'desc'), limit(100));
      const unsubscribeHistory = onSnapshot(q, (querySnapshot) => {
        const newHistory: AnalysisResult[] = [];
        querySnapshot.forEach((doc) => {
          newHistory.push({ id: doc.id, ...doc.data() } as AnalysisResult);
        });
        setHistory(newHistory);
      });

      return () => {
        unsubscribeSettings();
        unsubscribeHistory();
      };
    }
  }, [user, isDataLoaded]);

  const setConservatism = async (level: ConservatismLevel) => {
    setConservatismState(level);
    if (user) {
      const userDocRef = doc(db, 'users', user.uid);
      await setDoc(userDocRef, { conservatism: level }, { merge: true });
    }
  };

  const setTheme = async (newTheme: Theme) => {
    setThemeState(newTheme);
    if (user) {
      const userDocRef = doc(db, 'users', user.uid);
      await setDoc(userDocRef, { theme: newTheme }, { merge: true });
    }
  };

  const setChartTheme = async (newChartTheme: ChartTheme) => {
    setChartThemeState(newChartTheme);
    if (user) {
      const userDocRef = doc(db, 'users', user.uid);
      await setDoc(userDocRef, { chartTheme: newChartTheme }, { merge: true });
    }
  };
  
  const setSelectedPair = async (pair: string) => {
    setSelectedPairState(pair);
    if (user) {
      const userDocRef = doc(db, 'users', user.uid);
      await setDoc(userDocRef, { selectedPair: pair }, { merge: true });
    }
  };
  
  const setSelectedTimeframe = async (timeframe: Timeframe) => {
    setSelectedTimeframeState(timeframe);
    if (user) {
      const userDocRef = doc(db, 'users', user.uid);
      await setDoc(userDocRef, { selectedTimeframe: timeframe }, { merge: true });
    }
  };

  const resetChartTheme = () => {
    setChartTheme(defaultChartTheme);
  };

  const addToHistory = async (result: Omit<AnalysisResult, 'id' | 'timestamp'>) => {
    const id = new Date().toISOString() + Math.random();
    const timestamp = Date.now();
    const newResult: AnalysisResult = { ...result, id, timestamp };
    
    setHistory(prev => [newResult, ...prev]);

    if (user) {
      const historyDocRef = doc(db, 'users', user.uid, 'history', id);
      const dataToSave: any = { ...result, timestamp };
      if (dataToSave.signal === undefined) {
        delete dataToSave.signal;
      }
      await setDoc(historyDocRef, dataToSave);
    }
  };

  const clearHistory = async () => {
    setHistory([]);
    if (user) {
      const historyCollRef = collection(db, 'users', user.uid, 'history');
      const querySnapshot = await getDocs(historyCollRef);
      const batch = writeBatch(db);
      querySnapshot.forEach((doc) => {
          batch.delete(doc.ref);
      });
      await batch.commit();
    }
  };

  return (
    <AppContext.Provider value={{ 
        user, 
        authLoading, 
        signInWithGoogle, 
        signOutUser, 
        signUpWithEmail, 
        signInWithEmail, 
        conservatism, 
        setConservatism, 
        history, 
        addToHistory, 
        clearHistory,
        theme,
        setTheme,
        chartTheme,
        setChartTheme,
        resetChartTheme,
        selectedPair,
        setSelectedPair,
        selectedTimeframe,
        setSelectedTimeframe
      }}>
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
