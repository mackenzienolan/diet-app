import { describe, test } from "bun:test";
import React from "react";
import {
  Badge,
  Button,
  Card,
  Divider,
  EmptyState,
  Input,
  ListRow,
  ProgressBar,
  Sheet,
  Text,
} from "./index";
import { renderSmoke } from "./test-utils";

describe("UI primitives", () => {
  test("Button renders without throwing", () => {
    renderSmoke(<Button label="Save" onPress={() => undefined} />);
    renderSmoke(<Button label="Loading" loading />);
    renderSmoke(<Button label="Disabled" disabled />);
    renderSmoke(<Button label="Error" error />);
  });

  test("Card renders without throwing", () => {
    renderSmoke(
      <Card>
        <Text>Content</Text>
      </Card>,
    );
  });

  test("Text renders without throwing", () => {
    renderSmoke(<Text variant="title">Hello</Text>);
  });

  test("Input renders without throwing", () => {
    renderSmoke(<Input label="Email" placeholder="you@example.com" />);
    renderSmoke(<Input label="Email" error="Required" />);
  });

  test("Badge renders without throwing", () => {
    renderSmoke(<Badge label="Verified" variant="verified" />);
  });

  test("Sheet renders without throwing", () => {
    renderSmoke(
      <Sheet open onClose={() => undefined} title="Options">
        <Text>Sheet body</Text>
      </Sheet>,
    );
  });

  test("EmptyState renders without throwing", () => {
    renderSmoke(
      <EmptyState title="Nothing here" description="Add something when ready." />,
    );
  });

  test("Divider renders without throwing", () => {
    renderSmoke(<Divider />);
  });

  test("ListRow renders without throwing", () => {
    renderSmoke(<ListRow title="Settings" subtitle="Account" showChevron />);
  });

  test("ProgressBar renders without throwing", () => {
    renderSmoke(<ProgressBar progress={0.5} label="Protein" showPercentage />);
  });
});
