import type { Metadata } from 'next';
import './globals.css';

const title = 'Athrav Seruwam — Mechatronics Engineering @ University of Waterloo';
const description =
  'Building at the intersection of software and robotics. Experience and projects by Athrav Seruwam.';

const favicon = '/logos/as.png?v=20260513';
const faviconIco = '/favicon.ico?v=20260513';

export const metadata: Metadata = {
  title,
  description,
  metadataBase: new URL('https://athravseruwam.com'),
  openGraph: {
    title,
    description,
    type: 'website',
    url: 'https://athravseruwam.com',
  },
  icons: {
    icon: [
      { url: favicon, type: 'image/png', sizes: '1254x1254' },
      { url: faviconIco, type: 'image/x-icon', sizes: '16x16 32x32 48x48 64x64' },
    ],
    shortcut: [{ url: faviconIco, type: 'image/x-icon', sizes: '16x16 32x32 48x48 64x64' }],
    apple: [{ url: favicon, type: 'image/png', sizes: '1254x1254' }],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
