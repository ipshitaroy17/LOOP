import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
      <div className="c bg-lilac max-w-lg w-full p-10 sm:p-12 text-center flex flex-col items-center gap-4">
        <div
          className="font-display font-bold text-8xl sm:text-9xl leading-none text-ink select-none animate-pulse"
        >
          404
        </div>
        <h1 className="font-display font-bold text-3xl sm:text-4xl text-ink">
          That loop came undone
        </h1>
        <p className="text-base text-ink/85">
          We could not find that page. Let&apos;s get you back to your stitches.
        </p>
        <div className="pt-2 flex gap-3 flex-wrap justify-center">
          <Link href="/dashboard" className="bt bg-sage text-base">
            Back to dashboard
          </Link>
          <Link href="/explore" className="bt bg-card text-base">
            Explore patterns
          </Link>
        </div>
      </div>
    </div>
  );
}
