import React from "react";
import { View } from "react-native";
import { G, Path, Text as SvgText } from "react-native-svg";
import { Check, Eraser, Undo2 } from "lucide-react-native";
import { InkCanvas } from "@/components/dictionary/handwriting/InkCanvas";
import { Switch } from "@/components/reusables/switch";
import { AppText, BottomSheet, Button } from "@/components/ui";
import { useT } from "@/i18n";
import { recognizeInk, type InkStroke } from "@/lib/kanji-ink";
import { fetchKanjiStrokeSvg, type KanjiStrokeSvg } from "@/lib/kanji-stroke";
import { strokeEndpoints, strokeMatches } from "@/lib/kanji-writing";
import { cn } from "@/lib/utils";
import { useTheme } from "@/theme";

/** Cạnh ô viết (px) */
const CANVAS_SIZE = 280;
/** Màu nét gợi ý — cùng màu highlight của bảng thứ tự nét (như web) */
const HINT_COLOR = "#ea4335";
/** Viết từ trí nhớ: chữ cần nằm trong chừng này gợi ý đầu của model nhận dạng */
const RECOGNIZE_TOP = 5;

type Feedback = { tone: "ok" | "warn"; text: string } | null;

/**
 * Luyện viết một chữ Hán (như web KanjiWritingDialog).
 * - "Hiện mẫu": mẫu KanjiVG mờ dưới tay, nét kế tiếp tô đỏ + số thứ tự; mỗi nét chấm ngay
 *   (sai vị trí/hướng/thứ tự thì nét không được giữ) -> học đúng thứ tự nét.
 * - Tắt mẫu: viết từ trí nhớ, đủ số nét thì model DaKanji (chạy trên máy) chấm chữ.
 */
export function KanjiWritingSheet({ literal, visible, onClose }: { literal: string; visible: boolean; onClose: () => void }) {
  const t = useT();
  const theme = useTheme();
  const [svg, setSvg] = React.useState<KanjiStrokeSvg | null | undefined>(undefined);
  const [strokes, setStrokes] = React.useState<InkStroke[]>([]);
  const [showGuide, setShowGuide] = React.useState(true);
  const [feedback, setFeedback] = React.useState<Feedback>(null);
  const [done, setDone] = React.useState(false);
  const [checking, setChecking] = React.useState(false);

  // Mở sheet / đổi chữ -> nạp mẫu (undefined = đang tải, null = không có dữ liệu)
  React.useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    setSvg(undefined);
    void fetchKanjiStrokeSvg(literal).then(data => {
      if (!cancelled) setSvg(data);
    });
    return () => {
      cancelled = true;
    };
  }, [visible, literal]);

  const reset = React.useCallback(() => {
    setStrokes([]);
    setFeedback(null);
    setDone(false);
  }, []);

  // Mở sheet / đổi chữ / bật-tắt mẫu -> viết lại từ đầu
  React.useEffect(() => {
    if (visible) reset();
  }, [visible, literal, showGuide, reset]);

  const paths = svg?.paths ?? [];
  const total = paths.length;
  // Mẫu ở hệ viewBox (KanjiVG 109×109) -> px của ô viết
  const scale = CANVAS_SIZE / Number(svg?.viewBox.split(/\s+/)[2] ?? 109);

  const grade = async (all: InkStroke[]) => {
    if (showGuide) {
      setDone(true);
      setFeedback({ tone: "ok", text: t("dict.writeCorrect") });
      return;
    }
    if (all.length !== total) {
      setFeedback({ tone: "warn", text: t("dict.writeCount", { drawn: all.length, total }) });
      return;
    }
    setChecking(true);
    try {
      const candidates = await recognizeInk(all);
      const ok = candidates.slice(0, RECOGNIZE_TOP).some(candidate => candidate.char === literal);
      if (ok) setDone(true);
      setFeedback(ok ? { tone: "ok", text: t("dict.writeCorrect") } : { tone: "warn", text: t("dict.writeUnlike") });
    } catch {
      setFeedback({ tone: "warn", text: t("dict.inkRecognizeError") });
    } finally {
      setChecking(false);
    }
  };

  const handleStroke = (stroke: InkStroke) => {
    const index = strokes.length;
    if (showGuide) {
      const model = paths[index] ? strokeEndpoints(paths[index]) : null;
      const expected = model && {
        start: { x: model.start.x * scale, y: model.start.y * scale },
        end: { x: model.end.x * scale, y: model.end.y * scale },
      };
      if (!expected || !strokeMatches(stroke, expected, CANVAS_SIZE)) {
        setFeedback({ tone: "warn", text: t("dict.writeWrongStroke", { n: index + 1 }) });
        return;
      }
    }
    const next = [...strokes, stroke];
    setStrokes(next);
    setFeedback(null);
    if (total > 0 && next.length >= total) void grade(next);
  };

  const undo = () => {
    setStrokes(previous => previous.slice(0, -1));
    setFeedback(null);
  };

  // Nét đã viết ẩn (thấy mực của người dùng), nét kế tiếp đỏ + số thứ tự ở đầu nét, còn lại mờ
  const nextIndex = done ? -1 : strokes.length;
  const nextStart = showGuide && paths[nextIndex] ? strokeEndpoints(paths[nextIndex]).start : null;
  const guide = showGuide ? (
    <G transform={`scale(${scale})`}>
      {paths.map((d, index) =>
        index < strokes.length ? null : (
          <Path
            key={index}
            d={d}
            fill="none"
            stroke={index === nextIndex ? HINT_COLOR : theme.colors.text}
            opacity={index === nextIndex ? 0.85 : 0.18}
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ),
      )}
      {nextStart ? (
        <SvgText x={nextStart.x - 4} y={nextStart.y - 3} fill={HINT_COLOR} fontSize={9} fontWeight="600">
          {nextIndex + 1}
        </SvgText>
      ) : null}
    </G>
  ) : null;

  return (
    <BottomSheet visible={visible} onClose={onClose} title={t("dict.writeTitle", { char: literal })} testID="kanji-writing">
      <View className="gap-3 pb-2">
        <AppText variant="caption">{t(showGuide ? "dict.writeHintGuide" : "dict.writeHintMemory")}</AppText>

        <View className="items-center">
          <InkCanvas
            size={CANVAS_SIZE}
            strokes={strokes}
            loadingModel={svg === undefined}
            busy={checking || done || !svg}
            onStrokeStart={() => setFeedback(null)}
            onStrokeEnd={handleStroke}
            underlay={guide}
          />
          {svg === null ? (
            <AppText variant="caption" center className="absolute top-1/2 px-4">
              {t("dict.strokeUnavailable")}
            </AppText>
          ) : null}
        </View>

        <View className="flex-row items-center justify-between gap-2">
          <AppText variant="caption" testID="writing-progress">
            {t("dict.writeProgress", { done: strokes.length, total })}
          </AppText>
          <View className="flex-row items-center gap-2">
            <AppText variant="caption">{t("dict.writeGuide")}</AppText>
            <Switch checked={showGuide} onCheckedChange={setShowGuide} accessibilityLabel={t("dict.writeGuide")} testID="writing-guide-toggle" />
          </View>
        </View>

        {/* Luôn giữ chỗ cho thông báo (đủ 2 dòng): sheet neo ở đáy, đổi chiều cao là ô viết nhảy lên/xuống giữa lúc đang viết */}
        <View className="min-h-[56px] justify-center">
          {feedback ? (
            <View
              className={cn("flex-row items-center gap-1.5 rounded-lg px-3 py-2", feedback.tone === "ok" ? "bg-primary/10" : "bg-destructive/10")}
              testID="writing-feedback"
            >
              {feedback.tone === "ok" ? <Check size={14} color={theme.colors.primary} /> : null}
              <AppText variant="caption" weight={feedback.tone === "ok" ? "semibold" : undefined} color={feedback.tone === "ok" ? "primary" : "danger"} className="flex-1">
                {feedback.text}
              </AppText>
            </View>
          ) : null}
        </View>

        <View className="flex-row flex-wrap items-center gap-2">
          <Button
            label={t("dict.inkUndo")}
            variant="outline"
            size="sm"
            icon={<Undo2 size={14} color={theme.colors.text} />}
            onPress={undo}
            disabled={strokes.length === 0 || done}
            testID="writing-undo"
          />
          <Button
            label={done ? t("dict.writeAgain") : t("dict.inkClear")}
            variant="outline"
            size="sm"
            icon={<Eraser size={14} color={theme.colors.text} />}
            onPress={reset}
            disabled={strokes.length === 0}
            testID="writing-reset"
          />
          {!showGuide && !done ? (
            <Button
              label={t("dict.writeCheck")}
              size="sm"
              icon={<Check size={14} color={theme.colors.onPrimary} />}
              onPress={() => void grade(strokes)}
              loading={checking}
              disabled={strokes.length === 0 || checking}
              className="ml-auto"
              testID="writing-check"
            />
          ) : null}
        </View>
      </View>
    </BottomSheet>
  );
}
