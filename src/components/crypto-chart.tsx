"use client";

import { createChart, ColorType, IChartApi, ISeriesApi, CandlestickData, Time } from 'lightweight-charts';
import React, { useEffect, useRef, forwardRef, useImperativeHandle, useState } from 'react';

const fetchChartData = async (): Promise<CandlestickData<Time>[]> => {
  try {
    const response = await fetch('https://api.binance.com/api/v3/klines?symbol=BTCUSDT&interval=1d&limit=120');
    if (!response.ok) {
      throw new Error(`Failed to fetch data from Binance API: ${response.statusText}`);
    }
    const data = await response.json();
    
    // Binance API returns an array of arrays. We need to format it for lightweight-charts.
    // [0: open time, 1: open, 2: high, 3: low, 4: close, 5: volume, ...]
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
    // Return empty array on error to avoid crashing
    return [];
  }
};

export interface CryptoChartRef {
  getChartData: () => CandlestickData<Time>[];
}

const CryptoChart = forwardRef<CryptoChartRef, {}>((props, ref) => {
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
      const data = await fetchChartData();
      setChartData(data);
      setIsLoading(false);
    };
    loadData();
  }, []);

  useEffect(() => {
    if (!chartContainerRef.current || chartData.length === 0) return;

    chartRef.current = createChart(chartContainerRef.current, {
      width: chartContainerRef.current.clientWidth,
      height: 400,
      layout: {
        background: { type: ColorType.Solid, color: '#212121' },
        textColor: 'rgba(255, 255, 255, 0.9)',
      },
      grid: {
        vertLines: { color: 'rgba(255, 255, 255, 0.1)' },
        horzLines: { color: 'rgba(255, 255, 255, 0.1)' },
      },
      timeScale: {
        borderColor: 'rgba(255, 255, 255, 0.2)',
      },
      rightPriceScale: {
        borderColor: 'rgba(255, 255, 255, 0.2)',
      },
    });

    candlestickSeriesRef.current = chartRef.current.addCandlestickSeries({
      upColor: '#26a69a',
      downColor: '#ef5350',
      borderDownColor: '#ef5350',
      borderUpColor: '#26a69a',
      wickDownColor: '#ef5350',
      wickUpColor: '#26a69a',
    });

    candlestickSeriesRef.current.setData(chartData);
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
      }
    };
  }, [chartData]);

  if (isLoading) {
    return (
      <div className="w-full h-[400px] rounded-md bg-[#212121] flex items-center justify-center">
        <p className="text-white">Loading Chart Data...</p>
      </div>
    );
  }
  
  if (chartData.length === 0 && !isLoading) {
    return (
       <div className="w-full h-[400px] rounded-md bg-[#212121] flex items-center justify-center">
        <p className="text-white">Could not load chart data. Please try again later.</p>
      </div>
    )
  }

  return <div ref={chartContainerRef} className="w-full h-[400px] rounded-md overflow-hidden" />;
});

CryptoChart.displayName = 'CryptoChart';
export default CryptoChart;
