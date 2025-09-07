import { RSI, MACD, BollingerBands } from 'technicalindicators';
import { CandlestickData, Time } from 'lightweight-charts';

export interface IndicatorData {
    rsi: number[];
    macd: {
        macd: number[];
        signal: number[];
        histogram: number[];
    };
    bollingerBands: {
        upper: number[];
        middle: number[];
        lower: number[];
    };
}

export function calculateIndicators(data: CandlestickData<Time>[]): IndicatorData {
    const closePrices = data.map(d => d.close);

    // RSI
    const rsi = RSI.calculate({ values: closePrices, period: 14 });

    // MACD
    const macdInput = {
        values: closePrices,
        fastPeriod: 12,
        slowPeriod: 26,
        signalPeriod: 9,
        SimpleMAOscillator: false,
        SimpleMASignal: false
    };
    const macdResult = MACD.calculate(macdInput);
    const macd = {
        macd: macdResult.map(r => r.MACD),
        signal: macdResult.map(r => r.signal),
        histogram: macdResult.map(r => r.histogram)
    };

    // Bollinger Bands
    const bbInput = {
        period: 20,
        values: closePrices,
        stdDev: 2
    };
    const bbResult = BollingerBands.calculate(bbInput);
    const bollingerBands = {
        upper: bbResult.map(r => r.upper),
        middle: bbResult.map(r => r.middle),
        lower: bbResult.map(r => r.lower)
    };
    
    return { rsi, macd, bollingerBands };
}
