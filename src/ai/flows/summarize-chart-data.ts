'use server';

/**
 * @fileOverview Provides a summary analysis and trade signal (entry price range, take profit, and stop loss) from a single AI agent based on the displayed crypto chart.
 *
 * - summarizeChartData - A function that handles the chart data summarization and trade signal generation process.
 * - SummarizeChartDataInput - The input type for the summarizeChartData function.
 * - SummarizeChartDataOutput - The return type for the summarizeChartData function.
 */

import {ai} from '@/ai/genkit';
import { calculateIndicators, IndicatorData } from '@/services/technical-analysis';
import {z} from 'genkit';

const SummarizeChartDataInputSchema = z.object({
  chartData: z
    .string()
    .describe('The candlestick chart data in a suitable format (e.g., JSON string).'),
  conservatismLevel: z
    .enum(['Conservative', 'Moderate', 'Aggressive'])
    .describe('The conservatism level of the AI agent.'),
});
export type SummarizeChartDataInput = z.infer<typeof SummarizeChartDataInputSchema>;

const SummarizeChartDataOutputSchema = z.object({
  analysisSummary: z.string().describe('A summary of the chart data analysis.'),
  tradeSignal: z.object({
    entryPriceRange: z.string().describe('The recommended entry price range.'),
    takeProfit: z.array(z.string()).describe('The recommended take profit levels.'),
    stopLoss: z.string().describe('The recommended stop loss level.'),
  }).optional().describe('Trade signal, omitted if conservatismLevel is Conservative.'),
});
export type SummarizeChartDataOutput = z.infer<typeof SummarizeChartDataOutputSchema>;

export async function summarizeChartData(input: SummarizeChartDataInput): Promise<SummarizeChartDataOutput> {
  return summarizeChartDataFlow(input);
}

const summarizeChartDataPrompt = ai.definePrompt({
  name: 'summarizeChartDataPrompt',
  input: {schema: z.object({
    chartData: SummarizeChartDataInputSchema.shape.chartData,
    isConservative: z.boolean(),
    rsiValues: z.string(),
    macdLines: z.string(),
    signalLines: z.string(),
    histograms: z.string(),
    bollingerUpper: z.string(),
    bollingerMiddle: z.string(),
    bollingerLower: z.string(),
  })},
  output: {schema: SummarizeChartDataOutputSchema},
  prompt: `You are a crypto trading expert analyzing candlestick chart data and technical indicators to provide analysis and trade signals.

  Analyze the following chart data and technical indicators to provide a comprehensive analysis summary. Your summary should synthesize the information from the price action and the indicators.
  
  Chart Data: {{{chartData}}}
  
  Technical Indicators:
  - RSI (14): {{rsiValues}}
  - MACD: The last 5 MACD lines are {{macdLines}}, signals are {{signalLines}}, and histograms are {{histograms}}
  - Bollinger Bands: The last 5 upper bands are {{bollingerUpper}}, middle bands are {{bollingerMiddle}}, and lower bands are {{bollingerLower}}

  {{#unless isConservative}}
  Based on your comprehensive analysis, provide a trade signal with the following information:
  - Entry Price Range: The range of prices at which to enter a trade.
  - Take Profit: Price levels at which to take profit.
  - Stop Loss: The price level at which to set a stop loss.
  {{/unless}}

  {{#if isConservative}}
  Given that the conservatism level is Conservative, you should avoid suggesting any trades and only provide the analysis.
  {{/if}}
  `,
});

const summarizeChartDataFlow = ai.defineFlow(
  {
    name: 'summarizeChartDataFlow',
    inputSchema: SummarizeChartDataInputSchema,
    outputSchema: SummarizeChartDataOutputSchema,
  },
  async input => {
    const parsedChartData = JSON.parse(input.chartData);
    const indicatorData = calculateIndicators(parsedChartData);

    const {output} = await summarizeChartDataPrompt({
        chartData: input.chartData,
        isConservative: input.conservatismLevel === 'Conservative',
        rsiValues: indicatorData.rsi.slice(-5).join(', '),
        macdLines: indicatorData.macd.macd.slice(-5).join(', '),
        signalLines: indicatorData.macd.signal.slice(-5).join(', '),
        histograms: indicatorData.macd.histogram.slice(-5).join(', '),
        bollingerUpper: indicatorData.bollingerBands.upper.slice(-5).join(', '),
        bollingerMiddle: indicatorData.bollingerBands.middle.slice(-5).join(', '),
        bollingerLower: indicatorData.bollingerBands.lower.slice(-5).join(', '),
    });
    return output!;
  }
);
