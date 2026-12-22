import * as React from "react";
import { ActivityIndicator, ScrollView, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQueryClient } from "@tanstack/react-query";
import { Check } from "lucide-react-native";
import { ApiError } from "@/api/client";
import { AppText, BottomSheet, Button, Divider, Input, ListRow, SegmentedControl, useToast } from "@/components/ui";
import { collectionKeys, useAppendDeckMutation, useCloneDeckMutation, useCollectionsQuery, useDeckPreviewQuery } from "@/hooks/use-collections";
import { useT } from "@/i18n";
import { appendDeckMessage } from "@/lib/deck-messages";
import { posLabel } from "@/lib/dictionary-labels";
import type { RootStackParamList } from "@/navigation/types";
import { useTheme } from "@/theme";
import type { DeckDto } from "@/types/api";

/** Xem trước các từ trong bộ mẫu (theo thứ tự trong bộ), tải thêm theo trang. */
export function DeckPreviewSheet({ deck, onClose }: { deck: DeckDto | null; onClose: () => void }) {
  const t = useT();
  const theme = useTheme();
  const preview = useDeckPreviewQuery(deck?.id ?? null);
  const items = preview.data?.pages.flatMap(page => page.items) ?? [];

  return (
    <BottomSheet visible={deck !== null} onClose={onClose} title={deck?.title} testID="deck-preview">
      {preview.isPending ? (
        <ActivityIndicator color={theme.colors.textMuted} className="py-6" />
      ) : preview.isLoadingError ? (
        <AppText variant="caption" center className="py-6">
          {t("library.previewError")}
        </AppText>
      ) : (
        <ScrollView className="shrink" contentContainerClassName="pb-3">
          <AppText variant="caption" className="mb-2">
            {t("library.previewDesc", { shown: items.length, count: deck?.item_count ?? items.length })}
          </AppText>
          {items.map((item, index) => (
            <View key={item.position}>
              {index > 0 ? <Divider /> : null}
              <View className="gap-0.5 py-2" testID={`deck-preview-item-${index}`}>
                <View className="flex-row items-center gap-2">
                  <AppText variant="body" weight="semibold">
                    {item.lemma}
                  </AppText>
                  {item.reading && item.reading !== item.lemma ? <AppText variant="caption">{item.reading}</AppText> : null}
                  {posLabel(item.pos) ? (
                    <AppText variant="caption" size="xs" color="faint" className="ml-auto">
                      {posLabel(item.pos)}
                    </AppText>
                  ) : null}
                </View>
                <AppText variant="caption" numberOfLines={2}>
                  {item.meaning?.text ?? item.meaning_vi}
                </AppText>
              </View>
            </View>
          ))}
          {preview.hasNextPage ? (
            <Button
              label={t("common.loadMore")}
              variant="outline"
              size="sm"
              onPress={() => void preview.fetchNextPage()}
              loading={preview.isFetchingNextPage}
              className="mt-2"
              testID="deck-preview-more"
            />
          ) : null}
        </ScrollView>
      )}
    </BottomSheet>
  );
}

type Mode = "clone" | "append";

/** Mã lỗi riêng của thao tác thêm bộ mẫu -> câu dễ hiểu; mã khác dùng câu chung của ApiError. */
const ERROR_KEYS: Record<string, string> = {
  DECK_NOT_FOUND: "library.errDeckNotFound",
  COLLECTION_NOT_FOUND: "library.errCollectionNotFound",
  PROFILE_REQUIRED: "library.errProfile",
  PROFILE_NOT_FOUND: "library.errProfile",
  COLLECTION_LANGUAGE_NOT_IN_PROFILE: "library.errLanguage",
  COLLECTION_POSITION_LIMIT_REACHED: "library.errLimit",
};

/**
 * Thêm bộ mẫu (như web AddDeckDialog): tạo sổ tay mới từ cả bộ, hoặc nối vào cuối một sổ có sẵn
 * (máy chủ tự bỏ qua từ đã có). Chọn sổ bằng danh sách ngay trong sheet — Select của Reusables
 * render qua Portal nên bị che khi nằm trong BottomSheet.
 */
export function AddDeckSheet({ deck, onClose }: { deck: DeckDto | null; onClose: () => void }) {
  const t = useT();
  const theme = useTheme();
  const { show } = useToast();
  const queryClient = useQueryClient();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const collections = useCollectionsQuery(deck !== null);
  const clone = useCloneDeckMutation();
  const append = useAppendDeckMutation();
  const [mode, setMode] = React.useState<Mode>("clone");
  const [name, setName] = React.useState("");
  const [targetId, setTargetId] = React.useState<string | null>(null);
  const pending = clone.isPending || append.isPending;
  const notebooks = collections.data?.data ?? [];

  // Mở cho một bộ -> về mặc định (bỏ qua lúc đóng, kẻo nội dung nhảy khi sheet đang trượt xuống)
  const deckId = deck?.id;
  React.useEffect(() => {
    if (!deckId) return;
    setMode("clone");
    setName("");
    setTargetId(null);
  }, [deckId]);

  const close = () => {
    if (!pending) onClose();
  };

  const submit = async () => {
    if (!deck || pending) return;
    try {
      if (mode === "clone") {
        const created = await clone.mutateAsync({ deck_id: deck.id, name: name.trim() || undefined });
        show(t("library.clonedNamed", { name: created.name, count: created.item_count }), { type: "success" });
        onClose();
        navigation.navigate("CollectionDetail", { collectionId: created.id, name: created.name });
        return;
      }
      const target = notebooks.find(notebook => notebook.id === targetId);
      if (!target) return;
      const result = await append.mutateAsync({ collectionId: target.id, deckId: deck.id });
      const message = appendDeckMessage(result, target.name, t);
      show(message.detail ? `${message.title} ${message.detail}` : message.title, { type: "success", duration: 4000 });
      onClose();
    } catch (error) {
      const apiError = ApiError.from(error);
      if (apiError.code === "TIMEOUT") {
        // Tạo sổ không idempotent: máy chủ có thể vẫn đang chép -> làm mới danh sách, nhắc kiểm tra trước khi bấm lại
        void queryClient.invalidateQueries({ queryKey: collectionKeys.list });
        show(t("library.errTimeout"), { type: "error" });
        return;
      }
      const key = ERROR_KEYS[apiError.code];
      show(key ? t(key) : apiError.message, { type: "error" });
    }
  };

  return (
    <BottomSheet visible={deck !== null} onClose={close} title={deck ? t("library.addTitle", { title: deck.title }) : undefined} testID="add-deck">
      <ScrollView className="shrink" contentContainerClassName="gap-3 pb-3" keyboardShouldPersistTaps="handled">
        <AppText variant="caption">{t("library.addDesc", { count: deck?.item_count ?? 0 })}</AppText>
        <SegmentedControl
          options={[
            { value: "clone", label: t("library.modeClone") },
            { value: "append", label: t("library.modeAppend") },
          ]}
          value={mode}
          onChange={value => setMode(value === "append" ? "append" : "clone")}
          testID="deck-mode"
        />
        <AppText variant="caption">{t(mode === "clone" ? "library.modeCloneHint" : "library.modeAppendHint")}</AppText>

        {mode === "clone" ? (
          <Input label={t("library.cloneName")} value={name} onChangeText={setName} placeholder={deck?.title} maxLength={100} testID="deck-clone-name" />
        ) : collections.isPending ? (
          <ActivityIndicator color={theme.colors.textMuted} />
        ) : notebooks.length === 0 ? (
          <AppText variant="caption">{t("library.noNotebooks")}</AppText>
        ) : (
          <View className="overflow-hidden rounded-lg border border-border">
            {notebooks.map((notebook, index) => (
              <View key={notebook.id}>
                {index > 0 ? <Divider /> : null}
                <ListRow
                  title={notebook.name}
                  subtitle={t("library.wordCount", { count: notebook.visible_item_count ?? notebook.item_count })}
                  right={targetId === notebook.id ? <Check size={18} color={theme.colors.primary} /> : undefined}
                  onPress={() => setTargetId(notebook.id)}
                  testID={`deck-append-target-${index}`}
                />
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <View className="mt-3 flex-row justify-end gap-2">
        <Button label={t("common.cancel")} variant="outline" onPress={close} disabled={pending} testID="add-deck-cancel" />
        <Button
          label={pending ? t("library.copying") : t(mode === "clone" ? "library.submitClone" : "library.submitAppend")}
          onPress={() => void submit()}
          loading={pending}
          disabled={pending || (mode === "append" && !targetId)}
          testID="add-deck-submit"
        />
      </View>
    </BottomSheet>
  );
}
