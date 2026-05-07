import type { QuestionNode } from "../types";
import { loadQuestions, saveQuestions, STORAGE_KEY } from "./storage";

const storedQuestion: QuestionNode = {
  id: "stored",
  text: "Is this persisted?",
  type: "true-false",
  answer: true,
  children: [
    {
      id: "child",
      text: "Why?",
      type: "short-answer",
      answer: null,
      children: [],
    },
  ],
};

describe("storage utilities", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("hydrates valid saved questions", () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([storedQuestion]));

    expect(loadQuestions()).toEqual([storedQuestion]);
  });

  it("returns an empty draft when storage is empty", () => {
    expect(loadQuestions()).toEqual([]);
  });

  it("returns an empty draft when stored JSON is invalid", () => {
    localStorage.setItem(STORAGE_KEY, "{not-json");

    expect(loadQuestions()).toEqual([]);
  });

  it("saves questions to localStorage", () => {
    saveQuestions([storedQuestion]);

    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]")).toEqual([storedQuestion]);
  });
});
