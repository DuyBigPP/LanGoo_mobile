import * as React from "react";
import type { useCollectionItemsQuery } from "@/hooks/use-collections";
import type { ItemResponseDto } from "@/types/api";

export type CollectionSortKey = "added_desc" | "added_asc" | "az";

/**
 * Sắp xếp các từ trong sổ tay: mới nhất / cũ nhất / A–Z (theo cách đọc trong `item.display` — items đã xin
 * `include=display`, không gọi /v1/senses/:id cho từng từ). Chọn A–Z thì tự nạp nốt các trang còn lại để sắp đúng (mirror web).
 */
export function useSortedCollectionItems(
  itemsQuery: ReturnType<typeof useCollectionItemsQuery>,
  sort: CollectionSortKey,
): { items: ItemResponseDto[]; sortedItems: ItemResponseDto[] } {
  const items = React.useMemo(
    () => itemsQuery.data?.pages.flatMap(page => page.data) ?? [],
    [itemsQuery.data],
  );

  const sortedItems = React.useMemo(() => {
    const decorated = items.map(item => ({
      item,
      key: (item.display?.reading ?? item.display?.lemma ?? item.meaning_vi).toLowerCase(),
      time: new Date(item.created_at).getTime(),
    }));
    if (sort === "az") decorated.sort((a, b) => a.key.localeCompare(b.key, "ja"));
    else if (sort === "added_asc") decorated.sort((a, b) => a.time - b.time);
    else decorated.sort((a, b) => b.time - a.time);
    return decorated.map(entry => entry.item);
  }, [items, sort]);

  React.useEffect(() => {
    // isFetchNextPageError: trang kế lỗi thì dừng, nếu không effect sẽ gọi lại API liên tục
    if (sort !== "az" || !itemsQuery.hasNextPage || itemsQuery.isFetchingNextPage || itemsQuery.isFetchNextPageError) return;
    void itemsQuery.fetchNextPage();
  }, [sort, itemsQuery]);

  return { items, sortedItems };
}
