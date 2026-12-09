import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider } from '@/context/AuthContext';
import { ThemeProvider, useTheme } from '@/lib/theme';
import { AppRoutes } from '@/routes/AppRoutes';

function AppShell(): JSX.Element {
	const { theme } = useTheme();
	return (
		<BrowserRouter>
			<Toaster theme={theme} position="bottom-right" closeButton />
			<AppRoutes />
		</BrowserRouter>
	);
}

export default function App(): JSX.Element {
	return (
		<ThemeProvider>
			<AuthProvider>
				<AppShell />
			</AuthProvider>
		</ThemeProvider>
	);
}
