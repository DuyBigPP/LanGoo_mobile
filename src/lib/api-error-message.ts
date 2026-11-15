/** Câu mặc định của framework phía máy chủ (tiếng Anh, lộ đường dẫn) — không đưa cho người dùng. */
const RAW_SERVER_MESSAGE =
  /^Cannot (GET|POST|PUT|PATCH|DELETE) |internal server error|too many requests|throttler|^(Unauthorized|Forbidden|Bad Request|Not Found)$/i;

/**
 * Thông báo lỗi hiện cho người dùng (cùng quy tắc với web):
 * mã đã biết -> câu của app; 429/5xx -> câu của app; lỗi nghiệp vụ có câu rõ nghĩa -> giữ câu máy chủ.
 * `t` trả lại chính khoá khi không có bản dịch.
 */
export function friendlyMessage(
  status: number,
  code: string,
  serverMessage: string | undefined,
  t: (key: string) => string,
): string {
  const known = `errors.codes.${code}`;
  const localized = t(known);
  if (localized !== known) return localized;
  if (status === 429) return t("errors.tooManyRequests");
  if (status >= 500) return t("errors.server");
  if (serverMessage && !RAW_SERVER_MESSAGE.test(serverMessage)) return serverMessage;
  return t("errors.generic");
}
