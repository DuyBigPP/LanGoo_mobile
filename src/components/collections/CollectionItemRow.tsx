import React from "react";
import { Pressable, View } from "react-native";
import { BookOpen, Pencil, Plus, Trash2 } from "lucide-react-native";
import { SpeakButton } from "@/components/domain/SpeakButton";
import { WordCell } from "@/components/domain/WordCell";
import { ActionMenu, AppText, Chip } from "@/components/ui";
import { useI18n } from "@/i18n";
import { formatDate } from "@/lib/format";
import { itemMeaning } from "@/lib/meaning";
import { useTheme } from "@/theme";
import type { ItemResponseDto, TagDto } from "@/types/api";

export interface CollectionItemRowProps {
  item: ItemResponseDto;
  index: number;
  tagsById: Map<string, TagDto>;
  /** Mở chi tiết từ */
  onOpen: () => void;
  /** Sửa ghi chú + tag */
  onEdit: () => void;
  onDelete: () => void;
}

/**
 * Một thẻ từ trong sổ (như web CollectionItemRow): chữ + cách đọc (`item.display`) + loa, menu ⋯
 * (Chi tiết / Sửa / Xoá), tag, nghĩa, ghi chú (hoặc nút thêm ghi chú) và ngày thêm. Chạm thẻ = mở chi tiết.
 */
export function CollectionItemRow({ item, index, tagsById, onOpen, onEdit, onDelete }: CollectionItemRowProps) {
  const { t, locale } = useI18n();
  const theme = useTheme();
  const card = item.display;
  const itemTags = item.tag_ids.map(id => tagsById.get(id)).filter((tag): tag is TagDto => Boolean(tag));

  return (
    <Pressable
      onPress={onOpen}
      accessibilityRole="button"
      accessibilityLabel={card?.lemma ?? item.meaning_vi}
      testID={`item-row-${item.id}`}
      className="gap-2.5 rounded-lg border border-border bg-card p-4 active:opacity-90"
    >
      <View className="flex-row items-start gap-2">
        <WordCell
          surface={card?.lemma ?? item.meaning_vi}
          reading={card?.reading ?? undefined}
          langCode="ja"
          className="flex-1"
          right={card?.lemma ? <SpeakButton text={card.lemma} lang="ja" size="sm" testID={`item-speak-${index}`} /> : undefined}
        />
        <ActionMenu
          accessibilityLabel={t("study.itemOptions")}
          testID={`item-menu-${index}`}
          items={[
            { label: t("dict.detailTitle"), icon: <BookOpen size={16} color={theme.colors.text} />, onPress: onOpen },
            { label: t("study.editItem"), icon: <Pencil size={16} color={theme.colors.text} />, onPress: onEdit },
            { label: t("study.removeItem"), icon: <Trash2 size={16} color={theme.colors.danger} />, destructive: true, onPress: onDelete },
          ]}
        />
      </View>

      {itemTags.length > 0 ? (
        <View className="flex-row flex-wrap gap-1.5">
          {itemTags.map(tag => (
            <Chip key={tag.id}>{tag.name}</Chip>
          ))}
        </View>
      ) : null}

      <AppText variant="body" weight="medium" testID={`item-meaning-${index}`}>
        {itemMeaning(item, locale)}
      </AppText>

      {/* Ghi chú + ngày thêm, ngăn với phần trên bằng một đường kẻ */}
      <View className="gap-1.5 border-t border-border pt-2.5">
        {item.note ? (
          <>
            <AppText size="xs" weight="semibold" color="muted" className="uppercase tracking-wider">
              {t("study.noteLabel")}
            </AppText>
            <AppText variant="caption" numberOfLines={3}>
              {item.note}
            </AppText>
          </>
        ) : (
          <Pressable onPress={onEdit} hitSlop={8} className="flex-row items-center gap-1 self-start" testID={`item-note-add-${index}`}>
            <Plus size={12} color={theme.colors.textMuted} />
            <AppText variant="caption">{t("study.noteAdd")}</AppText>
          </Pressable>
        )}
        <AppText variant="caption" size="xs">
          {formatDate(item.created_at)}
        </AppText>
      </View>
    </Pressable>
  );
}
