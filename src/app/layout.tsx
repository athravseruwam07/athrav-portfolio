import type { Metadata } from 'next';
import './globals.css';

const title = 'Athrav Seruwam — Mechatronics Engineering @ University of Waterloo';
const description =
  'Building at the intersection of software and robotics. Experience and projects by Athrav Seruwam.';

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
      { url: '/favicon.ico?v=as1', type: 'image/x-icon', sizes: '16x16 32x32 48x48 64x64' },
      { url: '/favicon-32.png', type: 'image/png', sizes: '32x32' },
      { url: '/favicon.svg?v=as1', type: 'image/svg+xml', sizes: 'any' },
    ],
    apple: [{ url: '/apple-touch-icon.png', type: 'image/png', sizes: '180x180' }],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
