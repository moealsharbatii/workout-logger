import { Stack } from "expo-router";

// The root navigator. The workout screen draws its own title, so the
// navigator's header is hidden to keep the app looking as it did before.
export default function RootLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
