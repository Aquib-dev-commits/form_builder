export type QuestionType = "short-answer" | "true-false";

export type QuestionNode = {
  id: string;
  text: string;
  type: QuestionType;
  answer: boolean | null;
  children: QuestionNode[];
};
