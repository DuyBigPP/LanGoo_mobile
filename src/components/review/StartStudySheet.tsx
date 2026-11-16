import * as React from "react";
import { Animated, ScrollView, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Play, Sparkles } from "lucide-react-native";
import { ApiError } from "@/api/client";
import {
  AppText,
  BottomSheet,
  Button,
  Checkbox,
  Chip,
  ProgressBar,
  SegmentedControl,
  useToast,
} from "@/components/ui";
import { QUIZ_MIN_ITEMS, quizCountOptions } from "@/components/review/quiz-model";
import { useCreateQuizMutation, useStartQuizMutation } from "@/hooks/use-quizzes";
import { useT } from "@/i18n";
import type { RootStackParamList } from "@/navigation/types";
import { useTheme } from "@/theme";
import type { QuizQuestionType } from "@/types/api";

type RootNavigation = NativeStackNavigationProp<RootStackParamList>;
type StudyMode = "flashcard" | "quiz";

export interface StartStudySheetProps {
  visible: boolean;
  onClose: () => void;
  /** null = học tất cả sổ tay; itemCount = số từ của sổ, để báo điều kiện tạo quiz ngay trong sheet */
  collection: { id: string; name: string; itemCount?: number } | null;
}

/** Flashcard lấy cả hàng đợi đến hạn (API mặc định 20) — không cho chọn số câu. */
const FLASHCARD_LIMIT = 20;

/**
 * Quiz v2 — người dùng chọn 1–3 dạng câu hỏi (checkbox).
 * BE tự trộn luân phiên các dạng + tự trộn 3 dạng con trong slot trắc nghiệm;
 * không còn chọn độ khó / phong cách câu / ngữ cảnh.
 */
const QUESTION_TYPE_VALUES: QuizQuestionType[] = ["multiple_choice", "fill_blank", "matching"];
const QUESTION_TYPE_LABEL_KEYS: Record<QuizQuestionType, string> = {
  multiple_choice: "review.quizTypeMc",
  fill_blank: "review.quizTypeFill",
  matching: "review.quizTypeMatching",
};

/** Mã lỗi tạo quiz -> câu dễ hiểu; mã khác dùng câu chung của ApiError. */
const QUIZ_ERROR_KEYS: Record<string, string> = {
  QUIZ_SCOPE_CHANGED: "review.quizScopeChanged",
  AI_QUOTA_EXCEEDED: "review.aiQuotaExceeded",
  COLLECTION_NOT_FOUND: "review.collectionMissing",
  AI_PROVIDER_UNAVAILABLE: "review.quizProviderUnavailable",
};

/** Dòng mô tả đổi dần khi đang tạo đề (kiểu "thinking" của Claude) */
const GENERATING_STEP_KEYS = [
  "review.generatingStep1",
  "review.generatingStep2",
  "review.generatingStep3",
  "review.generatingStep4",
] as const;

/**
 * Bottom sheet bắt đầu phiên học (mirror web StartStudyDialog):
 * - Flashcard: mở màn lật thẻ với hàng đợi /srs/due.
 * - Quiz AI v2: chọn 1–3 dạng câu hỏi + số câu rồi mở phiên tương ứng.
 */
export function StartStudySheet({ visible, onClose, collection }: StartStudySheetProps) {
  const t = useT();
  const theme = useTheme();
  const { show } = useToast();
  const navigation = useNavigation<RootNavigation>();
  const createQuiz = useCreateQuizMutation();
  const startQuiz = useStartQuizMutation();

  const [mode, setMode] = React.useState<StudyMode>("flashcard");
  const [questionTypes, setQuestionTypes] = React.useState<QuizQuestionType[]>([
    "multiple_choice",
  ]);
  const [count, setCount] = React.useState<string>("20");
  const [cooldown, setCooldown] = React.useState(0);
  const [progress, setProgress] = React.useState(0);
  const [stepIndex, setStepIndex] = React.useState(0);
  /** Lỗi tạo quiz gần nhất — hiện ngay trong sheet (toast dễ trôi mất), như web */
  const [quizError, setQuizError] = React.useState<string | null>(null);

  const counts = quizCountOptions(collection?.itemCount);
  const tooFewWords = mode === "quiz" && counts.length === 0;
  // Số câu đang chọn vượt số từ của sổ -> hạ xuống mức cao nhất còn hợp lệ
  const effectiveCount = counts.includes(Number(count)) ? count : String(counts.at(-1) ?? count);

  /** Đang chờ BE sinh đề (create + start) */
  const generating = createQuiz.isPending || startQuiz.isPending;

  // Mở sheet -> về mặc định (mirror web)
  React.useEffect(() => {
    if (!visible) return;
    setMode("flashcard");
    setQuestionTypes(["multiple_choice"]);
    setCount("20");
    setCooldown(0);
    setProgress(0);
    setStepIndex(0);
    setQuizError(null);
  }, [visible]);

  // Thanh tiến trình thuần FE: chạy nhanh lúc đầu, chậm dần và giữ ở 90% tới khi BE xong
  // (không biết tiến độ thật -> chạm 90% rồi bò từ từ, xong mới nhảy 100%)
  React.useEffect(() => {
    if (!generating) {
      setProgress(0);
      setStepIndex(0);
      return;
    }
    setProgress(value => (value > 0 ? value : 4));
    const timer = setInterval(() => {
      setProgress(value => {
        if (value >= 90) return 90;
        const remaining = 90 - value;
        return Math.min(90, value + Math.max(0.35, remaining * 0.07));
      });
    }, 220);
    return () => clearInterval(timer);
  }, [generating]);

  // Dòng mô tả đổi dần để người dùng biết vẫn đang chạy
  React.useEffect(() => {
    if (!generating) return;
    const timer = setInterval(
      () => setStepIndex(index => (index + 1) % GENERATING_STEP_KEYS.length),
      2600,
    );
    return () => clearInterval(timer);
  }, [generating]);

  // Chữ "Đang tạo đề quiz…" nhấp nháy — thay cho class .shimmer-text của web
  const shimmer = React.useRef(new Animated.Value(1)).current;
  React.useEffect(() => {
    if (!generating) return;
    shimmer.setValue(1);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmer, { toValue: 0.35, duration: 900, useNativeDriver: true }),
        Animated.timing(shimmer, { toValue: 1, duration: 900, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [generating, shimmer]);

  // Dòng mô tả mờ đi rồi hiện lại mỗi lần đổi bước (thay cho fade-in của web)
  const stepFade = React.useRef(new Animated.Value(1)).current;
  React.useEffect(() => {
    if (!generating) return;
    stepFade.setValue(0);
    Animated.timing(stepFade, { toValue: 1, duration: 300, useNativeDriver: true }).start();
  }, [generating, stepIndex, stepFade]);

  // Đếm ngược khi máy chủ yêu cầu chờ giữa hai lần tạo quiz
  React.useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown(seconds => Math.max(0, seconds - 1)), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const modeOptions = React.useMemo(
    () => [
      { value: "flashcard", label: t("review.modeFlashcard") },
      { value: "quiz", label: t("review.modeQuiz") },
    ],
    [t],
  );

  const countOptions = counts.map(value => ({ value: String(value), label: t("review.questionCountValue", { count: value }) }));


  const toggleQuestionType = (value: QuizQuestionType, checked: boolean) => {
    setQuestionTypes(previous => {
      if (checked) return previous.includes(value) ? previous : [...previous, value];
      return previous.filter(item => item !== value);
    });
  };

  /** Cho thanh tiến trình chạy hết (100%) rồi mới đóng sheet cho mượt mắt */
  const finishWithProgress = async () => {
    setProgress(100);
    await new Promise(resolve => setTimeout(resolve, 320));
    onClose();
  };

  const handleStart = async () => {
    // Flashcard: lật thẻ từ hàng đợi ôn tập (/srs/due) — không cần chọn số câu
    if (mode === "flashcard") {
      onClose();
      navigation.navigate("Flashcard", { collectionId: collection?.id, limit: FLASHCARD_LIMIT });
      return;
    }

    if (questionTypes.length === 0) {
      setQuizError(t("review.pickAtLeastOneType"));
      return;
    }
    setQuizError(null);

    // Quiz AI: sinh đề từ bộ sưu tập rồi mở phiên học tương ứng
    try {
      const quiz = await createQuiz.mutateAsync({
        collection_id: collection?.id,
        question_count: Number(effectiveCount),
        question_types: questionTypes,
      });

      // Bấm đúp trong cooldown -> BE trả lại quiz cũ: vào thẳng phiên đang làm nếu có
      const inProgress = quiz.reused ? quiz.latest_session : null;
      if (inProgress?.id && inProgress.status === "in_progress") {
        show(t("review.quizReady"), { type: "success" });
        await finishWithProgress();
        navigation.navigate("QuizSession", { sessionId: inProgress.id });
        return;
      }

      const started = await startQuiz.mutateAsync(quiz.id);
      show(t("review.quizReady"), { type: "success" });
      await finishWithProgress();
      navigation.navigate("QuizSession", { sessionId: started.session.id });
    } catch (error) {
      const apiError = ApiError.from(error);
      if (apiError.code === "QUIZ_GENERATION_COOLDOWN") {
        const seconds = Number((apiError.details as { retry_after_s?: number } | undefined)?.retry_after_s ?? 15);
        setCooldown(seconds);
        setQuizError(t("review.quizCooldown", { seconds }));
        return;
      }
      if (apiError.code === "QUIZ_NOT_ENOUGH_ITEMS") {
        const details = apiError.details as { available?: number; required?: number } | undefined;
        setQuizError(t("review.quizNotEnoughItems", { available: details?.available ?? "?", required: details?.required ?? "?" }));
        return;
      }
      const key = QUIZ_ERROR_KEYS[apiError.code];
      setQuizError(key ? t(key) : apiError.message);
    }
  };

  // Đang tạo đề thì không cho đóng (nút X / bấm nền / nút back) để không mất tiến trình
  const handleClose = () => {
    if (generating) return;
    onClose();
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={handleClose}
      title={t("review.startTitle")}
      testID="start-study"
    >
      {generating ? (
        <View className="gap-5 py-4" testID="quiz-generating">
          <View className="items-center gap-2">
            <View className="h-12 w-12 items-center justify-center rounded-lg bg-primary-soft">
              <Sparkles size={24} color={theme.colors.primary} />
            </View>
            <Animated.View style={{ opacity: shimmer }}>
              <AppText variant="label" center>
                {t("review.generating")}
              </AppText>
            </Animated.View>
            <Animated.View style={{ opacity: stepFade }} testID="quiz-generating-step">
              <AppText variant="caption" size="xs" center>
                {t(GENERATING_STEP_KEYS[stepIndex])}
              </AppText>
            </Animated.View>
          </View>
          <View className="gap-2">
            <ProgressBar value={progress / 100} testID="quiz-generating-progress" />
            <View className="flex-row items-center justify-between">
              <AppText variant="caption" size="xs">
                {t("review.generatingHint")}
              </AppText>
              <AppText variant="caption" size="xs" testID="quiz-generating-percent">
                {`${Math.round(progress)}%`}
              </AppText>
            </View>
          </View>
        </View>
      ) : (
        <ScrollView
          className="shrink"
          contentContainerClassName="gap-3 pb-3"
          showsVerticalScrollIndicator={false}
        >
          <Chip>{collection?.name ?? t("review.allNotebooks")}</Chip>

          <View className="gap-1">
            <AppText variant="label">{t("review.mode")}</AppText>
            <SegmentedControl
              options={modeOptions}
              value={mode}
              onChange={value => setMode(value as StudyMode)}
              testID="start-study-mode"
            />
          </View>

          {tooFewWords ? (
            <View className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2" testID="quiz-too-few">
              <AppText variant="caption" color="danger">
                {t("review.quizTooFewWords", { count: collection?.itemCount ?? 0, min: QUIZ_MIN_ITEMS })}
              </AppText>
            </View>
          ) : mode === "quiz" ? (
            <>
              <View className="gap-1">
                <AppText variant="label">{t("review.questionTypes")}</AppText>
                <View
                  className="rounded-md border border-border bg-card px-2 py-1"
                >
                  {QUESTION_TYPE_VALUES.map(value => (
                    <Checkbox
                      key={value}
                      checked={questionTypes.includes(value)}
                      onCheckedChange={checked => toggleQuestionType(value, checked)}
                      label={t(QUESTION_TYPE_LABEL_KEYS[value])}
                      testID={`quiz-type-${value}`}
                    />
                  ))}
                </View>
              </View>

              <View className="gap-1">
                <AppText variant="label">{t("review.questionCount")}</AppText>
                <SegmentedControl
                  options={countOptions}
                  value={effectiveCount}
                  onChange={setCount}
                  testID="start-study-count"
                />
                {collection?.itemCount != null ? (
                  <AppText variant="caption" testID="quiz-words-hint">
                    {t("review.quizWordsHint", { count: collection.itemCount })}
                  </AppText>
                ) : null}
              </View>
              {quizError ? (
                <AppText variant="caption" color="danger" testID="quiz-error">
                  {quizError}
                </AppText>
              ) : null}
            </>
          ) : null}
        </ScrollView>
      )}

      <View className="mt-3 flex-row justify-end gap-2">
        {generating ? (
          <Button label={t("review.generating")} disabled loading testID="study-start" />
        ) : (
          <>
            <Button
              label={t("common.cancel")}
              variant="outline"
              onPress={onClose}
              testID="study-cancel"
            />
            <Button
              label={
                cooldown > 0 ? t("review.waiting", { seconds: cooldown }) : t("review.start")
              }
              icon={<Play size={16} color={theme.colors.onPrimary} />}
              onPress={() => void handleStart()}
              disabled={generating || cooldown > 0 || tooFewWords}
              loading={generating}
              testID="study-start"
            />
          </>
        )}
      </View>
    </BottomSheet>
  );
}
