import { fetchKanjiStrokeSvg } from "@/lib/kanji-stroke";

const SVG = '<svg viewBox="0 0 109 109"><path id="kvg:06c34-s1" d="M10,10 L90,10"/></svg>';
const reply = (status: number, body = "") => ({ ok: status === 200, status, text: async () => body });

describe("fetchKanjiStrokeSvg", () => {
  const fetchMock = jest.fn();
  beforeEach(() => {
    fetchMock.mockReset();
    globalThis.fetch = fetchMock;
  });

  it("rớt mạng một lần thì lần mở sau tải lại được", async () => {
    fetchMock.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(reply(200, SVG));
    expect(await fetchKanjiStrokeSvg("水")).toBeNull();
    expect((await fetchKanjiStrokeSvg("水"))?.paths).toHaveLength(1);
  });

  it("máy chủ lỗi tạm thời (503) thì lần mở sau tải lại được", async () => {
    fetchMock.mockResolvedValueOnce(reply(503)).mockResolvedValueOnce(reply(200, SVG));
    expect(await fetchKanjiStrokeSvg("火")).toBeNull();
    expect((await fetchKanjiStrokeSvg("火"))?.paths).toHaveLength(1);
  });

  it("chữ không có dữ liệu nét (404) thì không hỏi lại", async () => {
    fetchMock.mockResolvedValue(reply(404));
    await fetchKanjiStrokeSvg("々");
    await fetchKanjiStrokeSvg("々");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
