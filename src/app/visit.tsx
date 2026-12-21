import { useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { queue } from "../store";
import { controls } from "../log";
import { s, green, lime } from "../style";
export default function VisitForm() {
  const [shop, setShop] = useState("");
  const [note, setNote] = useState("");
  const [outcome, choose] = useState("");
  const [error, setError] = useState("");
  const saved = useRef(false);
  function save() {
    if (saved.current) return;
    if (!shop.trim() || !outcome)
      return setError("Enter a shop name and select an outcome.");
    try {
      queue.save(shop.trim(), outcome, note.trim());
    } catch {
      return setError(
        "Couldn’t save on this phone. Check storage and try again.",
      );
    }
    saved.current = true;
    controls.reload();
    router.dismissTo("/");
  }
  return (
    <SafeAreaView style={s.page}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ gap: 14, paddingVertical: 18 }}
        >
          <Pressable onPress={() => router.dismissTo("/")} hitSlop={8}>
            <Text style={s.small}>‹ Today’s visits</Text>
          </Pressable>
          <Text style={s.title}>Log a visit</Text>
          <Text style={s.bold}>Shop name</Text>
          <TextInput
            accessibilityLabel="Shop name"
            style={s.input}
            placeholder="e.g. Lakshmi Stores"
            placeholderTextColor="#64746B"
            value={shop}
            onChangeText={setShop}
            maxLength={100}
          />
          <Text style={s.bold}>Outcome</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
            {["Order placed", "Follow-up", "No interest", "Shop closed"].map(
              (option) => (
                <Pressable
                  key={option}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: outcome === option }}
                  onPress={() => choose(option)}
                  style={[
                    s.box,
                    { width: "48%" },
                    outcome === option && {
                      backgroundColor: lime,
                      borderColor: green,
                    },
                  ]}
                >
                  <Text style={{ color: green, fontWeight: "600" }}>
                    {option}
                  </Text>
                </Pressable>
              ),
            )}
          </View>
          <Text style={s.bold}>
            Note <Text style={s.small}> (optional)</Text>
          </Text>
          <TextInput
            accessibilityLabel="Note"
            style={[s.input, { minHeight: 108, textAlignVertical: "top" }]}
            multiline
            maxLength={1000}
            placeholder="Anything to remember?"
            placeholderTextColor="#64746B"
            value={note}
            onChangeText={setNote}
          />
          {!!error && (
            <Text accessibilityRole="alert" style={{ color: "#A3371F" }}>
              {error}
            </Text>
          )}
          <Pressable accessibilityRole="button" style={s.button} onPress={save}>
            <Text style={[s.bold, { color: lime }]}>Save visit</Text>
          </Pressable>
          <Text style={[s.small, { textAlign: "center" }]}>
            Saves on this phone • Syncs when online
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
