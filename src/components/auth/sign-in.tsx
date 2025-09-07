
"use client";

import { useApp } from "@/context/app-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BotMessageSquare } from "lucide-react";

export function SignIn() {
    const { signInWithGoogle, authLoading } = useApp();

    return (
        <div className="flex items-center justify-center min-h-[calc(100vh-10rem)]">
            <Card className="w-full max-w-md">
                <CardHeader className="text-center">
                    <BotMessageSquare className="mx-auto h-12 w-12 text-primary mb-4" />
                    <CardTitle>Welcome to CryptoAI Charts</CardTitle>
                    <CardDescription>
                        Sign in to save your analysis history and preferences across devices.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Button
                        className="w-full"
                        onClick={signInWithGoogle}
                        disabled={authLoading}
                    >
                         <svg className="mr-2 h-4 w-4" aria-hidden="true" focusable="false" data-prefix="fab" data-icon="google" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 488 512"><path fill="currentColor" d="M488 261.8C488 403.3 391.1 504 248 504 110.8 504 0 393.2 0 256S110.8 8 248 8c66.8 0 126 23.4 172.9 61.9l-76.2 64.5C308 95.6 280.2 83 248 83c-84.3 0-152.3 67.8-152.3 151.4s68 151.4 152.3 151.4c92.2 0 131.3-64.4 135.2-97.7H248v-65.4h236.1c2.3 12.7 3.9 26.9 3.9 41.4z"></path></svg>
                        Sign in with Google
                    </Button>
                     <p className="text-xs text-center text-muted-foreground mt-4">
                        Continue as a guest to use the app without saving data to the cloud. Your history will be stored locally.
                    </p>
                </CardContent>
            </Card>
        </div>
    );
}
