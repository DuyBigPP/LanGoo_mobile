import { api } from "@/api/client";
import type { ActivityDto } from "@/lib/stats";
import type { MeStatsDto } from "@/types/api";

/** Thống kê tổng hợp của tôi (streak, số thẻ, số lượt ôn...). */
export async function fetchMeStats(): Promise<MeStatsDto> {
  const { data } = await api.get<MeStatsDto>("/v1/me/stats");
  return data;
}

/** Lịch hoạt động theo ngày của một năm (múi giờ người dùng) — nguồn cho "Đã ôn hôm nay". */
export async function fetchActivity(year: number): Promise<ActivityDto> {
  const { data } = await api.get<ActivityDto>("/v1/me/activity", { params: { year } });
  return data;
}
