import { mock } from "bun:test";
import React from "react";

function createHost(name: string) {
  return ({ children, ...props }: React.PropsWithChildren<Record<string, unknown>>) =>
    React.createElement(name, props, children);
}

mock.module("react-native", () => ({
  StyleSheet: { create: (styles: Record<string, unknown>) => styles, hairlineWidth: 1 },
  View: createHost("View"),
  Text: createHost("Text"),
  TextInput: createHost("TextInput"),
  Pressable: createHost("Pressable"),
  Modal: createHost("Modal"),
  ActivityIndicator: createHost("ActivityIndicator"),
  Platform: { OS: "ios", select: (options: Record<string, unknown>) => options.ios },
  AccessibilityInfo: { isScreenReaderEnabled: async () => false },
}));
