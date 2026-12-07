import { ApexMark } from "./Logo";

export function AuthShell({ title, intro, children, footer }: { title: string; intro?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <section className="container-x flex justify-center py-16 sm:py-24">
      <div className="w-full max-w-lg">
        <div className="mb-8 flex flex-col items-center text-center">
          <ApexMark className="h-12 w-12" />
          <h1 className="mt-5 text-4xl font-bold">{title}</h1>
          {intro && <p className="mt-2 text-white/60">{intro}</p>}
        </div>
        <div className="card p-6 sm:p-8">{children}</div>
        {footer && <div className="mt-6 text-center text-sm text-white/60">{footer}</div>}
      </div>
    </section>
  );
}
