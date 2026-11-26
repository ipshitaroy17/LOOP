import { Suspense } from 'react';
import type { Metadata } from 'next';
import { spaceGrotesk, dmSans } from '@/fonts';
import AppShell from '@/components/layout/AppShell';
import OfflineBanner from '@/components/ui/OfflineBanner';
import './globals.css';

export const metadata: Metadata = {
  title: 'LOOP — Crochet that finally makes sense',
  description:
    'LOOP is a crochet learning platform with connected learning modes: embedded video, written patterns, guided steps, and an AI tutor.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`h-full ${spaceGrotesk.variable} ${dmSans.variable}`}
    >
      <body className="min-h-full flex flex-col font-body bg-cream text-ink">
        <Suspense fallback={null}>
          <OfflineBanner />
        </Suspense>
        <Suspense fallback={children}>
          <AppShell>{children}</AppShell>
        </Suspense>
      </body>
    </html>
  );
}
