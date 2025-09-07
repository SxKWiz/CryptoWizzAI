"use client";

import { useApp } from '@/context/app-context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function SettingsPage() {
  const { conservatism, setConservatism } = useApp();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">Configure the AI analysis parameters.</p>
      </div>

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
