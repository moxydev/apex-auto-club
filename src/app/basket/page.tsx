import type { Metadata } from "next";
import { BasketView } from "@/components/BasketView";

export const metadata: Metadata = { title: "Basket", robots: { index: false } };

export default function BasketPage() {
  return (
    <section className="container-x py-12">
      <p className="eyebrow">Your basket</p>
      <h1 className="mt-2 text-5xl font-bold">Basket</h1>
      <div className="mt-10">
        <BasketView />
      </div>
    </section>
  );
}
