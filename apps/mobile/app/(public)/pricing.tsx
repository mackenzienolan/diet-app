import { useEffect, useState } from "react";
import { Link } from "expo-router";
import { AnalyticsEvents, trackEvent } from "@diet-app/analytics";
import { PRICING_COPY } from "@diet-app/domain";
import { Badge, Button, Card, Text } from "@diet-app/ui";
import { ScreenShell } from "../../components/ScreenShell";
import { fetchFeatureFlags, getCachedFeatureFlags } from "../../lib/feature-flags";

function pricingHeadline(variant: string): string {
  if (variant === "value_first") {
    return "Log meals with confidence — free to start";
  }
  if (variant === "trust_first") {
    return "Transparent estimates you can edit before saving";
  }
  return PRICING_COPY.headline;
}

export default function PricingScreen() {
  const [variant, setVariant] = useState(
    getCachedFeatureFlags().onboardingPricingCopyVariant,
  );

  useEffect(() => {
    void fetchFeatureFlags().then((flags) => {
      setVariant(flags.onboardingPricingCopyVariant);
      trackEvent(AnalyticsEvents.PRICING_VIEWED_BEFORE_SIGNUP, {
        pricingVariant: flags.onboardingPricingCopyVariant,
      });
    });
  }, []);

  return (
    <ScreenShell>
      <Text variant="title">{pricingHeadline(variant)}</Text>
      <Text variant="muted">{PRICING_COPY.betaNotice}</Text>
      <Card>
        <Badge label={PRICING_COPY.freeTier.price} />
        <Text variant="label">{PRICING_COPY.freeTier.title}</Text>
        {PRICING_COPY.freeTier.features.map((feature) => (
          <Text key={feature} variant="body">
            • {feature}
          </Text>
        ))}
      </Card>
      <Card variant="elevated">
        <Badge label={PRICING_COPY.premiumTier.price} />
        <Text variant="label">{PRICING_COPY.premiumTier.title}</Text>
        {PRICING_COPY.premiumTier.features.map((feature) => (
          <Text key={feature} variant="body">
            • {feature}
          </Text>
        ))}
      </Card>
      <Link href="/(auth)/sign-up" asChild>
        <Button label="Create account — no trial required" />
      </Link>
      <Link href="/(public)/welcome" asChild>
        <Button label="Back to welcome" variant="ghost" />
      </Link>
    </ScreenShell>
  );
}
