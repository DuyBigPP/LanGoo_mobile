import React from "react";
import { View } from "react-native";
import { SpeakButton } from "@/components/domain/SpeakButton";
import { AppText, Badge, Card, Chip, Flag, Skeleton } from "@/components/ui";
import { useLexemeSenses } from "@/hooks/use-dictionary";
import { useI18n } from "@/i18n";
import { posLabel, surfaceKindLabel } from "@/lib/dictionary-labels";
import { senseMeaning } from "@/lib/meaning";
import { searchHitPresentation } from "@/lib/search-hit-presentation";
import type { SearchHitDto } from "@/types/dictionary";

export interface ResultRowProps {
  hit: SearchHitDto;
  testID: string;
  onPress: () => void;
}

/** Một kết quả: mặt chữ, cách đọc, từ loại + gloss xem trước từ nghĩa đầu tiên.
 *  Kèm nhãn "gần đúng", tần suất, đồng âm và loại mặt chữ (như bản web). */
export function ResultRow({ hit, testID, onPress }: ResultRowProps) {
  const { t, locale } = useI18n();
  // M10.5: hit có preview -> vẽ thẳng, chỉ gọi /lexemes/:id/senses khi thiếu (như web SearchResultItem)
  const view = searchHitPresentation(hit, locale);
  const senses = useLexemeSenses(hit.lexeme_id, view.gloss === null);
  const first = senses.data?.data[0];
  const gloss = view.gloss ?? senseMeaning(first, locale);
  // Chỉ giữ huy hiệu "Đã duyệt" — badge "Máy" đã bỏ như bản web. Dấu này là duyệt nghĩa VI nên giao diện EN không hiện
  const reviewed = locale === "vi" && Boolean(hit.preview?.gloss_vi_reviewed ?? first?.gloss_vi_reviewed);
  const pos = posLabel(hit.pos);
  const kind = surfaceKindLabel(hit.surface_kind);
  const homograph = hit.homograph_no != null && hit.homograph_no > 1 ? hit.homograph_no : null;

  return (
    <Card onPress={onPress} testID={testID} className="gap-2">
      <View className="flex-row flex-wrap items-center gap-2">
        <Flag code="jp" size="sm" />
        <AppText size="lg" weight="semibold" numberOfLines={1} className="shrink">
          {view.title}
        </AppText>
        {view.reading ? (
          <AppText variant="caption" numberOfLines={1}>
            {view.reading}
          </AppText>
        ) : null}
        {pos ? <Chip>{pos}</Chip> : null}
        {/* Kết quả không khớp chính xác -> nhãn "gần đúng" */}
        {!hit.is_exact ? (
          <AppText variant="caption" testID={`${testID}-near-match`}>
            {t("dict.nearMatch")}
          </AppText>
        ) : null}
        {/* Loa đọc mặt chữ — đẩy về bên phải dòng (như bản web) */}
        <View className="ml-auto">
          <SpeakButton text={hit.surface} lang="ja" size="sm" />
        </View>
      </View>
      {reviewed ? (
        <View className="flex-row items-center gap-1">
          <Badge tone="success">{t("dict.reviewed")}</Badge>
        </View>
      ) : null}
      {gloss ? (
        <AppText variant="caption" numberOfLines={2}>
          {gloss}
        </AppText>
      ) : senses.isLoading ? (
        <Skeleton height={12} width="70%" />
      ) : null}
      {/* Tần suất · đồng âm · loại mặt chữ */}
      {hit.frequency_rank != null || homograph != null || kind ? (
        <View className="flex-row flex-wrap items-center gap-3">
          {hit.frequency_rank != null ? (
            <AppText variant="caption" size="xs">
              {t("dict.frequency", { rank: hit.frequency_rank })}
            </AppText>
          ) : null}
          {homograph != null ? (
            <AppText variant="caption" size="xs">
              {t("dict.homograph", { n: homograph })}
            </AppText>
          ) : null}
          {kind ? (
            <AppText variant="caption" size="xs">
              {kind}
            </AppText>
          ) : null}
        </View>
      ) : null}
    </Card>
  );
}
