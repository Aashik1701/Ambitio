import './globals.css';
export const metadata = { title: 'Ops Desk for Ambitio', description: 'Four small tools for marketing, sales, HR and finance.' };
export const viewport = { width: 'device-width', initialScale: 1, themeColor: [{ media: '(prefers-color-scheme: light)', color: '#f6f4ef' }, { media: '(prefers-color-scheme: dark)', color: '#121512' }] };
const THEME_JS = "try{var t=localStorage.getItem('ops-theme');if(t)document.documentElement.setAttribute('data-theme',t)}catch(e){}";
export default function RootLayout({ children }) {
  return (<html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: THEME_JS }} /></head><body>{children}</body></html>);
}
