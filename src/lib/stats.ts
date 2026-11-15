/** Phần của /v1/me/activity mà màn Hồ sơ cần. */
export interface ActivityDto {
  /** YYYY-MM-DD theo múi giờ người dùng */
  today: string;
  days: { date: string; review_count: number }[];
}

/**
 * Số lượt ôn SRS hôm nay của cả tài khoản (gồm thẻ mới / đang học / ôn lại, không gồm quiz).
 * Khác `srs.reviews_today` — số đó chỉ để tính hạn mức của một hồ sơ.
 */
export function todaySrsReviews(activity: ActivityDto | undefined): number {
  return activity?.days.find(day => day.date === activity.today)?.review_count ?? 0;
}
