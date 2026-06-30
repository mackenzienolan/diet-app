import { PRICING_COPY } from "@diet-app/domain";

export default function PricingPage() {
  return (
    <main className="mx-auto max-w-3xl p-8">
      <h1 className="text-2xl font-semibold">{PRICING_COPY.headline}</h1>
      <p className="mt-4 text-neutral-600">{PRICING_COPY.betaNotice}</p>
      <section className="mt-8 grid gap-6 md:grid-cols-2">
        <article className="rounded-lg border p-6">
          <h2 className="text-lg font-medium">{PRICING_COPY.freeTier.title}</h2>
          <p className="mt-2 text-2xl font-semibold">{PRICING_COPY.freeTier.price}</p>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm">
            {PRICING_COPY.freeTier.features.map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
        </article>
        <article className="rounded-lg border bg-neutral-50 p-6">
          <h2 className="text-lg font-medium">{PRICING_COPY.premiumTier.title}</h2>
          <p className="mt-2 text-2xl font-semibold">{PRICING_COPY.premiumTier.price}</p>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm">
            {PRICING_COPY.premiumTier.features.map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
        </article>
      </section>
    </main>
  );
}
