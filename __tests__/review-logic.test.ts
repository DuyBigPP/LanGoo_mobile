import { pickCurrentItem } from "@/components/review/quiz-model";
import { todaySrsReviews } from "@/lib/stats";

describe("pickCurrentItem", () => {
  const items = [
    { id: "a", answered: true },
    { id: "b", answered: false },
    { id: "c", answered: false },
  ];

  it("lấy câu chưa trả lời đầu tiên", () => {
    expect(pickCurrentItem(items, new Set(), null)?.id).toBe("b");
  });

  it("giữ câu vừa trả lời trong lúc đang hiện đúng/sai", () => {
    expect(pickCurrentItem(items, new Set(), "a")?.id).toBe("a");
  });

  it("bỏ qua câu bị máy chủ tạm nghỉ", () => {
    expect(pickCurrentItem(items, new Set(["b"]), null)?.id).toBe("c");
  });

  it("hết câu thì trả null", () => {
    expect(pickCurrentItem([{ id: "a", answered: true }], new Set(), null)).toBeNull();
  });
});

describe("todaySrsReviews", () => {
  it("lấy review_count của đúng ngày hôm nay", () => {
    const activity = {
      today: "2026-11-15",
      days: [
        { date: "2026-11-14", review_count: 7 },
        { date: "2026-11-15", review_count: 3 },
      ],
    };
    expect(todaySrsReviews(activity)).toBe(3);
  });

  it("chưa có dữ liệu thì bằng 0", () => {
    expect(todaySrsReviews(undefined)).toBe(0);
  });
});
