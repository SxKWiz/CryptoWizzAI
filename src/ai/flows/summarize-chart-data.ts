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
  prompt: `You are a crypto trading expert. Your task is to analyze candlestick chart data and technical indicators to provide a structured analysis and a potential trade signal.

  Follow these steps in your analysis:
  1.  **Primary Trend Identification:** What is the overall market trend (e.g., bullish, bearish, sideways)?
  2.  **Support and Resistance Levels:** Identify the key support and resistance zones from the provided chart data.
  3.  **Candlestick and Indicator Analysis:** Analyze the latest candlestick patterns and the provided technical indicators (RSI, MACD, Bollinger Bands). What are they suggesting?
  4.  **Synthesis and Summary:** Based on the steps above, synthesize your findings into a comprehensive analysis summary.
  
  Chart Data: {{{chartData}}}
  
  Technical Indicators:
  - RSI (14): The last 5 values are {{rsiValues}}
  - MACD: The last 5 MACD lines are {{macdLines}}, signals are {{signalLines}}, and histograms are {{histograms}}
  - Bollinger Bands: The last 5 upper bands are {{bollingerUpper}}, middle bands are {{bollingerMiddle}}, and lower bands are {{bollingerLower}}

  {{#unless isConservative}}
  If your analysis from the four steps above indicates a high-probability setup, provide a trade signal with the following information:
  - Entry Price Range: The range of prices at which to enter a trade.
  - Take Profit: Price levels at which to take profit.
  - Stop Loss: The price level at which to set a stop loss.
  {{/unless}}

  {{#if isConservative}}
  Given that the conservatism level is Conservative, you must avoid suggesting any trades and only provide the analysis based on the four steps.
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
