import * as React from "react";
import { Pressable, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Eye, Plus } from "lucide-react-native";
import { AddDeckSheet, DeckPreviewSheet } from "@/components/collections/DeckSheets";
import { AppText, Button, Card, Chip, EmptyState, Screen, SectionHeader, SegmentedControl, Skeleton } from "@/components/ui";
import { STUDY_LANGUAGE_ID } from "@/config/env";
import { useDecksQuery } from "@/hooks/use-collections";
import { useSpeak } from "@/hooks/use-speech";
import { useT } from "@/i18n";
import { alphabetGroups, type AlphabetScript } from "@/lib/alphabets";
import { formatNumber } from "@/lib/format";
import type { RootStackParamList } from "@/navigation/types";
import { useTheme } from "@/theme";
import type { DeckDto } from "@/types/api";

type Props = NativeStackScreenProps<RootStackParamList, "Library">;

/** Thư viện (như web /library): bảng chữ Hiragana/Katakana bấm để nghe + bộ từ mẫu (xem trước, thêm thành sổ mới hoặc gộp vào sổ có sẵn). */
export function LibraryScreen({ navigation }: Props) {
  const t = useT();
  const theme = useTheme();
  const decks = useDecksQuery(STUDY_LANGUAGE_ID);
  const [previewing, setPreviewing] = React.useState<DeckDto | null>(null);
  const [adding, setAdding] = React.useState<DeckDto | null>(null);

  return (
    <Screen
      title={t("library.title")}
      onBack={() => navigation.goBack()}
      scroll
      onRefresh={() => void decks.refetch()}
      refreshing={decks.isRefetching}
      contentClassName="gap-4"
      testID="library-screen"
    >
      <KanaTable />

      <View className="gap-3">
        <SectionHeader title={t("library.decksTitle")} count={decks.data?.data.length} />
        {decks.isPending ? (
          <Skeleton height={96} />
        ) : decks.isError ? (
          <EmptyState title={t("library.loadError")} testID="library-error" />
        ) : decks.data.data.length === 0 ? (
          <EmptyState title={t("library.empty")} testID="library-empty" />
        ) : (
          decks.data.data.map(deck => (
            <Card key={deck.id} className="gap-2" testID={`deck-${deck.slug}`}>
              <View className="flex-row items-center gap-2">
                <AppText variant="body" weight="semibold" className="flex-1" numberOfLines={2}>
                  {deck.title}
                </AppText>
                {deck.level_label ? <Chip>{deck.level_label}</Chip> : null}
              </View>
              {deck.description ? <AppText variant="caption">{deck.description}</AppText> : null}
              <View className="flex-row items-center justify-between gap-2">
                <AppText variant="caption" className="flex-1">
                  {t("library.wordCount", { count: formatNumber(deck.item_count) })}
                </AppText>
                <Button
                  label={t("library.preview")}
                  variant="ghost"
                  size="sm"
                  icon={<Eye size={16} color={theme.colors.text} />}
                  onPress={() => setPreviewing(deck)}
                  testID={`deck-preview-${deck.slug}`}
                />
                <Button
                  label={t("library.add")}
                  size="sm"
                  icon={<Plus size={16} color={theme.colors.onPrimary} />}
                  onPress={() => setAdding(deck)}
                  testID={`deck-add-${deck.slug}`}
                />
              </View>
            </Card>
          ))
        )}
      </View>

      <DeckPreviewSheet deck={previewing} onClose={() => setPreviewing(null)} />
      <AddDeckSheet deck={adding} onClose={() => setAdding(null)} />
    </Screen>
  );
}

/** Bảng chữ cái: chọn Hiragana/Katakana, bấm một ô để nghe cách đọc. */
function KanaTable() {
  const t = useT();
  const { speak } = useSpeak();
  const [script, setScript] = React.useState<AlphabetScript>("hiragana");

  return (
    <View className="gap-3">
      <SectionHeader title={t("library.alphabetTitle")} />
      <SegmentedControl
        options={[
          { value: "hiragana", label: t("library.script.hiragana") },
          { value: "katakana", label: t("library.script.katakana") },
        ]}
        value={script}
        onChange={value => setScript(value === "katakana" ? "katakana" : "hiragana")}
        testID="kana-script"
      />
      <AppText variant="caption">{t("library.alphabetHint")}</AppText>
      {alphabetGroups(script).map(group => (
        <Card key={group.key} className="gap-2">
          <AppText variant="label">{t(`library.kanaGroup.${group.key}`)}</AppText>
          <View className="flex-row flex-wrap">
            {group.cells.map((cell, index) => (
              <View key={index} style={{ width: `${100 / group.columns}%` }} className="p-1">
                {cell ? (
                  <Pressable
                    onPress={() => void speak(cell.speak, "ja")}
                    accessibilityRole="button"
                    accessibilityLabel={`${cell.char} ${cell.label}`}
                    testID={`kana-${cell.label}`}
                    className="items-center rounded-md border border-border bg-card py-2 active:bg-primary-soft"
                  >
                    <AppText size="xl" weight="medium">
                      {cell.char}
                    </AppText>
                    <AppText variant="caption" size="xs">
                      {cell.label}
                    </AppText>
                  </Pressable>
                ) : null}
              </View>
            ))}
          </View>
        </Card>
      ))}
    </View>
  );
}
