const AUTH_TOKEN_KEY = "diet_app_auth_token";

export type SecureStoreLike = {
  getItemAsync: (key: string) => Promise<string | null>;
  setItemAsync: (key: string, value: string) => Promise<void>;
  deleteItemAsync: (key: string) => Promise<void>;
};

let secureStore: SecureStoreLike | null = null;

export function configureSecureStore(store: SecureStoreLike) {
  secureStore = store;
}

export async function getAuthToken(): Promise<string | null> {
  if (!secureStore) {
    return null;
  }
  return secureStore.getItemAsync(AUTH_TOKEN_KEY);
}

export async function setAuthToken(token: string | null): Promise<void> {
  if (!secureStore) {
    return;
  }
  if (token === null) {
    await secureStore.deleteItemAsync(AUTH_TOKEN_KEY);
    return;
  }
  await secureStore.setItemAsync(AUTH_TOKEN_KEY, token);
}

export { AUTH_TOKEN_KEY };
