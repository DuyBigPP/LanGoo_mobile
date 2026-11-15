import React from "react";
import { ActivityIndicator, Pressable, View } from "react-native";
import { AppText, Chip, Flag } from "@/components/ui";
import { useT } from "@/i18n";
import { posLabel } from "@/lib/dictionary-labels";
import { useTheme } from "@/theme";

/** Một dòng gợi ý đã dựng sẵn (từ tra xuôi, thể gốc suy ra, hoặc tra ngược tiếng Việt). */
export interface SuggestionEntry {
  key: string;
  /** Từ tiếng Nhật */
  primary: string;
  /** Nghĩa xem trước — thông tin chính khi chọn gợi ý */
  gloss?: string | null;
  /** Cách đọc / từ trung gian */
  secondary?: string | null;
  pos?: string | null;
  /** Thể gốc suy ra từ dạng chia */
  inflected?: boolean;
  onPick: () => void;
}

/**
 * Danh sách gợi ý thả xuống ngay dưới ô tra (như web): nổi đè lên nội dung phía dưới.
 * Đặt làm con CUỐI của vùng cuộn và truyền `top` = mép dưới ô tra — Android không nhận chạm
 * ở phần tràn ra ngoài khung cha, nên không đặt nó bên trong thanh tra.
 */
export function SuggestionDropdown({ entries, loading, top }: { entries: SuggestionEntry[]; loading: boolean; top: number }) {
  const t = useT();
  const theme = useTheme();
  if (entries.length === 0 && !loading) return null;

  return (
    <View
      className="absolute left-4 right-4 overflow-hidden rounded-xl border border-border bg-popover py-1"
      style={{ top, elevation: 8, shadowColor: "#000", shadowOpacity: 0.2, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } }}
      testID="dict-suggestions"
    >
      {entries.length === 0 ? (
        <View className="flex-row items-center gap-2 px-3 py-3">
          <ActivityIndicator size="small" color={theme.colors.textMuted} />
          <AppText variant="caption">{t("common.loading")}</AppText>
        </View>
      ) : (
        entries.map((entry, index) => (
          <Pressable
            key={entry.key}
            onPress={entry.onPick}
            accessibilityRole="button"
            accessibilityLabel={entry.primary}
            testID={`dict-suggestion-${index}`}
            className="min-h-[44px] flex-row items-center gap-2 px-3 py-2 active:bg-primary-soft"
          >
            <Flag code="jp" size="sm" />
            <AppText variant="body" weight="medium" numberOfLines={1} className="shrink-0">
              {entry.primary}
            </AppText>
            {entry.gloss ? (
              <AppText variant="body" size="sm" numberOfLines={1} className="shrink" testID="dict-suggestion-gloss">
                {entry.gloss}
              </AppText>
            ) : null}
            {entry.secondary ? (
              <AppText variant="caption" size="xs" numberOfLines={1} className="shrink-[4]">
                {entry.secondary}
              </AppText>
            ) : null}
            {entry.inflected ? <Chip testID="dict-suggestion-inflected">{t("dict.deinflectChip")}</Chip> : null}
            {posLabel(entry.pos) ? (
              <AppText variant="caption" size="xs" color="faint" className="ml-auto shrink-0">
                {posLabel(entry.pos)}
              </AppText>
            ) : null}
          </Pressable>
        ))
      )}
    </View>
  );
}
