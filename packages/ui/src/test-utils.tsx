import React from "react";
import TestRenderer from "react-test-renderer";

export function renderSmoke(element: React.ReactElement): void {
  const tree = TestRenderer.create(element);
  tree.unmount();
}
