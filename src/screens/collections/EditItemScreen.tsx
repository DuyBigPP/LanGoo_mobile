import * as React from "react";
import { KeyboardAvoidingView, Platform, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { ApiError } from "@/api/client";
import { AppText, Button, Card, EmptyState, Input, Screen, Skeleton, useToast } from "@/components/ui";
import { SpeakButton } from "@/components/domain/SpeakButton";
import { WordCell } from "@/components/domain/WordCell";
import { TagPicker } from "@/components/collections/TagPicker";
import { useCollectionItemsQuery, useUpdateItemMutation } from "@/hooks/use-collections";
import { useT } from "@/i18n";
import type { RootStackParamList } from "@/navigation/types";

type Props = NativeStackScreenProps<RootStackParamList, "EditItem">;

/**
 * Sửa một từ trong sổ tay: ghi chú + tag (như web EditItemDialog).
 * Tìm item bằng cách quét các trang của useCollectionItemsQuery (tự nạp tiếp nếu ở trang sau).
 */
export function EditItemScreen({ navigation, route }: Props) {
  const { collectionId, itemId } = route.params;
  const t = useT();
  const { show } = useToast();

  const itemsQuery = useCollectionItemsQuery(collectionId, {});
  const updateItem = useUpdateItemMutation(collectionId);

  const items = React.useMemo(
    () => itemsQuery.data?.pages.flatMap(page => page.data) ?? [],
    [itemsQuery.data],
  );
  const item = items.find(entry => entry.id === itemId) ?? null;

  const card = item?.display;

  const [note, setNote] = React.useState("");
  const [tagIds, setTagIds] = React.useState<string[]>([]);
  const hydratedRef = React.useRef(false);

  // Item có thể nằm ở trang sau — nạp tiếp cho tới khi thấy (mirror hành vi "tìm trong cache")
  React.useEffect(() => {
    if (item || !itemsQuery.hasNextPage || itemsQuery.isFetchingNextPage || itemsQuery.isFetchNextPageError) return;
    void itemsQuery.fetchNextPage();
  }, [item, itemsQuery]);

  // Điền sẵn giá trị khi tìm thấy item (chỉ một lần, tránh ghi đè lúc đang gõ)
  React.useEffect(() => {
    if (!item || hydratedRef.current) return;
    setNote(item.note ?? "");
    setTagIds(item.tag_ids);
    hydratedRef.current = true;
  }, [item]);

  const handleSave = async () => {
    if (!item) return;
    try {
      await updateItem.mutateAsync({ itemId: item.id, patch: { note: note.trim() || null, tag_ids: tagIds } });
      show(t("study.editSaved"), { type: "success" });
      navigation.goBack();
    } catch (err) {
      show(ApiError.from(err).message, { type: "error" });
    }
  };

  if (!item && itemsQuery.isError) {
    return (
      <Screen title={t("study.editItem")} onBack={() => navigation.goBack()} testID="edit-item">
        <Card className="gap-2">
          <AppText variant="caption" center>
            {t("study.loadError")}
          </AppText>
          <Button
            label={t("common.retry")}
            variant="outline"
            size="sm"
            onPress={() => void itemsQuery.refetch()}
            className="self-center"
            testID="edit-item-retry"
          />
        </Card>
      </Screen>
    );
  }

  // Đang tải / chưa tìm thấy item
  if (itemsQuery.isPending || (!item && itemsQuery.hasNextPage)) {
    return (
      <Screen title={t("study.editItem")} onBack={() => navigation.goBack()} testID="edit-item">
        <View className="gap-3">
          <Card className="gap-2">
            <Skeleton height={22} width="45%" />
            <Skeleton height={14} width="65%" />
          </Card>
          <Card className="gap-2">
            <Skeleton height={44} width="100%" />
            <Skeleton height={44} width="100%" />
          </Card>
        </View>
      </Screen>
    );
  }

  if (!item) {
    return (
      <Screen title={t("study.editItem")} onBack={() => navigation.goBack()} testID="edit-item">
        <Card>
          <EmptyState
            title={t("study.itemNotFound")}
            actionLabel={t("study.backToStudy")}
            onAction={() => navigation.goBack()}
            testID="edit-item-not-found"
          />
        </Card>
      </Screen>
    );
  }

  return (
    <KeyboardAvoidingView
      className="flex-1"
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <Screen
        title={t("study.editItem")}
        onBack={() => navigation.goBack()}
        scroll
        contentClassName="gap-4"
        testID="edit-item"
      >
        {/* Mặt từ (chữ + cách đọc có sẵn trong item.display) */}
        <Card>
          <WordCell
            surface={card?.lemma ?? "…"}
            reading={card?.reading ?? undefined}
            langCode="ja"
            right={
              card?.lemma ? (
                <SpeakButton text={card.lemma} lang="ja" testID="edit-item-speak" />
              ) : undefined
            }
          />
          <AppText variant="caption" className="mt-2">
            {t("study.editItemDesc")}
          </AppText>
        </Card>

        <Card className="gap-3">
          <Input
            label={t("study.noteLabel")}
            value={note}
            onChangeText={setNote}
            placeholder={t("study.notePlaceholder")}
            multiline
            numberOfLines={3}
            maxLength={500}
            testID="edit-item-note"
          />
        </Card>

        {/* Tag của từ (mirror web EditItemDialog: chọn/bỏ tag) */}
        <View className="gap-1" testID="edit-item-tags">
          <AppText variant="label">Tag</AppText>
          <TagPicker selectedIds={tagIds} onChange={setTagIds} />
        </View>

        <Button
          label={t("common.saveChanges")}
          onPress={() => void handleSave()}
          loading={updateItem.isPending}
          disabled={updateItem.isPending}
          fullWidth
          testID="edit-item-save"
        />
      </Screen>
    </KeyboardAvoidingView>
  );
}
