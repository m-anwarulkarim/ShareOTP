import { useEffect, useState } from 'react';

export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'shareotp_theme';

export function useTheme(): { theme: Theme; toggleTheme: () => void } {
	const [theme, setTheme] = useState<Theme>(() => {
		try {
			return localStorage.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light';
		} catch {
			return 'light';
		}
	});

	useEffect(() => {
		const root = document.documentElement;
		if (theme === 'dark') {
			root.classList.add('dark');
		} else {
			root.classList.remove('dark');
		}
		try {
			localStorage.setItem(STORAGE_KEY, theme);
		} catch {
			// ignore storage errors
		}
	}, [theme]);

	const toggleTheme = (): void => {
		setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
	};

	return { theme, toggleTheme };
}
