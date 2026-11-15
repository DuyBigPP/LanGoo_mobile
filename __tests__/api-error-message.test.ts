import { friendlyMessage } from "@/lib/api-error-message";

/** Bảng dịch giả: chỉ biết vài khoá, khoá lạ trả lại chính nó (giống `translate` thật). */
const known: Record<string, string> = {
  "errors.codes.SRS_DAILY_LIMIT_REACHED": "Hết hạn mức hôm nay",
  "errors.tooManyRequests": "Thao tác quá nhanh",
  "errors.server": "Máy chủ lỗi",
  "errors.generic": "Có lỗi",
};
const t = (key: string) => known[key] ?? key;

describe("friendlyMessage", () => {
  it("mã đã biết -> câu của app, không dùng câu máy chủ", () => {
    expect(friendlyMessage(409, "SRS_DAILY_LIMIT_REACHED", "Daily limit reached", t)).toBe(
      "Hết hạn mức hôm nay",
    );
  });

  it("429 không có mã riêng -> câu của app", () => {
    expect(friendlyMessage(429, "RATE_LIMITED_X", "ThrottlerException: Too Many Requests", t)).toBe(
      "Thao tác quá nhanh",
    );
  });

  it("5xx -> câu của app", () => {
    expect(friendlyMessage(500, "INTERNAL_ERROR", "Internal server error", t)).toBe("Máy chủ lỗi");
  });

  it("lỗi nghiệp vụ có câu rõ nghĩa -> giữ câu máy chủ", () => {
    expect(friendlyMessage(409, "SOME_RULE", "Tên sổ tay đã tồn tại", t)).toBe(
      "Tên sổ tay đã tồn tại",
    );
  });

  it("câu mặc định của framework -> câu chung", () => {
    expect(friendlyMessage(404, "HTTP_ERROR", "Cannot GET /v1/x", t)).toBe("Có lỗi");
  });
});
