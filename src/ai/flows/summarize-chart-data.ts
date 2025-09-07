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

const ChartPatternSchema = z.object({
    name: z.string().describe('e.g., "Bullish Flag", "Head and Shoulders", "Double Bottom"'),
    confidence: z.number().min(0).max(1).describe('The confidence level of the pattern identification from 0 to 1.'),
    description: z.string().describe('A brief description of the pattern and its location on the chart.'),
});

const recognizeChartPatternsTool = ai.defineTool({
    name: 'recognizeChartPatterns',
    description: 'Analyzes candlestick data to identify classic technical analysis chart patterns.',
    inputSchema: z.object({
        chartData: z.string().describe('Chart data represented as a stringified array of candlestick data points.'),
        rsiValues: z.string(),
        macdLines: z.string(),
        signalLines: z.string(),
        histograms: z.string(),
        bollingerUpper: z.string(),
        bollingerMiddle: z.string(),
        bollingerLower: z.string(),
    }),
    outputSchema: z.object({
        patterns: z.array(ChartPatternSchema).describe('An array of identified chart patterns.'),
    }),
}, async (input) => {
    const { output } = await recognizeChartPatternsPrompt(input);
    return output!;
});


const recognizeChartPatternsPrompt = ai.definePrompt({
    name: 'recognizeChartPatternsPrompt',
    input: { schema: z.any() },
    output: { schema: z.object({ patterns: z.array(ChartPatternSchema) }) },
    prompt: `You are an expert technical analyst. Your sole job is to identify classic chart patterns from the provided candlestick data and technical indicators.

    Analyze the data and identify any of the following patterns:
    - Flags and Pennants (Bullish/Bearish)
    - Head and Shoulders (Standard/Inverse)
    - Double/Triple Tops and Bottoms
    - Wedges (Rising/Falling)
    - Triangles (Ascending/Descending/Symmetrical)
    - Channels (Ascending/Descending)
    - Cup and Handle

    For each pattern you identify, provide its name, a confidence score from 0 (uncertain) to 1 (very confident), and a brief description. If you do not identify any significant patterns, return an empty array.

    Chart Data: {{{chartData}}}

    Technical Indicators:
    - RSI (14): The last 5 values are {{rsiValues}}
    - MACD: The last 5 MACD lines are {{macdLines}}, signals are {{signalLines}}, and histograms are {{histograms}}
    - Bollinger Bands: The last 5 upper bands are {{bollingerUpper}}, middle bands are {{bollingerMiddle}}, and lower bands are {{bollingerLower}}
    `,
});


const summarizeChartDataPrompt = ai.definePrompt({
  name: 'summarizeChartDataPrompt',
  input: {schema: z.object({
    chartData: SummarizeChartDataInputSchema.shape.chartData,
    isConservative: z.boolean(),
    recognizedPatterns: z.array(ChartPatternSchema).describe('An array of pre-identified chart patterns.'),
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
2.  **Support and Resistance Levels:** Identify key support and resistance zones. Use both horizontal price levels from the chart and insights from the Volume Profile data if provided. High Volume Nodes (HVNs) indicate strong support/resistance, while Low Volume Nodes (LVNs) suggest price could move quickly through them.
3.  **Pattern and Indicator Analysis:** Analyze the provided chart patterns and technical indicators. How do the identified patterns (if any) influence the potential price action? What are the indicators suggesting?
4.  **Risk Identification (Risk-First Mandate):** Before any other conclusion, identify potential risks. What are the bearish signals? What could make this trade fail? Is the RSI overbought or oversold? Is there a bearish/bullish divergence?
5.  **Market Psychology / Second-Level Thinking:** What are other traders likely thinking? For example, if the RSI is overbought, how might this trigger automated sell orders or attract bearish traders? Is there a "bull trap" or "bear trap" scenario developing?
6.  **Synthesis and Summary:** Based on the steps above, synthesize your findings into a comprehensive analysis summary, starting with the identified risks.

Here is an example of a high-quality analysis. Use this as a guide for your own response:
---
EXAMPLE:
Analysis Summary: "The daily chart shows a clear bullish trend, however, the price is currently consolidating and forming a bull flag pattern after a strong upward move. The key support level is at $50,000, which aligns with the previous breakout point. Resistance is found at the recent high of $53,000. The RSI is at 60, indicating healthy bullish momentum without being overbought. The MACD histogram is ticking down, suggesting the consolidation phase, but the MACD line remains above the signal line. From a psychological perspective, many traders will be watching this flag for a breakout, and stop-loss orders are likely clustered below the $50,000 support, which could be a target for a stop-loss hunt. A breakout above the flag's upper trendline would confirm a continuation of the uptrend."
Trade Signal:
- Entry Price Range: "$51,500 - $52,000 (Enter on a confirmed breakout above the bull flag)"
- Take Profit: ["$55,000 (Primary Target)", "$58,000 (Secondary Target)"]
- Stop Loss: "$49,500 (Below the recent swing low and support level)"
---

Now, perform your own analysis on the data provided below.

Chart Data: {{{chartData}}}

Recognized Patterns:
{{#if recognizedPatterns.length}}
    {{#each recognizedPatterns}}
    - {{this.name}} (Confidence: {{this.confidence}}): {{this.description}}
    {{/each}}
{{else}}
    - No significant patterns were automatically identified.
{{/if}}

Volume Profile Data:
{{!-- Volume profile data (e.g., High Volume Nodes, Low Volume Nodes, Point of Control) will be added here in a future update. --}}
- No Volume Profile data provided for this analysis.

Technical Indicators:
- RSI (14): The last 5 values are {{rsiValues}}
- MACD: The last 5 MACD lines are {{macdLines}}, signals are {{signalLines}}, and histograms are {{histograms}}
- Bollinger Bands: The last 5 upper bands are {{bollingerUpper}}, middle bands are {{bollingerMiddle}}, and lower bands are {{bollingerLower}}

{{#unless isConservative}}
If your analysis from the five steps above indicates a high-probability setup, provide a trade signal with the following information:
- Entry Price Range: The range of prices at which to enter a trade.
- Take Profit: Price levels at which to take profit.
- Stop Loss: The price level at which to set a stop loss.
{{/unless}}

{{#if isConservative}}
Given that the conservatism level is Conservative, you must avoid suggesting any trades and only provide the analysis based on the five steps.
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

    const formattedIndicators = {
        rsiValues: indicatorData.rsi.slice(-5).join(', '),
        macdLines: indicatorData.macd.macd.slice(-5).join(', '),
        signalLines: indicatorData.macd.signal.slice(-5).join(', '),
        histograms: indicatorData.macd.histogram.slice(-5).join(', '),
        bollingerUpper: indicatorData.bollingerBands.upper.slice(-5).join(', '),
        bollingerMiddle: indicatorData.bollingerBands.middle.slice(-5).join(', '),
        bollingerLower: indicatorData.bollingerBands.lower.slice(-5).join(', '),
    };

    const patternRecognitionResult = await recognizeChartPatternsTool({
        chartData: input.chartData,
        ...formattedIndicators,
    });
    const recognizedPatterns = patternRecognitionResult.patterns;

    const {output} = await summarizeChartDataPrompt({
        chartData: input.chartData,
        isConservative: input.conservatismLevel === 'Conservative',
        recognizedPatterns,
        ...formattedIndicators
    });
    return output!;
  }
);
