import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  type DragEndEvent,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Check,
  ChevronRight,
  CirclePlus,
  ClipboardCheck,
  GripVertical,
  Plus,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import type { QuestionNode, QuestionType } from "./types";
import {
  addChildQuestion,
  addParentQuestion,
  canHaveChildren,
  cloneQuestions,
  deleteQuestion,
  getQuestionNumber,
  type QuestionPatch,
  reorderParentQuestions,
  updateQuestion,
} from "./utils/questions";
import { loadQuestions, saveQuestions } from "./utils/storage";

const typeLabels: Record<QuestionType, string> = {
  "short-answer": "Short Answer",
  "true-false": "True/False",
};

function App() {
  const [questions, setQuestions] = useState<QuestionNode[]>(() => loadQuestions());
  const [submittedQuestions, setSubmittedQuestions] = useState<QuestionNode[] | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  useEffect(() => {
    saveQuestions(questions);
  }, [questions]);

  const questionCount = questions.length;
  const nestedCount = useMemo(() => countQuestions(questions), [questions]);

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) {
      return;
    }

    setQuestions((current) =>
      reorderParentQuestions(current, String(active.id), String(over.id)),
    );
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmittedQuestions(cloneQuestions(questions));
  };

  return (
    <main className="app-shell">
      <section className="workspace" aria-labelledby="page-title">
        <div className="app-header">
          <div>
            <p className="eyebrow">Infollion Task 5</p>
            <h1 id="page-title">Nested Form Builder</h1>
          </div>
          <div className="summary-strip" aria-label="Form summary">
            <span>{questionCount} parent</span>
            <span>{nestedCount} total</span>
          </div>
        </div>

        <form className="builder" onSubmit={handleSubmit}>
          <div className="toolbar" aria-label="Builder actions">
            <button
              className="primary-button"
              type="button"
              onClick={() => setQuestions((current) => addParentQuestion(current))}
            >
              <Plus size={18} aria-hidden="true" />
              Add New Question
            </button>
            <button className="secondary-button" type="submit" disabled={questions.length === 0}>
              <ClipboardCheck size={18} aria-hidden="true" />
              Submit Form
            </button>
          </div>

          {questions.length === 0 ? (
            <EmptyState onAdd={() => setQuestions((current) => addParentQuestion(current))} />
          ) : (
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext
                items={questions.map((question) => question.id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="question-list" aria-label="Parent questions">
                  {questions.map((question, index) => (
                    <SortableQuestion
                      key={question.id}
                      question={question}
                      path={[index]}
                      onUpdate={(id, patch) =>
                        setQuestions((current) => updateQuestion(current, id, patch))
                      }
                      onDelete={(id) =>
                        setQuestions((current) => deleteQuestion(current, id))
                      }
                      onAddChild={(id) =>
                        setQuestions((current) => addChildQuestion(current, id))
                      }
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          )}
        </form>
      </section>

      <aside className="preview-pane" aria-labelledby="preview-title">
        <div className="preview-header">
          <div>
            <p className="eyebrow">Submission Preview</p>
            <h2 id="preview-title">Review</h2>
          </div>
          {submittedQuestions ? (
            <span className="status-pill">
              <Check size={15} aria-hidden="true" />
              Submitted
            </span>
          ) : null}
        </div>

        {submittedQuestions && submittedQuestions.length > 0 ? (
          <QuestionPreview questions={submittedQuestions} />
        ) : (
          <div className="preview-empty">
            <ClipboardCheck size={34} aria-hidden="true" />
            <p>Submitted questions will appear here in hierarchy order.</p>
          </div>
        )}
      </aside>
    </main>
  );
}

type QuestionMutationHandlers = {
  onUpdate: (id: string, patch: QuestionPatch) => void;
  onDelete: (id: string) => void;
  onAddChild: (id: string) => void;
};

type QuestionEditorProps = QuestionMutationHandlers & {
  question: QuestionNode;
  path: number[];
  dragHandle?: ReactNode;
};

function SortableQuestion(props: Omit<QuestionEditorProps, "dragHandle">) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({
      id: props.question.id,
    });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={isDragging ? "sortable-row dragging" : "sortable-row"}
    >
      <QuestionEditor
        {...props}
        dragHandle={
          <button
            className="icon-button drag-handle"
            type="button"
            aria-label={`Drag ${getQuestionNumber(props.path)}`}
            title="Drag parent question"
            {...attributes}
            {...listeners}
          >
            <GripVertical size={18} aria-hidden="true" />
          </button>
        }
      />
    </div>
  );
}

function QuestionEditor({
  question,
  path,
  dragHandle,
  onUpdate,
  onDelete,
  onAddChild,
}: QuestionEditorProps) {
  const number = getQuestionNumber(path);
  const allowsChildren = canHaveChildren(question);

  return (
    <article className="question-card" aria-label={`${number} editor`}>
      <div className="question-main">
        <div className="number-column">
          {dragHandle}
          <span className="question-number">{number}</span>
        </div>

        <div className="question-fields">
          <label className="field-label">
            <span>Question</span>
            <input
              type="text"
              value={question.text}
              placeholder="Enter the question"
              onChange={(event) => onUpdate(question.id, { text: event.target.value })}
            />
          </label>

          <div className="field-grid">
            <label className="field-label">
              <span>Type</span>
              <select
                value={question.type}
                onChange={(event) =>
                  onUpdate(question.id, {
                    type: event.target.value as QuestionType,
                  })
                }
              >
                <option value="short-answer">Short Answer</option>
                <option value="true-false">True/False</option>
              </select>
            </label>

            {question.type === "true-false" ? (
              <fieldset className="answer-toggle">
                <legend>Answer</legend>
                <label>
                  <input
                    type="radio"
                    name={`answer-${question.id}`}
                    checked={question.answer === true}
                    onChange={() => onUpdate(question.id, { answer: true })}
                  />
                  True
                </label>
                <label>
                  <input
                    type="radio"
                    name={`answer-${question.id}`}
                    checked={question.answer === false}
                    onChange={() => onUpdate(question.id, { answer: false })}
                  />
                  False
                </label>
              </fieldset>
            ) : (
              <div className="short-answer-placeholder">Free text response</div>
            )}
          </div>

          <div className="question-actions">
            {allowsChildren ? (
              <button
                className="quiet-button"
                type="button"
                onClick={() => onAddChild(question.id)}
              >
                <CirclePlus size={17} aria-hidden="true" />
                Add Child Question
              </button>
            ) : null}
            <button
              className="danger-button"
              type="button"
              onClick={() => onDelete(question.id)}
            >
              <Trash2 size={17} aria-hidden="true" />
              Delete
            </button>
          </div>
        </div>
      </div>

      {question.children.length > 0 ? (
        <div className="child-list">
          {question.children.map((child, index) => (
            <QuestionEditor
              key={child.id}
              question={child}
              path={[...path, index]}
              onUpdate={onUpdate}
              onDelete={onDelete}
              onAddChild={onAddChild}
            />
          ))}
        </div>
      ) : null}
    </article>
  );
}

type QuestionPreviewProps = {
  questions: QuestionNode[];
  pathPrefix?: number[];
};

function QuestionPreview({ questions, pathPrefix = [] }: QuestionPreviewProps) {
  return (
    <ol className={pathPrefix.length === 0 ? "preview-list" : "preview-list nested"}>
      {questions.map((question, index) => {
        const path = [...pathPrefix, index];
        const number = getQuestionNumber(path);

        return (
          <li key={question.id} className="preview-item">
            <div className="preview-question">
              <span className="preview-number">{number}</span>
              <div>
                <p>{question.text.trim() || "Untitled question"}</p>
                <span>
                  {typeLabels[question.type]}
                  {question.type === "true-false"
                    ? `, answer: ${question.answer === true ? "True" : question.answer === false ? "False" : "Not selected"}`
                    : ""}
                </span>
              </div>
            </div>
            {question.children.length > 0 ? (
              <QuestionPreview questions={question.children} pathPrefix={path} />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="empty-state">
      <ChevronRight size={36} aria-hidden="true" />
      <h2>No questions yet</h2>
      <p>Start with a parent question, then add conditional child questions under True answers.</p>
      <button className="primary-button" type="button" onClick={onAdd}>
        <Plus size={18} aria-hidden="true" />
        Add New Question
      </button>
    </div>
  );
}

const countQuestions = (questions: QuestionNode[]): number =>
  questions.reduce((total, question) => total + 1 + countQuestions(question.children), 0);

export default App;
