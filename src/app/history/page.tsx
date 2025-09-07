"use client";

import { useApp, AnalysisResult } from '@/context/app-context';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Trash2, History as HistoryIcon } from 'lucide-react';
import Link from 'next/link';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

export default function HistoryPage() {
  const { history, clearHistory } = useApp();

  const renderSignal = (signal: AnalysisResult['signal']) => {
    if (!signal) {
      return (
        <p className="text-sm text-muted-foreground">No trade signal was provided for this analysis.</p>
      );
    }
    return (
      <div className="space-y-3 text-sm">
        <div>
          <h4 className="font-semibold text-foreground">Entry Price Range</h4>
          <p className="text-muted-foreground">{signal.entry}</p>
        </div>
        <div>
          <h4 className="font-semibold text-foreground">Take Profit Levels</h4>
          <ul className="list-disc pl-5 text-muted-foreground">
            {signal.takeProfit.map((tp, index) => <li key={index}>{tp}</li>)}
          </ul>
        </div>
        <div>
          <h4 className="font-semibold text-foreground">Stop Loss</h4>
          <p className="text-muted-foreground">{signal.stopLoss}</p>
        </div>
      </div>
    );
  };
  
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Analysis History</h1>
          <p className="text-muted-foreground">Review your past AI-powered chart analyses.</p>
        </div>
        {history.length > 0 && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" size="sm"><Trash2 className="mr-2 h-4 w-4" /> Clear History</Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                <AlertDialogDescription>
                  This action cannot be undone. This will permanently delete all your analysis history.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={clearHistory}>Continue</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>
      
      {history.length === 0 ? (
        <Card className="flex flex-col items-center justify-center text-center py-20">
            <CardContent>
                <HistoryIcon className="w-16 h-16 mx-auto text-muted-foreground" />
                <h3 className="mt-4 text-lg font-semibold">No History Yet</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                    Your analysis results will appear here after you run an analysis on the main page.
                </p>
                <Button asChild className="mt-4">
                  <Link href="/">Run First Analysis</Link>
                </Button>
            </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Accordion type="single" collapsible className="w-full">
              {history.map((item) => (
                <AccordionItem value={item.id} key={item.id} className="px-6">
                  <AccordionTrigger>
                    <div className="flex items-center gap-4 text-left flex-1">
                      <div className="flex-grow">
                        <div className="flex items-center gap-2">
                          <Badge variant={item.mode === 'Multi-Agent' ? 'default' : 'secondary'}>{item.mode}</Badge>
                          <span className="text-sm text-muted-foreground">
                            {new Date(item.timestamp).toLocaleString()}
                          </span>
                        </div>
                        <p className="font-medium mt-1 truncate">{item.analysis.split('\n')[0]}</p>
                      </div>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="grid md:grid-cols-2 gap-6 pt-2 pb-4">
                        <div>
                            <h3 className="font-semibold mb-2">Analysis Summary</h3>
                            <p className="text-sm text-muted-foreground whitespace-pre-wrap">{item.analysis}</p>
                        </div>
                        <div>
                            <h3 className="font-semibold mb-2">Trade Signal</h3>
                            {renderSignal(item.signal)}
                        </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
