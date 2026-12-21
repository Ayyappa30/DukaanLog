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
import { Attachments, persistMedia } from "../media";
export default function VisitForm() {
  const [shop, setShop] = useState("");
  const [note, setNote] = useState("");
  const [outcome, choose] = useState("");
  const [error, setError] = useState("");
  const saved = useRef(false);
  const [media, setMedia] = useState({ photo: "", video: "" });
  const [saving, setSaving] = useState(false);
  async function save() {
    if (saved.current) return;
    if (!shop.trim() || !outcome)
      return setError("Enter a shop name and select an outcome.");
    saved.current = true;
    setSaving(true);
    try {
      await persistMedia(media, (names) =>
        queue.save(shop.trim(), outcome, note.trim(), names),
      );
    } catch {
      saved.current = false;
      setSaving(false);
      return setError(
        "Couldn’t save on this phone. Check storage and try again.",
      );
    }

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
          showsVerticalScrollIndicator={false}
        >
          <Pressable
            onPress={() => router.dismissTo("/")}
            accessibilityRole="button"
            accessibilityLabel="Back to today’s visits"
            hitSlop={8}
            style={{
              flexDirection: "row",
              alignItems: "center",
              // minHeight: 20,
              gap: 8,
            }}
          >
            <View
              style={{
                width: 12,
                height: 12,
                marginLeft: 4,
                borderLeftWidth: 2.5,
                borderBottomWidth: 2.5,
                borderColor: green,
                transform: [{ rotate: "45deg" }],
              }}
            />
            <Text style={s.small}>Today’s visits</Text>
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
          <Attachments media={media} change={setMedia} disabled={saving} />
          {!!error && (
            <Text accessibilityRole="alert" style={{ color: "#A3371F" }}>
              {error}
            </Text>
          )}
          <Pressable
            accessibilityRole="button"
            style={s.button}
            disabled={saving}
            onPress={save}
          >
            <Text style={[s.bold, { color: lime }]}>
              {saving ? "Saving…" : "Save visit"}
            </Text>
          </Pressable>
          <Text style={[s.small, { textAlign: "center" }]}>
            Saves on this phone • Syncs when online
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
