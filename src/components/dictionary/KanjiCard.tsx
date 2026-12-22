import * as React from "react";
import { Pressable, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { ChevronRight } from "lucide-react-native";
import { AppText, Button, Card, Chip, Skeleton } from "@/components/ui";
import { useKanji } from "@/hooks/use-dictionary";
import { useI18n } from "@/i18n";
import { kanjiMeanings, kanjiReadings } from "@/lib/kanji";
import type { RootStackParamList } from "@/navigation/types";
import { useTheme } from "@/theme";

/** Số nghĩa hiện trên thẻ — bản web cũng cắt còn 4. */
const MAX_MEANINGS = 4;

export interface KanjiCardProps {
  literal: string;
  testID?: string;
}

/**
 * Thẻ kanji đầy đủ (port web `KanjiCard.tsx`) — hiện khi tra thẳng một chữ Hán:
 * âm đọc (Hán–Việt/On/Kun), nghĩa, số nét, bộ và cấp JLPT; bấm để mở chi tiết chữ Hán.
 * Tự ẩn khi API lỗi hoặc không có dữ liệu (như bản web).
 */
export function KanjiCard({ literal, testID = "dict-kanji-card" }: KanjiCardProps) {
  const { t, locale } = useI18n();
  const theme = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const kanji = useKanji(literal);

  const openDetail = () => navigation.navigate("KanjiDetail", { literal });

  if (kanji.isPending) {
    return (
      <Card className="gap-2" testID={`${testID}-loading`}>
        <AppText variant="subtitle">{t("dict.sectionKanji")}</AppText>
        <View className="flex-row items-center gap-4 p-4">
          <Skeleton height={80} width={80} className="rounded-lg" />
          <View className="flex-1 gap-2">
            <Skeleton height={16} width="70%" />
            <Skeleton height={12} width="50%" />
          </View>
        </View>
      </Card>
    );
  }

  if (kanji.isError || !kanji.data) return null;

  const data = kanji.data;
  const readings = kanjiReadings(data);
  const meanings = kanjiMeanings(data);
  const jlpt = data.jlpt_new ?? data.jlpt_old ?? null;
  const radicalName = locale === "vi" && data.radical?.name_vi ? ` — ${data.radical.name_vi}` : "";

  return (
    <Card padded={false} testID={testID}>
      {/* Đầu thẻ: tiêu đề + gợi ý bấm mở chi tiết */}
      <View className="flex-row items-center gap-2 border-b-hairline border-border px-4 py-2">
        <AppText variant="subtitle" className="flex-1">
          {t("dict.sectionKanji")}
        </AppText>
        <AppText variant="caption">{t("dict.kanjiCardHint")}</AppText>
      </View>

      {/* Chữ lớn + chips + nghĩa + âm đọc; cả khối bấm được để mở chi tiết */}
      <Pressable
        onPress={openDetail}
        accessibilityRole="button"
        accessibilityLabel={`${t("dict.kanjiDetailTitle")} ${data.literal}`}
        testID="dict-kanji-button"
        className="flex-row items-center gap-4 p-4 active:opacity-85"
      >
        <View
          className="h-[80px] w-[80px] items-center justify-center rounded-lg border border-border bg-background"
        >
          <AppText size="hero" weight="semibold">
            {data.literal}
          </AppText>
        </View>

        <View className="flex-1 gap-2">
          <View className="flex-row flex-wrap items-center gap-1">
            {data.stroke_count != null ? (
              <Chip>{t("dict.strokes", { count: data.stroke_count })}</Chip>
            ) : null}
            {jlpt != null ? <Chip>{t("dict.jlptLevel", { level: jlpt })}</Chip> : null}
            {data.radical?.char ? (
              <Chip>{`${t("dict.radical")} ${data.radical.char}${radicalName}`}</Chip>
            ) : null}
          </View>

          {meanings.length > 0 ? (
            <AppText variant="body">{meanings.slice(0, MAX_MEANINGS).join(", ")}</AppText>
          ) : null}

          <View className="gap-0.5">
            {readings.vietnam.length > 0 ? (
              <ReadingLine
                label={t("dict.hanVietLabel")}
                values={readings.vietnam}
                testID="dict-kanji-vietnam"
              />
            ) : null}
            {readings.on.length > 0 ? (
              <ReadingLine label={t("common.readingOn")} values={readings.on} testID="dict-kanji-on" />
            ) : null}
            {readings.kun.length > 0 ? (
              <ReadingLine
                label={t("common.readingKun")}
                values={readings.kun}
                testID="dict-kanji-kun"
              />
            ) : null}
          </View>
        </View>
      </Pressable>

      {/* Nút mở chi tiết chữ Hán (web hiện hàng "Xem chi tiết hơn" có mũi tên) */}
      <View className="border-t-hairline border-border px-4 py-3">
        <Button
          label={t("dict.kanjiDetailTitle")}
          variant="outline"
          size="sm"
          iconRight={<ChevronRight size={16} color={theme.colors.text} />}
          onPress={openDetail}
          fullWidth
          testID="dict-kanji-open"
        />
      </View>
    </Card>
  );
}

/** Một dòng âm đọc trên thẻ: nhãn mờ + giá trị đậm (kiểu "On: セン、ショウ"). */
function ReadingLine({
  label,
  values,
  testID,
}: {
  label: string;
  values: string[];
  testID: string;
}) {
  return (
    <AppText variant="caption" numberOfLines={2} testID={testID}>
      {`${label}${label.endsWith(":") ? " " : ": "}`}
      <AppText variant="caption" weight="medium">
        {values.join("、")}
      </AppText>
    </AppText>
  );
}
