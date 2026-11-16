import { api } from "@/api/client";
import type { TagDto } from "@/types/api";

// ===== DTO chưa khai báo trong @/types/api — giữ tại đây (mirror web) =====

export interface TagListResponseDto {
  data: TagDto[];
  next_cursor: string | null;
}

export async function fetchTags(): Promise<TagListResponseDto> {
  const { data } = await api.get<TagListResponseDto>("/v1/tags");
  return data;
}
