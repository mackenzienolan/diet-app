import { StyleSheet, TextInput, type TextInputProps } from "react-native";
import { tokens } from "../tokens";
import { Text } from "./Text";

export type InputProps = TextInputProps & {
  label?: string;
  error?: string;
};

export function Input({ label, error, style, editable = true, ...props }: InputProps) {
  const hasError = Boolean(error);

  return (
    <>
      {label ? (
        <Text variant="label" style={styles.label}>
          {label}
        </Text>
      ) : null}
      <TextInput
        accessibilityLabel={label}
        editable={editable}
        placeholderTextColor={tokens.colors.text.muted}
        style={[
          styles.input,
          !editable && styles.disabled,
          hasError && styles.inputError,
          style,
        ]}
        {...props}
      />
      {hasError ? (
        <Text variant="muted" style={styles.errorText} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  label: {
    marginBottom: tokens.spacing.xs,
  },
  input: {
    borderWidth: 1,
    borderColor: tokens.colors.border.default,
    borderRadius: tokens.radius.md,
    paddingHorizontal: tokens.spacing.md,
    paddingVertical: tokens.spacing.sm,
    fontSize: tokens.typography.fontSize.base,
    color: tokens.colors.text.primary,
    backgroundColor: tokens.colors.surface.card,
    minHeight: 44,
  },
  disabled: {
    backgroundColor: tokens.colors.surface.muted,
    color: tokens.colors.brand.primaryDisabled,
  },
  inputError: {
    borderColor: tokens.colors.safety.danger,
  },
  errorText: {
    marginTop: tokens.spacing.xs,
    color: tokens.colors.safety.danger,
  },
});
