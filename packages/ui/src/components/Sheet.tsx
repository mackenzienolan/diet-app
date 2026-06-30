import { Modal, Pressable, StyleSheet, View, type ModalProps } from "react-native";
import { tokens } from "../tokens";
import { Text } from "./Text";

export type SheetProps = Omit<ModalProps, "children"> & {
  title?: string;
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
};

export function Sheet({ title, open, onClose, children, ...props }: SheetProps) {
  return (
    <Modal animationType="slide" transparent visible={open} onRequestClose={onClose} {...props}>
      <Pressable accessibilityRole="button" style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
          <View style={styles.handle} accessibilityElementsHidden importantForAccessibility="no" />
          {title ? (
            <Text variant="title" style={styles.title}>
              {title}
            </Text>
          ) : null}
          {children}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  sheet: {
    backgroundColor: tokens.colors.surface.card,
    borderTopLeftRadius: tokens.radius.xl,
    borderTopRightRadius: tokens.radius.xl,
    padding: tokens.spacing.lg,
    paddingBottom: tokens.spacing["2xl"],
    maxHeight: "85%",
  },
  handle: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: tokens.radius.full,
    backgroundColor: tokens.colors.border.strong,
    marginBottom: tokens.spacing.md,
  },
  title: {
    marginBottom: tokens.spacing.md,
  },
});
