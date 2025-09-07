"use client";

import { createChart, ColorType, IChartApi, ISeriesApi, CandlestickData, Time } from 'lightweight-charts';
import React, { useEffect, useRef, forwardRef, useImperativeHandle } from 'react';

// Sample data for demonstration
const generateSampleData = (count: number): CandlestickData<Time>[] => {
  const data: CandlestickData<Time>[] = [];
  let time = new Date();
  time.setHours(0, 0, 0, 0);
  let price = 100;

  for (let i = 0; i < count; i++) {
    const open = price;
    const close = open + (Math.random() - 0.5) * 10;
    const high = Math.max(open, close) + Math.random() * 5;
    const low = Math.min(open, close) - Math.random() * 5;

    data.push({
      time: time.getTime() / 1000 as Time,
      open,
      high,
      low,
      close,
    });
    
    price = close;
    time.setDate(time.getDate() + 1);
  }
  return data.sort((a,b) => (a.time as number) - (b.time as number));
};

const initialData = generateSampleData(120);

export interface CryptoChartRef {
  getChartData: () => CandlestickData<Time>[];
}

const CryptoChart = forwardRef<CryptoChartRef, {}>((props, ref) => {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candlestickSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const dataRef = useRef<CandlestickData<Time>[]>(initialData);

  useImperativeHandle(ref, () => ({
    getChartData: () => dataRef.current
  }));

  useEffect(() => {
    if (!chartContainerRef.current) return;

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

    candlestickSeriesRef.current.setData(dataRef.current);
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
  }, []);

  return <div ref={chartContainerRef} className="w-full h-[400px] rounded-md overflow-hidden" />;
});

CryptoChart.displayName = 'CryptoChart';
export default CryptoChart;
