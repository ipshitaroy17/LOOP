import { Suspense } from 'react';
import type { Metadata } from 'next';
import { spaceGrotesk, dmSans, lora } from '@/fonts';
import AppShell from '@/components/layout/AppShell';
import OfflineBanner from '@/components/ui/OfflineBanner';
import FloatingCoach from '@/components/coach/FloatingCoach';
import './globals.css';

export const metadata: Metadata = {
  title: 'Knots — Crochet that finally makes sense',
  description:
    'Knots is a crochet learning and project management platform with connected video tutorials, written patterns, progress tracking, and an AI crochet tutor.',
  openGraph: {
    title: 'Knots — Crochet that finally makes sense',
    description:
      'One workspace where the tutorial video, written pattern, progress tracking, and AI tutor all know which stitch you are on.',
    siteName: 'Knots',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Knots — Crochet that finally makes sense',
    description:
      'Discover crochet projects, follow synchronized video & written patterns, manage your stash, and ask the AI tutor.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`h-full ${spaceGrotesk.variable} ${dmSans.variable} ${lora.variable}`}
    >
      <body className="min-h-full flex flex-col font-body bg-cream text-ink">
        <Suspense fallback={null}>
          <OfflineBanner />
        </Suspense>
        <Suspense fallback={children}>
          <AppShell>{children}</AppShell>
        </Suspense>
        <Suspense fallback={null}>
          <FloatingCoach />
        </Suspense>
      </body>
    </html>
  );
}
