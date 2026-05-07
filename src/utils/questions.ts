import type { QuestionNode, QuestionType } from "../types";

export type QuestionPatch = Partial<Pick<QuestionNode, "text" | "type" | "answer">>;

export const createQuestion = (): QuestionNode => ({
  id: createId(),
  text: "",
  type: "short-answer",
  answer: null,
  children: [],
});

export const addParentQuestion = (questions: QuestionNode[]): QuestionNode[] => [
  ...questions,
  createQuestion(),
];

export const addChildQuestion = (
  questions: QuestionNode[],
  parentId: string,
): QuestionNode[] =>
  mapQuestions(questions, (question) => {
    if (question.id !== parentId || !canHaveChildren(question)) {
      return question;
    }

    return {
      ...question,
      children: [...question.children, createQuestion()],
    };
  });

export const updateQuestion = (
  questions: QuestionNode[],
  id: string,
  patch: QuestionPatch,
): QuestionNode[] =>
  mapQuestions(questions, (question) => {
    if (question.id !== id) {
      return question;
    }

    const nextType = patch.type ?? question.type;
    const nextAnswer =
      nextType === "true-false"
        ? patch.answer === undefined
          ? question.answer
          : patch.answer
        : null;

    const next: QuestionNode = {
      ...question,
      ...patch,
      type: nextType,
      answer: nextAnswer,
    };

    return shouldKeepChildren(question, next) ? next : { ...next, children: [] };
  });

export const deleteQuestion = (questions: QuestionNode[], id: string): QuestionNode[] =>
  questions
    .filter((question) => question.id !== id)
    .map((question) => ({
      ...question,
      children: deleteQuestion(question.children, id),
    }));

export const reorderParentQuestions = (
  questions: QuestionNode[],
  activeId: string,
  overId: string,
): QuestionNode[] => {
  const oldIndex = questions.findIndex((question) => question.id === activeId);
  const newIndex = questions.findIndex((question) => question.id === overId);

  if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) {
    return questions;
  }

  const next = [...questions];
  const [moved] = next.splice(oldIndex, 1);
  next.splice(newIndex, 0, moved);
  return next;
};

export const getQuestionNumber = (path: number[]): string =>
  `Q${path.map((index) => index + 1).join(".")}`;

export const canHaveChildren = (question: QuestionNode): boolean =>
  question.type === "true-false" && question.answer === true;

export const cloneQuestions = (questions: QuestionNode[]): QuestionNode[] =>
  questions.map((question) => ({
    ...question,
    children: cloneQuestions(question.children),
  }));

export const normalizeQuestionTree = (value: unknown): QuestionNode[] => {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map(normalizeQuestion)
    .filter((question): question is QuestionNode => question !== null);
};

const normalizeQuestion = (value: unknown): QuestionNode | null => {
  if (!isRecord(value)) {
    return null;
  }

  const type = normalizeQuestionType(value.type);
  const answer =
    type === "true-false" && typeof value.answer === "boolean" ? value.answer : null;
  const children = canStoreChildren(type, answer)
    ? normalizeQuestionTree(value.children)
    : [];

  return {
    id: typeof value.id === "string" && value.id.trim() ? value.id : createId(),
    text: typeof value.text === "string" ? value.text : "",
    type,
    answer,
    children,
  };
};

const normalizeQuestionType = (value: unknown): QuestionType =>
  value === "true-false" ? "true-false" : "short-answer";

const canStoreChildren = (type: QuestionType, answer: boolean | null): boolean =>
  type === "true-false" && answer === true;

const shouldKeepChildren = (previous: QuestionNode, next: QuestionNode): boolean =>
  previous.children.length === 0 || canHaveChildren(next);

const mapQuestions = (
  questions: QuestionNode[],
  mapper: (question: QuestionNode) => QuestionNode,
): QuestionNode[] => {
  let changed = false;
  const nextQuestions = questions.map((question) => {
    const mapped = mapper(question);

    if (mapped !== question) {
      changed = true;
      return mapped;
    }

    const children = mapQuestions(question.children, mapper);
    if (children !== question.children) {
      changed = true;
      return { ...question, children };
    }

    return question;
  });

  return changed ? nextQuestions : questions;
};

const createId = (): string => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `question-${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;
