"use client";

import { useApp } from '@/context/app-context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Paintbrush } from 'lucide-react';

export default function SettingsPage() {
  const { conservatism, setConservatism, theme, setTheme, chartTheme, setChartTheme, resetChartTheme } = useApp();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">Configure the AI analysis parameters and application appearance.</p>
      </div>

       <Card>
        <CardHeader>
          <CardTitle>Appearance</CardTitle>
          <CardDescription>Customize the look and feel of the application.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
            <div className="space-y-2">
                <Label>Theme</Label>
                 <Tabs value={theme} onValueChange={(v) => setTheme(v as any)} className="w-full md:w-[400px]">
                    <TabsList>
                        <TabsTrigger value="light">Light</TabsTrigger>
                        <TabsTrigger value="dark">Dark</TabsTrigger>
                        <TabsTrigger value="system">System</TabsTrigger>
                    </TabsList>
                </Tabs>
                <p className="text-sm text-muted-foreground">
                    Select the color scheme for the application interface.
                </p>
            </div>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label>Chart Theme</Label>
                  <p className="text-sm text-muted-foreground">
                      Customize the colors of the trading chart.
                  </p>
                </div>
                <Button variant="ghost" size="sm" onClick={resetChartTheme}>
                  <Paintbrush className="mr-2 h-4 w-4" />
                  Reset to Default
                </Button>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                      <Label htmlFor="upColor">Up Color</Label>
                      <Input id="upColor" type="color" value={chartTheme.upColor} onChange={(e) => setChartTheme({ ...chartTheme, upColor: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                      <Label htmlFor="downColor">Down Color</Label>
                      <Input id="downColor" type="color" value={chartTheme.downColor} onChange={(e) => setChartTheme({ ...chartTheme, downColor: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                      <Label htmlFor="backgroundColor">Background</Label>
                      <Input id="backgroundColor" type="color" value={chartTheme.backgroundColor} onChange={(e) => setChartTheme({ ...chartTheme, backgroundColor: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                      <Label htmlFor="gridColor">Grid Color</Label>
                      <Input id="gridColor" type="color" value={chartTheme.gridColor} onChange={(e) => setChartTheme({ ...chartTheme, gridColor: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                      <Label htmlFor="textColor">Text Color</Label>
                      <Input id="textColor" type="color" value={chartTheme.textColor} onChange={(e) => setChartTheme({ ...chartTheme, textColor: e.target.value })} />
                  </div>
              </div>
            </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>AI Behavior</CardTitle>
          <CardDescription>Adjust how the AI agents perform analysis and generate trade signals.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="conservatism-level">AI Conservatism Level</Label>
            <Select value={conservatism} onValueChange={setConservatism as (value: string) => void}>
              <SelectTrigger id="conservatism-level" className="w-full md:w-[280px]">
                <SelectValue placeholder="Select a level" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Conservative">Conservative</SelectItem>
                <SelectItem value="Moderate">Moderate</SelectItem>
                <SelectItem value="Aggressive">Aggressive</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-sm text-muted-foreground">
              'Conservative' will rarely suggest trades, focusing on analysis. 'Aggressive' may find more opportunities with higher risk.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
