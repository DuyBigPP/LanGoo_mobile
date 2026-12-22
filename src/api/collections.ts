import { api } from "@/api/client";
import type { Locale } from "@/i18n/messages/types";
import type {
  ArchivedResponseDto,
  CollectionDto,
  CollectionListResponseDto,
  CreateCollectionDto,
  DeckDto,
  DeckPreviewResponseDto,
  CreateItemDto,
  DeletedResponseDto,
  ItemListResponseDto,
  ItemResponseDto,
  UpdateCollectionDto,
  UpdateItemDto,
} from "@/types/api";

export interface FetchCollectionsParams {
  limit?: number;
  cursor?: string | null;
  profile_id?: string;
}

export async function fetchCollections(
  params: FetchCollectionsParams = {},
): Promise<CollectionListResponseDto> {
  const { data } = await api.get<CollectionListResponseDto>("/v1/collections", {
    params: {
      profile_id: params.profile_id ?? undefined,
      limit: params.limit ?? 100,
      cursor: params.cursor ?? undefined,
    },
  });
  return data;
}

export async function fetchCollection(id: string): Promise<CollectionDto> {
  const { data } = await api.get<CollectionDto>(`/v1/collections/${id}`);
  return data;
}

export async function createCollection(dto: CreateCollectionDto): Promise<CollectionDto> {
  const { data } = await api.post<CollectionDto>("/v1/collections", dto);
  return data;
}

export async function updateCollection(
  id: string,
  dto: UpdateCollectionDto,
): Promise<CollectionDto> {
  const { data } = await api.patch<CollectionDto>(`/v1/collections/${id}`, dto);
  return data;
}

export async function archiveCollection(id: string): Promise<ArchivedResponseDto> {
  const { data } = await api.delete<ArchivedResponseDto>(`/v1/collections/${id}`);
  return data;
}

export interface FetchItemsParams {
  language_id?: number;
  status?: string;
  limit?: number;
  cursor?: string | null;
}

export async function fetchCollectionItems(
  collectionId: string,
  params: FetchItemsParams = {},
): Promise<ItemListResponseDto> {
  const { data } = await api.get<ItemListResponseDto>(`/v1/collections/${collectionId}/items`, {
    params: {
      language_id: params.language_id ?? undefined,
      status: params.status ?? undefined,
      limit: params.limit ?? 20,
      cursor: params.cursor ?? undefined,
      // Kèm chữ + cách đọc của từng dòng -> không phải gọi chi tiết nghĩa cho mỗi dòng
      include: "display",
    },
  });
  return data;
}

export async function fetchDecks(languageId: number): Promise<{ data: DeckDto[] }> {
  const { data } = await api.get<{ data: DeckDto[] }>("/v1/collections/decks", { params: { language_id: languageId } });
  return data;
}

/** Xem trước các từ trong bộ mẫu, 50 từ mỗi trang. `uiLanguage` để API trả nghĩa đúng ngôn ngữ giao diện (chỗ này không trả sẵn cả hai). */
export async function fetchDeckPreview(deckId: string, cursor: string | null, uiLanguage: Locale): Promise<DeckPreviewResponseDto> {
  const { data } = await api.get<DeckPreviewResponseDto>(`/v1/collections/decks/${deckId}`, { params: { limit: 50, cursor: cursor ?? undefined, ui_language: uiLanguage } });
  return data;
}

/** Bộ lớn chép lâu nên chờ tới 90s (cả tạo sổ mới lẫn gộp vào sổ có sẵn). */
const DECK_COPY_TIMEOUT_MS = 90_000;

/** Sao chép bộ mẫu thành sổ tay mới. */
export async function cloneFromDeck(dto: { deck_id: string; name?: string }): Promise<CollectionDto> {
  const { data } = await api.post<CollectionDto>("/v1/collections/from-deck", dto, { timeout: DECK_COPY_TIMEOUT_MS });
  return data;
}

/** Nối bộ mẫu vào cuối sổ có sẵn — máy chủ tự bỏ qua từ đã có. */
export async function appendFromDeck(collectionId: string, deckId: string): Promise<{ added: number; skipped: number }> {
  const { data } = await api.post<{ added: number; skipped: number }>(`/v1/collections/${collectionId}/from-deck`, { deck_id: deckId }, { timeout: DECK_COPY_TIMEOUT_MS });
  return data;
}

/** Sổ đang chứa từng nghĩa (theo hồ sơ): `{ sense_id: [collection_id…] }`, mảng rỗng = chưa lưu. */
export async function fetchSavedSenses(profileId: string, senseIds: string[]): Promise<Record<string, string[]>> {
  const { data } = await api.get<{ data: { sense_id: string; saved_collection_ids: string[] }[] }>("/v1/me/saved-senses", {
    params: { profile_id: profileId, sense_ids: senseIds.join(",") },
  });
  return Object.fromEntries(data.data.map(entry => [entry.sense_id, entry.saved_collection_ids]));
}

export async function addCollectionItem(
  collectionId: string,
  dto: CreateItemDto,
): Promise<ItemResponseDto> {
  const { data } = await api.post<ItemResponseDto>(`/v1/collections/${collectionId}/items`, dto);
  return data;
}

export async function updateCollectionItem(
  collectionId: string,
  itemId: string,
  dto: UpdateItemDto,
): Promise<ItemResponseDto> {
  const { data } = await api.patch<ItemResponseDto>(
    `/v1/collections/${collectionId}/items/${itemId}`,
    dto,
  );
  return data;
}

export async function deleteCollectionItem(
  collectionId: string,
  itemId: string,
): Promise<DeletedResponseDto> {
  const { data } = await api.delete<DeletedResponseDto>(
    `/v1/collections/${collectionId}/items/${itemId}`,
  );
  return data;
}
