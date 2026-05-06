import { useCallback, useState } from "react";
import type {
  MainTopicInput,
  ScoreOptionInput,
  SubTopicInput,
  TemplateInput,
} from "./template-input.types";

export function useTemplateFormState(initial: TemplateInput) {
  const [form, setForm] = useState<TemplateInput>(initial);

  const updateForm = useCallback(<K extends keyof TemplateInput>(key: K, value: TemplateInput[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  }, []);

  const updateScoreOption = useCallback((scoreOptionIndex: number, patch: Partial<ScoreOptionInput>) => {
    setForm((prev) => ({
      ...prev,
      scoreOptions: prev.scoreOptions.map((option, k) =>
        k === scoreOptionIndex ? { ...option, ...patch } : option
      ),
    }));
  }, []);

  const addScoreOption = useCallback(() => {
    setForm((prev) => ({
      ...prev,
      scoreOptions: [
        ...prev.scoreOptions,
        {
          key: `score-${prev.scoreOptions.length + 1}`,
          label: "",
          value: 1,
          order: prev.scoreOptions.length,
        },
      ],
    }));
  }, []);

  const removeScoreOption = useCallback((scoreOptionIndex: number) => {
    setForm((prev) => ({
      ...prev,
      scoreOptions: prev.scoreOptions
        .filter((_, k) => k !== scoreOptionIndex)
        .map((option, order) => ({ ...option, order })),
    }));
  }, []);

  const updateMainTopic = useCallback((index: number, patch: Partial<MainTopicInput>) => {
    setForm((prev) => ({
      ...prev,
      mainTopics: prev.mainTopics.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    }));
  }, []);

  const updateSubTopic = useCallback(
    (mainTopicIndex: number, subTopicIndex: number, patch: Partial<SubTopicInput>) => {
      setForm((prev) => ({
        ...prev,
        mainTopics: prev.mainTopics.map((main, i) =>
          i === mainTopicIndex
            ? {
                ...main,
                subTopics: main.subTopics.map((sub, j) =>
                  j === subTopicIndex ? { ...sub, ...patch } : sub
                ),
              }
            : main
        ),
      }));
    },
    []
  );

  const addMainTopic = useCallback(() => {
    setForm((prev) => ({
      ...prev,
      mainTopics: [
        ...prev.mainTopics,
        {
          key: `main-topic-${prev.mainTopics.length + 1}`,
          title: "",
          description: "",
          weight: 0,
          order: prev.mainTopics.length,
          subTopics: [],
        },
      ],
    }));
  }, []);

  const removeMainTopic = useCallback((mainTopicIndex: number) => {
    setForm((prev) => ({
      ...prev,
      mainTopics: prev.mainTopics
        .filter((_, i) => i !== mainTopicIndex)
        .map((main, order) => ({ ...main, order })),
    }));
  }, []);

  const addSubTopic = useCallback((mainTopicIndex: number) => {
    setForm((prev) => ({
      ...prev,
      mainTopics: prev.mainTopics.map((main, i) =>
        i === mainTopicIndex
          ? {
              ...main,
              subTopics: [
                ...main.subTopics,
                {
                  key: `sub-topic-${main.subTopics.length + 1}`,
                  title: "",
                  description: "",
                  weight: 0,
                  order: main.subTopics.length,
                },
              ],
            }
          : main
      ),
    }));
  }, []);

  const removeSubTopic = useCallback((mainTopicIndex: number, subTopicIndex: number) => {
    setForm((prev) => ({
      ...prev,
      mainTopics: prev.mainTopics.map((main, i) =>
        i === mainTopicIndex
          ? {
              ...main,
              subTopics: main.subTopics
                .filter((_, j) => j !== subTopicIndex)
                .map((sub, order) => ({ ...sub, order })),
            }
          : main
      ),
    }));
  }, []);

  return {
    form,
    setForm,
    updateForm,
    updateScoreOption,
    addScoreOption,
    removeScoreOption,
    updateMainTopic,
    updateSubTopic,
    addMainTopic,
    removeMainTopic,
    addSubTopic,
    removeSubTopic,
  };
}
