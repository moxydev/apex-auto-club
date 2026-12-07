"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <section className="container-x flex min-h-[60vh] flex-col items-start justify-center py-24">
      <p className="eyebrow">Something went wrong</p>
      <h1 className="mt-4 text-5xl font-bold">We hit a bump.</h1>
      <p className="mt-4 text-white/60">Please try again. If the problem continues, contact us.</p>
      <button onClick={reset} className="btn-gold mt-8">Try again</button>
    </section>
  );
}
