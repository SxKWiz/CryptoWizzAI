"use client";

import { createChart, ColorType, IChartApi, ISeriesApi, CandlestickData, Time } from 'lightweight-charts';
import React, { useEffect, useRef, forwardRef, useImperativeHandle, useState } from 'react';
import { ChartTheme } from '@/context/app-context';

export type Timeframe = '15m' | '1h' | '4h' | '1d' | '1w';

const fetchChartData = async (symbol: string, interval: Timeframe): Promise<CandlestickData<Time>[]> => {
  try {
    const response = await fetch(`https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=120`);
    if (!response.ok) {
      throw new Error(`Failed to fetch data from Binance API: ${response.statusText}`);
    }
    const data = await response.json();
    
    const formattedData: CandlestickData<Time>[] = data.map((d: any) => ({
      time: (d[0] / 1000) as Time,
      open: parseFloat(d[1]),
      high: parseFloat(d[2]),
      low: parseFloat(d[3]),
      close: parseFloat(d[4]),
    }));
    return formattedData;
  } catch (error) {
    console.error("Error fetching chart data:", error);
    return [];
  }
};

export interface CryptoChartRef {
  getChartData: () => CandlestickData<Time>[];
}

interface CryptoChartProps {
    symbol: string;
    timeframe: Timeframe;
    chartTheme: ChartTheme;
}

const CryptoChart = forwardRef<CryptoChartRef, CryptoChartProps>(({ symbol, timeframe, chartTheme }, ref) => {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candlestickSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const [chartData, setChartData] = useState<CandlestickData<Time>[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useImperativeHandle(ref, () => ({
    getChartData: () => chartData
  }));

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      const data = await fetchChartData(symbol, timeframe);
      setChartData(data);
      setIsLoading(false);
    };
    loadData();
  }, [symbol, timeframe]);

  useEffect(() => {
    if (!chartContainerRef.current || chartData.length === 0) {
        if (chartRef.current) {
            chartRef.current.remove();
            chartRef.current = null;
        }
        return;
    };

    if(chartRef.current && candlestickSeriesRef.current) {
        candlestickSeriesRef.current.setData(chartData);
        chartRef.current.applyOptions({
           layout: {
                background: { type: ColorType.Solid, color: chartTheme.backgroundColor },
                textColor: chartTheme.textColor,
            },
            grid: {
                vertLines: { color: chartTheme.gridColor },
                horzLines: { color: chartTheme.gridColor },
            },
        });
        candlestickSeriesRef.current.applyOptions({
            upColor: chartTheme.upColor,
            downColor: chartTheme.downColor,
            borderDownColor: chartTheme.downColor,
            borderUpColor: chartTheme.upColor,
            wickDownColor: chartTheme.downColor,
            wickUpColor: chartTheme.upColor,
        });

    } else {
        chartRef.current = createChart(chartContainerRef.current, {
            width: chartContainerRef.current.clientWidth,
            height: 400,
            layout: {
                background: { type: ColorType.Solid, color: chartTheme.backgroundColor },
                textColor: chartTheme.textColor,
            },
            grid: {
                vertLines: { color: chartTheme.gridColor },
                horzLines: { color: chartTheme.gridColor },
            },
            timeScale: {
                borderColor: 'rgba(255, 255, 255, 0.2)',
            },
            rightPriceScale: {
                borderColor: 'rgba(255, 255, 255, 0.2)',
            },
        });

        candlestickSeriesRef.current = chartRef.current.addCandlestickSeries({
            upColor: chartTheme.upColor,
            downColor: chartTheme.downColor,
            borderDownColor: chartTheme.downColor,
            borderUpColor: chartTheme.upColor,
            wickDownColor: chartTheme.downColor,
            wickUpColor: chartTheme.upColor,
        });

        candlestickSeriesRef.current.setData(chartData);
    }
    
    chartRef.current.timeScale().fitContent();

    const handleResize = () => {
      if (chartRef.current && chartContainerRef.current) {
        chartRef.current.resize(chartContainerRef.current.clientWidth, 400);
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (chartRef.current) {
        chartRef.current.remove();
        chartRef.current = null;
      }
    };
  }, [chartData, chartTheme]);

  if (isLoading) {
    return (
      <div className="w-full h-[400px] rounded-md bg-card flex items-center justify-center">
        <p className="text-muted-foreground">Loading Chart Data for {symbol}...</p>
      </div>
    );
  }
  
  if (chartData.length === 0 && !isLoading) {
    return (
       <div className="w-full h-[400px] rounded-md bg-card flex items-center justify-center">
        <p className="text-muted-foreground">Could not load chart data for {symbol}. Please try again later.</p>
      </div>
    )
  }

  return <div ref={chartContainerRef} className="w-full h-[400px] rounded-md overflow-hidden" />;
});

CryptoChart.displayName = 'CryptoChart';
export default CryptoChart;
