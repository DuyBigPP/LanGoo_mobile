import { useQuery } from "@tanstack/react-query";
import { fetchTags } from "@/api/tags";

export const tagKeys = {
  list: ["tags"] as const,
};

/** Danh sách tag của người dùng (port từ web `use-tags`). */
export function useTagsQuery(enabled = true) {
  return useQuery({
    queryKey: tagKeys.list,
    queryFn: fetchTags,
    enabled,
    staleTime: 60_000,
  });
}
