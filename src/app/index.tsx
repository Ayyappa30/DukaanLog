import { Preview, localUri } from "../media";
import { useContext, useState } from "react";
import { View, Text, FlatList, Pressable, Switch } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Log, controls } from "../log";
import { demo } from "../store";
import { s, green, lime } from "../style";

export default function Today() {
  const { visits, online, active, pending, error } = useContext(Log)!;
  const [tools, show] = useState(false);
  const done = visits.filter((v) => v.synced).length;
  return (
    <SafeAreaView style={s.page}>
      <View style={[s.row, { paddingVertical: 15 }]}>
        <Pressable onLongPress={() => __DEV__ && show(!tools)}>
          <Text style={[s.bold, { fontSize: 22, letterSpacing: -1 }]}>
            DukaanLog
          </Text>
        </Pressable>
        <Text style={[s.pill, !online && { backgroundColor: "#FFE7BE" }]}>
          {online ? "●  Online" : "●  Offline"}
        </Text>
      </View>
      {tools &&
        (["offline", "fail"] as const).map((k) => (
          <View key={k} style={s.row}>
            <Text>
              {k === "offline" ? "Simulate offline" : "Fail next upload"}
            </Text>
            <Switch
              value={demo[k]}
              onValueChange={(v) => {
                demo[k] = v;
                controls.reload();
              }}
            />
          </View>
        ))}
      {error && (
        <Text accessibilityRole="alert">
          Couldn’t refresh visits. Retrying…
        </Text>
      )}
      <FlatList
        showsVerticalScrollIndicator={false}
        data={visits}
        contentContainerStyle={{ gap: 12, paddingBottom: 16 }}
        ListHeaderComponent={
          <>
            <View
              style={{
                backgroundColor: green,
                borderRadius: 25,
                padding: 22,
                marginTop: 6,
                gap: 12,
              }}
            >
              <Text style={[s.label, { color: lime }]}>
                {new Date()
                  .toLocaleDateString("en-IN", {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                  })
                  .toUpperCase()}
              </Text>
              <View style={s.row}>
                <Text
                  style={{ fontSize: 54, fontWeight: "700", color: "white" }}
                >
                  {String(visits.length).padStart(2, "0")}
                </Text>
                <Text style={{ color: "white", fontSize: 16 }}>
                  {done} of {visits.length} synced
                </Text>
              </View>
              <View
                style={{
                  height: 6,
                  borderRadius: 5,
                  backgroundColor: "#427262",
                }}
              >
                <View
                  style={{
                    height: 6,
                    borderRadius: 5,
                    width: ((100 * done) / (visits.length || 1) +
                      "%") as `${number}%`,
                    backgroundColor: lime,
                  }}
                />
              </View>
              <View style={s.row}>
                <Text style={{ color: "white", flex: 1 }}>
                  {pending
                    ? online
                      ? active
                        ? "Syncing visits…"
                        : pending + " waiting to sync"
                      : pending + " saved locally · Will sync online"
                    : "All visits saved on device"}
                </Text>
                {!!pending && online && !active && (
                  <Pressable hitSlop={10} onPress={() => controls.reload(true)}>
                    <Text style={{ color: lime, fontWeight: "700" }}>
                      Retry now
                    </Text>
                  </Pressable>
                )}
              </View>
            </View>
            <Text style={[s.bold, { marginTop: 24, fontSize: 21 }]}>
              Today’s visits
            </Text>
          </>
        }
        ListEmptyComponent={
          <View style={[s.box, { paddingVertical: 36, alignItems: "center" }]}>
            <Text style={s.bold}>Ready for your first stop?</Text>
            <Text style={s.small}>Log a visit even without signal.</Text>
          </View>
        }
        renderItem={({ item: v }) => (
          <View style={s.box}>
            <View style={s.row}>
              <Text style={[s.bold, { flex: 1 }]}>{v.shop}</Text>
              <Text style={s.small}>
                {new Date(v.created).toLocaleTimeString("en-IN", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </Text>
            </View>
            {!!v.photo && <Preview uri={localUri(v.photo)} video={false} />}
            {!!v.video && <Preview uri={localUri(v.video)} video />}
            {!!v.note && <Text style={s.small}>{v.note}</Text>}
            <View style={s.row}>
              <Text style={s.pill}>{v.outcome}</Text>
              <Text style={[s.small, { color: v.synced ? green : "#965308" }]}>
                {v.synced
                  ? "✓  Synced"
                  : active === v.id
                    ? "Syncing…"
                    : v.failures
                      ? "Retry pending"
                      : "Pending"}
              </Text>
            </View>
          </View>
        )}
      />
      <Pressable
        accessibilityRole="button"
        style={s.button}
        onPress={() => router.navigate("/visit")}
      >
        <Text style={[s.bold, { color: lime }]}>＋ Log a visit</Text>
      </Pressable>
    </SafeAreaView>
  );
}
