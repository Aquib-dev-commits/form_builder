import type { QuestionNode } from "../types";
import {
  addChildQuestion,
  addParentQuestion,
  deleteQuestion,
  getQuestionNumber,
  reorderParentQuestions,
  updateQuestion,
} from "./questions";

let testId = 0;

const question = (overrides: Partial<QuestionNode> = {}): QuestionNode => ({
  id: overrides.id ?? `test-question-${testId++}`,
  text: overrides.text ?? "",
  type: overrides.type ?? "short-answer",
  answer: overrides.answer ?? null,
  children: overrides.children ?? [],
});

describe("question utilities", () => {
  it("adds parent questions", () => {
    const questions = addParentQuestion([]);

    expect(questions).toHaveLength(1);
    expect(questions[0]).toMatchObject({
      text: "",
      type: "short-answer",
      answer: null,
      children: [],
    });
  });

  it("adds child questions only to true True/False questions", () => {
    const questions = [
      question({ id: "parent", type: "true-false", answer: true }),
      question({ id: "short" }),
    ];

    const withChild = addChildQuestion(questions, "parent");
    const unchangedShort = addChildQuestion(questions, "short");

    expect(withChild[0].children).toHaveLength(1);
    expect(unchangedShort[1].children).toHaveLength(0);
  });

  it("deletes a question and its descendants", () => {
    const questions = [
      question({
        id: "parent",
        children: [question({ id: "child", children: [question({ id: "grandchild" })] })],
      }),
      question({ id: "sibling" }),
    ];

    expect(deleteQuestion(questions, "parent")).toEqual([question({ id: "sibling" })]);
  });

  it("deletes a nested child without deleting siblings", () => {
    const questions = [
      question({
        id: "parent",
        children: [question({ id: "child-a" }), question({ id: "child-b" })],
      }),
    ];

    const next = deleteQuestion(questions, "child-a");

    expect(next[0].children.map((child) => child.id)).toEqual(["child-b"]);
  });

  it("derives hierarchical question numbers from position paths", () => {
    expect(getQuestionNumber([0])).toBe("Q1");
    expect(getQuestionNumber([0, 0])).toBe("Q1.1");
    expect(getQuestionNumber([1, 2, 3])).toBe("Q2.3.4");
  });

  it("clears children when type changes away from True/False", () => {
    const questions = [
      question({
        id: "parent",
        type: "true-false",
        answer: true,
        children: [question({ id: "child" })],
      }),
    ];

    const next = updateQuestion(questions, "parent", { type: "short-answer" });

    expect(next[0]).toMatchObject({
      type: "short-answer",
      answer: null,
      children: [],
    });
  });

  it("clears children when a True/False answer is no longer true", () => {
    const questions = [
      question({
        id: "parent",
        type: "true-false",
        answer: true,
        children: [question({ id: "child" })],
      }),
    ];

    const next = updateQuestion(questions, "parent", { answer: false });

    expect(next[0].children).toEqual([]);
  });

  it("reorders parent questions while preserving descendants", () => {
    const questions = [
      question({ id: "a", children: [question({ id: "a-child" })] }),
      question({ id: "b" }),
      question({ id: "c" }),
    ];

    const next = reorderParentQuestions(questions, "a", "c");

    expect(next.map((item) => item.id)).toEqual(["b", "c", "a"]);
    expect(next[2].children.map((child) => child.id)).toEqual(["a-child"]);
  });
});
