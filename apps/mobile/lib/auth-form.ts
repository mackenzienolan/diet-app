export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function validateAuthForm(input: { email: string; password: string }) {
  const errors: { email?: string; password?: string } = {};
  if (!input.email.trim()) {
    errors.email = "Email is required.";
  } else if (!isValidEmail(input.email)) {
    errors.email = "Enter a valid email address.";
  }
  if (!input.password) {
    errors.password = "Password is required.";
  } else if (input.password.length < 8) {
    errors.password = "Password must be at least 8 characters.";
  }
  return {
    ok: Object.keys(errors).length === 0,
    errors,
  };
}

export function mapAuthError(error: unknown): string {
  if (error && typeof error === "object" && "message" in error) {
    return String((error as { message: string }).message);
  }
  return "Unable to sign in. Check your email and password.";
}
