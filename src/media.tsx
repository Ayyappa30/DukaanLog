import { useState } from "react";
import { Alert, Image, Linking, Pressable, Text, View } from "react-native";
import * as Picker from "expo-image-picker";
import { File, Paths } from "expo-file-system";
import { VideoView, useVideoPlayer } from "expo-video";
import { s } from "./style";

export type Media = { photo: string; video: string };
const kinds = ["photo", "video"] as const;
export function localUri(name: string) {
  return name ? new File(Paths.document, name).uri : "";
}

export async function persistMedia(media: Media, save: (names: Media) => void) {
  const names = { photo: "", video: "" };
  const files: File[] = [];
  try {
    for (const kind of kinds) {
      if (!media[kind]) continue;
      const source = new File(media[kind]);
      const name =
        kind +
        "-" +
        Date.now() +
        "-" +
        Math.random().toString(36).slice(2) +
        source.extension;
      const target = new File(Paths.document, name);
      files.push(target);
      await source.copy(target);
      if (!target.exists || !target.size) throw Error("Copy failed");
      names[kind] = name;
    }
    save(names);
  } catch (error) {
    for (const file of files) if (file.exists) file.delete();
    throw error;
  }
}

function Player({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri);
  return (
    <VideoView
      style={{ width: "100%", height: 220, backgroundColor: "black" }}
      player={player}
      nativeControls
    />
  );
}
export function Preview({ uri, video }: { uri: string; video: boolean }) {
  const [open, setOpen] = useState(false);
  if (!video)
    return (
      <Image
        accessibilityLabel="Shop photo"
        source={{ uri }}
        resizeMode="contain"
        style={{
          width: "100%",
          height: 200,
          borderRadius: 12,
          backgroundColor: "#EDF0E9",
        }}
      />
    );
  return (
    <>
      <Pressable
        accessibilityRole="button"
        onPress={() => setOpen(!open)}
        style={{ paddingVertical: 12 }}
      >
        <Text style={s.bold}>{open ? "Close video" : "▶  View video"}</Text>
      </Pressable>
      {open && <Player key={uri} uri={uri} />}
    </>
  );
}

export function Attachments({
  media,
  change,
  disabled,
}: {
  media: Media;
  change: (value: Media) => void;
  disabled: boolean;
}) {
  const [busy, setBusy] = useState(false);
  async function pick(kind: (typeof kinds)[number], camera: boolean) {
    setBusy(true);
    try {
      if (camera && !(await Picker.requestCameraPermissionsAsync()).granted) {
        Alert.alert(
          "Camera access needed",
          "Allow camera access in Settings or choose an existing file.",
          [
            { text: "Cancel" },
            { text: "Settings", onPress: () => void Linking.openSettings() },
          ],
        );
        return;
      }
      const options: Picker.ImagePickerOptions = {
        mediaTypes: [kind === "photo" ? "images" : "videos"],
        quality: 0.8,
        videoMaxDuration: 30,
      };
      const result = camera
        ? await Picker.launchCameraAsync(options)
        : await Picker.launchImageLibraryAsync(options);
      if (!result.canceled) change({ ...media, [kind]: result.assets[0].uri });
    } catch {
      Alert.alert(
        "Couldn’t open media",
        "Check camera and microphone permissions or choose another file from your library.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Text style={s.bold}>
        Shop media <Text style={s.small}>(optional)</Text>
      </Text>
      {kinds.map((kind) => (
        <View key={kind} style={s.box}>
          {media[kind] ? (
            <>
              <Preview uri={media[kind]} video={kind === "video"} />
              <Pressable
                disabled={disabled || busy}
                onPress={() => change({ ...media, [kind]: "" })}
                accessibilityRole="button"
                hitSlop={8}
              >
                <Text style={s.small}>Remove {kind}</Text>
              </Pressable>
            </>
          ) : (
            <View style={s.row}>
              <Pressable
                disabled={disabled || busy}
                accessibilityRole="button"
                onPress={() => pick(kind, true)}
                style={{ paddingVertical: 6 }}
              >
                <Text style={s.bold}>
                  {kind === "photo" ? "Take photo" : "Record video"}
                </Text>
              </Pressable>
              <Pressable
                disabled={disabled || busy}
                accessibilityRole="button"
                accessibilityLabel={"Choose " + kind + " from library"}
                onPress={() => pick(kind, false)}
                hitSlop={8}
              >
                <Text style={s.pill}>{kind === "photo" ? "Choose photo" : "Choose video"}</Text>
              </Pressable>
            </View>
          )}
        </View>
      ))}
    </>
  );
}
