import { useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { Plus, Search, SearchX, X } from "lucide-react-native";

import { Screen } from "@/components/ui/Screen";
import { Text } from "@/components/ui/Text";
import { Chip, IconButton } from "@/components/ui/Controls";
import { DeviceRow } from "@/components/DeviceCard";
import { EmptyState } from "@/components/EmptyState";
import { useAppStore } from "@/store/useAppStore";
import { colors, radius, space } from "@/theme";
import { ROOMS } from "@/data/seed";

type Filter = "all" | "tv" | "pc" | "light" | "speaker" | "other";

const filters: { key: Filter; label: string }[] = [
  { key: "all", label: "Todos" },
  { key: "tv", label: "TV" },
  { key: "pc", label: "PC" },
  { key: "light", label: "Luces" },
  { key: "speaker", label: "Audio" },
  { key: "other", label: "Otros" },
];

function matchesFilter(kind: string, filter: Filter) {
  if (filter === "all") return true;
  if (filter === "tv") return kind === "tv";
  if (filter === "pc") return kind === "pc";
  if (filter === "light") return kind === "light";
  if (filter === "speaker") return kind === "speaker" || kind === "bluetooth";
  return !["tv", "pc", "light", "speaker", "bluetooth"].includes(kind);
}

export default function DevicesScreen() {
  const router = useRouter();
  const allDevices = useAppStore((state) => state.devices);
  const demoMode = useAppStore((state) => state.settings.demoMode);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const devices = useMemo(
    () => (demoMode ? allDevices : allDevices.filter((item) => !item.demo)),
    [allDevices, demoMode],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return devices.filter((device) => {
      if (!matchesFilter(device.kind, filter)) return false;
      if (!needle) return true;
      return (
        device.name.toLowerCase().includes(needle) ||
        device.room.toLowerCase().includes(needle) ||
        device.meta?.model?.toLowerCase().includes(needle)
      );
    });
  }, [devices, filter, query]);

  const rooms = useMemo(() => {
    const order = [...ROOMS];
    const extras = [
      ...new Set(filtered.map((device) => device.room)),
    ].filter((room) => !order.includes(room as (typeof ROOMS)[number]));
    return [...order, ...extras].filter((room) =>
      filtered.some((device) => device.room === room),
    );
  }, [filtered]);

  const online = devices.filter((device) => device.online).length;

  return (
    <Screen>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text variant="h1">Dispositivos</Text>
          <Text variant="caption" tone="faint">
            {devices.length} en total · {online} en línea
          </Text>
        </View>
        <IconButton
          onPress={() => router.push("/add")}
          accessibilityLabel="Añadir dispositivo"
          active
        >
          <Plus size={20} color={colors.accent} strokeWidth={2.4} />
        </IconButton>
      </View>

      <View style={styles.search}>
        <Search size={17} color={colors.textFaint} strokeWidth={2.2} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Buscar por nombre o cuarto"
          placeholderTextColor={colors.textFaint}
          selectionColor={colors.accent}
          style={styles.input}
          returnKeyType="search"
        />
        {query.length > 0 ? (
          <Pressable onPress={() => setQuery("")} hitSlop={8}>
            <X size={16} color={colors.textMuted} strokeWidth={2.2} />
          </Pressable>
        ) : null}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filters}
        style={styles.filterScroll}
      >
        {filters.map((item) => (
          <Chip
            key={item.key}
            label={item.label}
            active={filter === item.key}
            onPress={() => setFilter(item.key)}
          />
        ))}
      </ScrollView>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<SearchX size={22} color={colors.textMuted} strokeWidth={2} />}
          title={query ? "Sin resultados" : "No hay dispositivos"}
          description={
            query
              ? "Prueba con otro nombre, cuarto o modelo."
              : "Escanea tu red Wi-Fi para encontrar televisiones, luces y más."
          }
        />
      ) : (
        rooms.map((room) => {
          const roomDevices = filtered.filter((device) => device.room === room);
          return (
            <View key={room} style={styles.room}>
              <View style={styles.roomHeader}>
                <Text variant="label" tone="faint">
                  {room}
                </Text>
                <Text variant="caption" tone="faint">
                  {roomDevices.length}
                </Text>
              </View>
              <View style={styles.roomList}>
                {roomDevices.map((device) => (
                  <DeviceRow key={device.id} device={device} />
                ))}
              </View>
            </View>
          );
        })
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.md,
    marginBottom: space.xl,
  },
  headerText: {
    gap: 4,
  },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    height: 48,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
  },
  input: {
    flex: 1,
    color: colors.text,
    fontFamily: "Inter_400Regular",
    fontSize: 14.5,
    paddingVertical: 0,
  },
  filterScroll: {
    marginHorizontal: -20,
    marginBottom: space.xl,
  },
  filters: {
    paddingHorizontal: 20,
    gap: 8,
    paddingTop: space.md,
  },
  room: {
    marginBottom: space.xl,
  },
  roomHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: space.sm,
  },
  roomList: {
    gap: 8,
  },
});
