import React from "react";
import { View } from "react-native";
import { G, Path } from "react-native-svg";
import { RotateCcw } from "lucide-react-native";
import { InkCanvas } from "@/components/dictionary/handwriting/InkCanvas";
import { AppText, BottomSheet, Button } from "@/components/ui";
import { useT } from "@/i18n";
import type { InkStroke } from "@/lib/kanji-ink";
import { fetchKanjiStrokeSvg, type KanjiStrokeSvg } from "@/lib/kanji-stroke";
import { strokeEndpoints, strokeMatches } from "@/lib/kanji-writing";
import { useTheme } from "@/theme";

/** Cạnh ô viết (px) */
const CANVAS_SIZE = 280;

/**
 * Luyện viết chữ Hán theo thứ tự nét (như web KanjiWritingDialog): chữ mẫu mờ làm nền,
 * viết đúng nét thì nét mẫu hiện đậm lên, viết sai thì bỏ nét vừa vẽ và nhắc viết lại.
 */
export function KanjiWritingSheet({ literal, visible, onClose }: { literal: string; visible: boolean; onClose: () => void }) {
  const t = useT();
  const theme = useTheme();
  const [svg, setSvg] = React.useState<KanjiStrokeSvg | null>(null);
  /** Số nét đã viết đúng */
  const [step, setStep] = React.useState(0);
  const [wrong, setWrong] = React.useState(false);

  // Mở sheet / đổi chữ -> nạp nét mẫu và viết lại từ đầu
  React.useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    setSvg(null);
    setStep(0);
    setWrong(false);
    void fetchKanjiStrokeSvg(literal).then(data => {
      if (!cancelled) setSvg(data);
    });
    return () => {
      cancelled = true;
    };
  }, [visible, literal]);

  // Mẫu ở hệ viewBox (KanjiVG 109×109) -> đổi sang px của ô viết
  const scale = CANVAS_SIZE / Number(svg?.viewBox.split(/\s+/)[2] ?? 109);
  const paths = svg?.paths ?? [];
  const total = paths.length;
  const done = total > 0 && step >= total;

  const handleStroke = (stroke: InkStroke) => {
    if (done || !paths[step]) return;
    const model = strokeEndpoints(paths[step]);
    const expected = {
      start: { x: model.start.x * scale, y: model.start.y * scale },
      end: { x: model.end.x * scale, y: model.end.y * scale },
    };
    const ok = strokeMatches(stroke, expected, CANVAS_SIZE);
    setWrong(!ok);
    if (ok) setStep(count => count + 1);
  };

  const restart = () => {
    setStep(0);
    setWrong(false);
  };

  const pathProps = { fill: "none", strokeWidth: 4, strokeLinecap: "round", strokeLinejoin: "round" } as const;

  return (
    <BottomSheet visible={visible} onClose={onClose} title={t("dict.writeTitle", { kanji: literal })} testID="kanji-writing">
      <View className="items-center gap-3 pb-2">
        <AppText variant="caption" center color={wrong ? "danger" : "muted"} testID="kanji-writing-status">
          {done
            ? t("dict.writeDone")
            : wrong
              ? t("dict.writeWrong")
              : t("dict.writeHint", { current: Math.min(step + 1, total), total })}
        </AppText>
        {/* Nét người dùng không giữ lại (strokes rỗng): nét đúng được thay bằng nét mẫu đậm */}
        <InkCanvas
          size={CANVAS_SIZE}
          strokes={[]}
          loadingModel={!svg}
          busy={done}
          onStrokeStart={() => setWrong(false)}
          onStrokeEnd={handleStroke}
          underlay={
            <G transform={`scale(${scale})`}>
              <Path d={paths.join(" ")} stroke={theme.colors.text} opacity={0.15} {...pathProps} />
              {paths.slice(0, step).map((d, index) => (
                <Path key={index} d={d} stroke={theme.colors.primary} {...pathProps} />
              ))}
            </G>
          }
        />
        <Button
          label={t("dict.writeReset")}
          variant="outline"
          size="sm"
          icon={<RotateCcw size={16} color={theme.colors.text} />}
          onPress={restart}
          disabled={step === 0}
          testID="kanji-writing-reset"
        />
      </View>
    </BottomSheet>
  );
}
