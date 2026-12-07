import Link from "next/link";

export default function NotFound() {
  return (
    <section className="container-x flex min-h-[60vh] flex-col items-start justify-center py-24">
      <p className="eyebrow">404</p>
      <h1 className="mt-4 text-6xl font-bold">Wrong turn.</h1>
      <p className="mt-4 text-white/60">The page you&apos;re looking for doesn&apos;t exist or has moved.</p>
      <Link href="/competitions" className="btn-gold mt-8">See live competitions</Link>
    </section>
  );
}
