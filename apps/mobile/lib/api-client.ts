import Constants from "expo-constants";
import { createApiClient } from "@diet-app/api-client";
import { getAuthToken, setAuthToken } from "./auth-storage";

const baseUrl =
  Constants.expoConfig?.extra?.apiUrl ??
  process.env.EXPO_PUBLIC_API_URL ??
  "http://localhost:3001";

export const apiClient = createApiClient({
  baseUrl,
  getToken: getAuthToken,
  setToken: setAuthToken,
});
