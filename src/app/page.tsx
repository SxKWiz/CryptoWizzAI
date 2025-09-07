"use client";

import { useRef, useState } from 'react';
import { Bot, BrainCircuit, Loader2, Sparkles, BotMessageSquare, Users } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useApp } from '@/context/app-context';
import { summarizeChartData, SummarizeChartDataOutput } from '@/ai/flows/summarize-chart-data';
import { multiAgentAnalysisForConsensus, MultiAgentAnalysisForConsensusOutput } from '@/ai/flows/multi-agent-analysis-for-consensus';
import CryptoChart, { CryptoChartRef, Timeframe } from '@/components/crypto-chart';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

type AnalysisMode = 'single' | 'multi';

// Combined type for analysis results
type AnalysisResult = (SummarizeChartDataOutput & { consensusAnalysis?: never, consensusTradeSignal?: never, agentAnalyses?: never }) | (MultiAgentAnalysisForConsensusOutput & { analysisSummary?: never, tradeSignal?: never });

const tradingPairs = ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'BNBUSDT', 'XRPUSDT'];
const timeframes: {value: Timeframe, label: string}[] = [
  { value: '15m', label: '15 Minutes' },
  { value: '1h', label: '1 Hour' },
  { value: '4h', label: '4 Hours' },
  { value: '1d', label: '1 Day' },
  { value: '1w', label: '1 Week' },
];

export default function Home() {
  const chartRef = useRef<CryptoChartRef>(null);
  const { conservatism, chartTheme, addToHistory } = useApp();
  const { toast } = useToast();

  const [selectedPair, setSelectedPair] = useState('BTCUSDT');
  const [selectedTimeframe, setSelectedTimeframe] = useState<Timeframe>('1d');
  const [mode, setMode] = useState<AnalysisMode>('single');
  const [agentCount, setAgentCount] = useState(3);
  const [isLoading, setIsLoading] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);

  const handleAnalysis = async () => {
    if (!chartRef.current) return;
    
    setIsLoading(true);
    setAnalysisResult(null);

    const chartData = chartRef.current.getChartData();
    const chartDataString = JSON.stringify(chartData);

    try {
      if (mode === 'single') {
        const result = await summarizeChartData({
          chartData: chartDataString,
          conservatismLevel: conservatism,
        });
        setAnalysisResult(result);
        addToHistory({
          mode: 'Single-Agent',
          analysis: result.analysisSummary,
          signal: result.tradeSignal ? {
            entry: result.tradeSignal.entryPriceRange,
            takeProfit: result.tradeSignal.takeProfit,
            stopLoss: result.tradeSignal.stopLoss,
          } : undefined
        });
      } else {
        const result = await multiAgentAnalysisForConsensus({
          chartData: chartDataString,
          conservatismLevel: conservatism,
          agentCount: agentCount,
        });
        setAnalysisResult(result);
        addToHistory({
          mode: 'Multi-Agent',
          analysis: result.consensusAnalysis,
          signal: result.consensusTradeSignal ? {
            entry: result.consensusTradeSignal.entryPriceRange,
            takeProfit: result.consensusTradeSignal.takeProfit,
            stopLoss: result.consensusTradeSignal.stopLoss,
          } : undefined
        });
      }
    } catch (error) {
      console.error("AI Analysis failed:", error);
      toast({
        variant: "destructive",
        title: "Analysis Failed",
        description: "There was an error while performing the AI analysis. Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const renderSignal = (signal: any) => {
    if (!signal) {
      return (
        <p className="text-muted-foreground">No trade signal provided. This may be due to the current market conditions or the selected conservatism level.</p>
      );
    }
    return (
      <div className="space-y-4 text-sm">
        <div>
          <h4 className="font-semibold text-foreground">Entry Price Range</h4>
          <p className="text-muted-foreground">{signal.entryPriceRange}</p>
        </div>
        <div>
          <h4 className="font-semibold text-foreground">Take Profit Levels</h4>
          <ul className="list-disc pl-5 text-muted-foreground">
            {signal.takeProfit.map((tp: string, index: number) => <li key={index}>{tp}</li>)}
          </ul>
        </div>
        <div>
          <h4 className="font-semibold text-foreground">Stop Loss</h4>
          <p className="text-muted-foreground">{signal.stopLoss}</p>
        </div>
      </div>
    );
  };
  
  const analysisSummary = analysisResult ? (analysisResult.analysisSummary || analysisResult.consensusAnalysis) : '';
  const tradeSignal = analysisResult ? (analysisResult.tradeSignal || analysisResult.consensusTradeSignal) : undefined;


  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{selectedPair} Chart</CardTitle>
          <CardDescription>Candlestick chart for {selectedPair}. Use the controls below to run AI analysis.</CardDescription>
        </CardHeader>
        <CardContent>
          <CryptoChart 
            ref={chartRef} 
            symbol={selectedPair} 
            timeframe={selectedTimeframe} 
            chartTheme={chartTheme}
            key={`${selectedPair}-${selectedTimeframe}-${JSON.stringify(chartTheme)}`} 
          />
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-1">
          <CardHeader>
            <CardTitle>Analysis Control</CardTitle>
            <CardDescription>Select pair, timeframe, mode, and run the AI.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
                <Label htmlFor="trading-pair">Trading Pair</Label>
                <Select value={selectedPair} onValueChange={setSelectedPair}>
                  <SelectTrigger id="trading-pair">
                    <SelectValue placeholder="Select pair" />
                  </SelectTrigger>
                  <SelectContent>
                    {tradingPairs.map(pair => (
                      <SelectItem key={pair} value={pair}>{pair}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
            </div>
             <div className="space-y-2">
                <Label htmlFor="timeframe">Timeframe</Label>
                <Select value={selectedTimeframe} onValueChange={(v) => setSelectedTimeframe(v as Timeframe)}>
                  <SelectTrigger id="timeframe">
                    <SelectValue placeholder="Select timeframe" />
                  </SelectTrigger>
                  <SelectContent>
                    {timeframes.map(tf => (
                        <SelectItem key={tf.value} value={tf.value}>{tf.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
            </div>
            <Tabs value={mode} onValueChange={(v) => setMode(v as AnalysisMode)}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="single"><Bot className="mr-2 h-4 w-4" />Single-Agent</TabsTrigger>
                <TabsTrigger value="multi"><BrainCircuit className="mr-2 h-4 w-4" />Multi-Agent</TabsTrigger>
              </TabsList>
            </Tabs>

            {mode === 'multi' && (
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <Label htmlFor="agent-count">Number of Agents</Label>
                   <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <span className="font-bold">{agentCount}</span>
                  </div>
                </div>
                <Slider 
                  id="agent-count"
                  min={2} 
                  max={5} 
                  step={1} 
                  value={[agentCount]} 
                  onValueChange={(value) => setAgentCount(value[0])}
                />
              </div>
            )}
            
            <Button onClick={handleAnalysis} disabled={isLoading} className="w-full bg-accent text-accent-foreground hover:bg-accent/90">
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Analyzing...
                </>
              ) : (
                 <>
                  <Sparkles className="mr-2 h-4 w-4" />
                  Analyze Chart
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        <div className="md:col-span-2 space-y-6">
          {isLoading && (
            <Card>
                <CardHeader>
                    <CardTitle>Generating Analysis...</CardTitle>
                </CardHeader>
                <CardContent className="flex items-center justify-center py-12">
                    <Loader2 className="h-12 w-12 animate-spin text-primary" />
                </CardContent>
            </Card>
          )}
          
          {analysisResult && !isLoading && (
            <>
              {analysisResult.agentAnalyses && analysisResult.agentAnalyses.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Individual Agent Analyses</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Accordion type="single" collapsible className="w-full">
                      {analysisResult.agentAnalyses.map((agentAnalysis, index) => (
                        <AccordionItem value={`agent-${index}`} key={index}>
                          <AccordionTrigger>Agent {index + 1} Analysis</AccordionTrigger>
                          <AccordionContent>
                             <div className="grid md:grid-cols-2 gap-6 pt-2 pb-4">
                                <div>
                                    <h3 className="font-semibold mb-2">Analysis Summary</h3>
                                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">{agentAnalysis.analysisSummary}</p>
                                </div>
                                <div>
                                    <h3 className="font-semibold mb-2">Trade Signal</h3>
                                    {renderSignal(agentAnalysis.tradeSignal)}
                                </div>
                            </div>
                          </AccordionContent>
                        </AccordionItem>
                      ))}
                    </Accordion>
                  </CardContent>
                </Card>
              )}
              <Card>
                <CardHeader>
                  <CardTitle>
                    {mode === 'multi' ? 'Consensus Analysis Summary' : 'AI Analysis Summary'}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground whitespace-pre-wrap">{analysisSummary}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>
                     {mode === 'multi' ? 'Consensus Trade Signal' : 'Trade Signal'}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {renderSignal(tradeSignal)}
                </CardContent>
              </Card>
            </>
          )}

          {!analysisResult && !isLoading && (
             <Card className="flex flex-col items-center justify-center text-center h-full min-h-[300px]">
                <CardContent>
                    <div className="p-6">
                        <BotMessageSquare className="w-16 h-16 mx-auto text-muted-foreground" />
                        <h3 className="mt-4 text-lg font-semibold">Ready for Analysis</h3>
                        <p className="mt-2 text-sm text-muted-foreground">Select an analysis mode and click "Analyze Chart" to get started.</p>
                    </div>
                </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
