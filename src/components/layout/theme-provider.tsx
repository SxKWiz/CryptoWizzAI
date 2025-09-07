// Inspired by https://github.com/pacocoursey/next-themes/blob/main/src/index.tsx
"use client";

import { useApp } from "@/context/app-context";
import { useEffect, memo } from "react";

const ThemeProvider = memo(({ children }: { children: React.ReactNode }) => {
    const { theme } = useApp();

    useEffect(() => {
        const d = document.documentElement;
        d.classList.remove('light', 'dark');

        if (theme === 'system') {
            const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
            d.classList.add(systemTheme);
            d.style.colorScheme = systemTheme;
            return;
        }

        d.classList.add(theme);
        d.style.colorScheme = theme;
    }, [theme]);

    return <>{children}</>;
});

ThemeProvider.displayName = 'ThemeProvider';
export { ThemeProvider };
