import { Link } from "expo-router";
import { Text, View } from "react-native";
import { formatScreenTitle } from "../../lib/format";

export default function WelcomeScreen() {
  return (
    <View style={{ flex: 1, padding: 24, justifyContent: "center" }}>
      <Text style={{ fontSize: 24, fontWeight: "600" }}>{formatScreenTitle("Welcome")}</Text>
      <Link href="/(public)/pricing">Pricing</Link>
      <Link href="/(auth)/sign-in">Sign in</Link>
    </View>
  );
}
