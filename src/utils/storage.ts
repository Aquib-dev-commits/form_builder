import type { QuestionNode } from "../types";
import { normalizeQuestionTree } from "./questions";

export const STORAGE_KEY = "infollion:nested-form:v1";

export const loadQuestions = (storage: Storage = window.localStorage): QuestionNode[] => {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    return raw ? normalizeQuestionTree(JSON.parse(raw)) : [];
  } catch {
    return [];
  }
};

export const saveQuestions = (
  questions: QuestionNode[],
  storage: Storage = window.localStorage,
): void => {
  storage.setItem(STORAGE_KEY, JSON.stringify(questions));
};
