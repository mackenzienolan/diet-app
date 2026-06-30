import { Stack } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { configureSecureStore } from "../lib/auth-storage";
import { configureOnboardingDraftStore } from "../lib/onboarding-draft";

configureSecureStore({
  getItemAsync: (key) => SecureStore.getItemAsync(key),
  setItemAsync: (key, value) => SecureStore.setItemAsync(key, value),
  deleteItemAsync: (key) => SecureStore.deleteItemAsync(key),
});

configureOnboardingDraftStore({
  getItem: (key) => SecureStore.getItemAsync(key),
  setItem: (key, value) => SecureStore.setItemAsync(key, value),
  removeItem: (key) => SecureStore.deleteItemAsync(key),
});

export default function RootLayout() {
  return <Stack screenOptions={{ headerShown: true }} />;
}
