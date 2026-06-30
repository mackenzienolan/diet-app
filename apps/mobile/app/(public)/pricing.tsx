import { useEffect } from "react";
import { Link } from "expo-router";
import { AnalyticsEvents, trackEvent } from "@diet-app/analytics";
import { PRICING_COPY } from "@diet-app/domain";
import { Badge, Button, Card, Text } from "@diet-app/ui";
import { ScreenShell } from "../../components/ScreenShell";

export default function PricingScreen() {
  useEffect(() => {
    trackEvent(AnalyticsEvents.PRICING_VIEWED_BEFORE_SIGNUP);
  }, []);

  return (
    <ScreenShell>
      <Text variant="title">{PRICING_COPY.headline}</Text>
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
