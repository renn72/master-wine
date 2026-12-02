import { useEffect, useState } from "react"

import {
  ArrowClockwiseIcon,
  CaretDownIcon,
  CheckIcon,
  CopyIcon,
  TimerIcon,
  TrashIcon,
} from "@phosphor-icons/react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"
import { examWines, type ExamWine } from "@/data/wines"
import { examQuestions, type ExamQuestion } from "@/data/questions"
import {
  deleteEvaluation,
  deleteQuestionAnswer,
  getEvaluations,
  getQuestionAnswers,
  saveEvaluation,
  saveQuestionAnswer,
  type EvaluationRecord,
  type QuestionAnswerRecord,
  type SaveEvaluationInput,
  type SaveQuestionAnswerInput,
} from "@/lib/evaluation-db"

const initialNote = {
  varietyOrigin: "",
  quality: "",
  winemaking: "",
  commercialPotential: "",
}

const TIMER_SECONDS = 600

const wineById = new Map<number, ExamWine>(examWines.map((w) => [w.id, w]))

function pickRandomWine(currentId?: number): ExamWine {
  let next = examWines[Math.floor(Math.random() * examWines.length)]
  while (next.id === currentId) {
    next = examWines[Math.floor(Math.random() * examWines.length)]
  }
  return next
}

function pickRandomQuestion(currentId?: number): ExamQuestion {
  let next = examQuestions[Math.floor(Math.random() * examQuestions.length)]
  while (next.id === currentId) {
    next = examQuestions[Math.floor(Math.random() * examQuestions.length)]
  }
  return next
}

function formatTime(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
}

function formatDateTime(timestamp: number) {
  return new Date(timestamp).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  })
}

function formatEvaluationText(record: EvaluationRecord) {
  const answers: Array<[string, string]> = [
    ["Variety & Origin", record.answers.varietyOrigin],
    ["Quality", record.answers.quality],
    ["Winemaking", record.answers.winemaking],
    ["Commercial Potential", record.answers.commercialPotential],
  ]

  const lines = [
    "Wine Evaluation",
    `Date: ${formatDateTime(record.timestamp)}`,
    `Wine: ${record.wine.name}`,
    `Exam: ${record.wine.exam} ${record.wine.year}`,
    `Time taken: ${
      record.timeTakenMs === null
        ? "—"
        : formatTime(Math.floor(record.timeTakenMs / 1000))
    }`,
    "",
  ]

  for (const [label, value] of answers) {
    lines.push(`${label}:`, value.trim() || "—", "")
  }

  return lines.join("\n").trim()
}

function formatQuestionAnswerText(record: QuestionAnswerRecord) {
  const wines = record.wineIds
    .map((id) => wineById.get(id)?.wine)
    .filter((name): name is string => name !== undefined)

  return [
    "Exam Question",
    `Date: ${formatDateTime(record.timestamp)}`,
    `Exam: ${record.question.exam} ${record.question.year}`,
    `Paper: ${record.question.paper}`,
    `Question: ${record.question.text}`,
    `Wines: ${wines.length > 0 ? wines.join("; ") : "—"}`,
    `Time taken: ${
      record.timeTakenMs === null
        ? "—"
        : formatTime(Math.floor(record.timeTakenMs / 1000))
    }`,
    "",
    "Answer:",
    record.answer.trim() || "—",
  ]
    .join("\n")
    .trim()
}

function CopyButton({ onCopy }: { onCopy: () => Promise<void> }) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    try {
      await onCopy()
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch (error) {
      console.error("Failed to copy", error)
    }
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={handleCopy}
      aria-label="Copy to clipboard"
    >
      {copied ? <CheckIcon className="text-primary" /> : <CopyIcon />}
    </Button>
  )
}

function EvaluationItem({
  record,
  onDelete,
}: {
  record: EvaluationRecord
  onDelete: (id: number) => void
}) {
  const [open, setOpen] = useState(false)

  const answers: Array<[string, string]> = [
    ["Variety & Origin", record.answers.varietyOrigin],
    ["Quality", record.answers.quality],
    ["Winemaking", record.answers.winemaking],
    ["Commercial Potential", record.answers.commercialPotential],
  ]

  function handleDelete() {
    if (record.id !== undefined) {
      onDelete(record.id)
    }
  }

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <div className="overflow-hidden rounded-lg ring-1 ring-foreground/10">
        <CollapsibleTrigger className="flex w-full items-center gap-4 px-4 py-3 text-left transition-colors hover:bg-muted/50">
          <span className="shrink-0 text-xs text-muted-foreground">
            {formatDateTime(record.timestamp)}
          </span>
          <span className="min-w-0 flex-1 truncate text-sm font-medium">
            {record.wine.name}
          </span>
          <CaretDownIcon
            className={`size-4 shrink-0 text-muted-foreground transition-transform duration-200 ${
              open ? "rotate-180" : ""
            }`}
          />
        </CollapsibleTrigger>
        <CollapsibleContent className="border-t border-border px-4 py-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span>
                {record.wine.year} &middot; {record.wine.exam}
              </span>
              <span>
                Time taken:{" "}
                {record.timeTakenMs === null
                  ? "—"
                  : formatTime(Math.floor(record.timeTakenMs / 1000))}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <CopyButton
                onCopy={() =>
                  navigator.clipboard.writeText(formatEvaluationText(record))
                }
              />
              <Button
                variant="ghost"
                size="icon"
                onClick={handleDelete}
                aria-label="Delete evaluation"
              >
                <TrashIcon className="hover:text-destructive" />
              </Button>
            </div>
          </div>
          <div className="mt-4 flex flex-col gap-3">
            {answers.map(([label, value]) => (
              <div key={label}>
                <p className="text-xs font-medium">{label}</p>
                <p className="mt-0.5 text-sm whitespace-pre-wrap">{value}</p>
              </div>
            ))}
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  )
}

function QuestionAnswerItem({
  record,
  onDelete,
}: {
  record: QuestionAnswerRecord
  onDelete: (id: number) => void
}) {
  const [open, setOpen] = useState(false)

  const wines = record.wineIds
    .map((id) => wineById.get(id))
    .filter((wine): wine is ExamWine => wine !== undefined)

  function handleDelete() {
    if (record.id !== undefined) {
      onDelete(record.id)
    }
  }

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <div className="overflow-hidden rounded-lg ring-1 ring-foreground/10">
        <CollapsibleTrigger className="flex w-full items-center gap-4 px-4 py-3 text-left transition-colors hover:bg-muted/50">
          <span className="shrink-0 text-xs text-muted-foreground">
            {formatDateTime(record.timestamp)}
          </span>
          <span className="min-w-0 flex-1 truncate text-sm font-medium">
            {record.question.text}
          </span>
          <CaretDownIcon
            className={`size-4 shrink-0 text-muted-foreground transition-transform duration-200 ${
              open ? "rotate-180" : ""
            }`}
          />
        </CollapsibleTrigger>
        <CollapsibleContent className="border-t border-border px-4 py-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span>
                {record.question.year} &middot; {record.question.exam}
              </span>
              <span>{record.question.paper}</span>
              <span>
                Time taken:{" "}
                {record.timeTakenMs === null
                  ? "—"
                  : formatTime(Math.floor(record.timeTakenMs / 1000))}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <CopyButton
                onCopy={() =>
                  navigator.clipboard.writeText(
                    formatQuestionAnswerText(record)
                  )
                }
              />
              <Button
                variant="ghost"
                size="icon"
                onClick={handleDelete}
                aria-label="Delete answer"
              >
                <TrashIcon className="hover:text-destructive" />
              </Button>
            </div>
          </div>
          <p className="mt-3 text-sm">{record.question.text}</p>
          {wines.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {wines.map((wine) => (
                <span
                  key={wine.id}
                  className="rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground"
                >
                  {wine.wine}
                </span>
              ))}
            </div>
          )}
          <div className="mt-3">
            <p className="text-xs font-medium">Answer</p>
            <p className="mt-0.5 text-sm whitespace-pre-wrap">
              {record.answer}
            </p>
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  )
}

export function App() {
  const [note, setNote] = useState(initialNote)
  const [wine, setWine] = useState<ExamWine | null>(null)
  const [revealing, setRevealing] = useState(false)
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null)
  const [revealedAt, setRevealedAt] = useState<number | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const [evaluations, setEvaluations] = useState<EvaluationRecord[]>([])

  const [question, setQuestion] = useState<ExamQuestion | null>(null)
  const [questionAskedAt, setQuestionAskedAt] = useState<number | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [answer, setAnswer] = useState("")
  const [questionSubmitted, setQuestionSubmitted] = useState(false)
  const [questionAnswers, setQuestionAnswers] = useState<
    QuestionAnswerRecord[]
  >([])

  const timerRunning = secondsLeft !== null && secondsLeft > 0
  const questionActive = question !== null

  useEffect(() => {
    if (!timerRunning) {
      return undefined
    }

    const id = window.setInterval(() => {
      setSecondsLeft((s) => (s === null || s <= 0 ? s : s - 1))
    }, 1000)

    return () => window.clearInterval(id)
  }, [timerRunning])

  useEffect(() => {
    if (!questionActive) {
      return undefined
    }

    const id = window.setInterval(() => {
      setElapsed((s) => s + 1)
    }, 1000)

    return () => window.clearInterval(id)
  }, [questionActive])

  useEffect(() => {
    getEvaluations()
      .then(setEvaluations)
      .catch((error) => console.error("Failed to load evaluations", error))
    getQuestionAnswers()
      .then(setQuestionAnswers)
      .catch((error) => console.error("Failed to load answers", error))
  }, [])

  const missingAnswers =
    !question && submitted && !Object.values(note).some((value) => value.trim())
  const missingAnswer = question && questionSubmitted && !answer.trim()

  function updateField(field: keyof typeof initialNote, value: string) {
    setNote((prev) => ({ ...prev, [field]: value }))
  }

  function revealWine() {
    setRevealing(true)
    window.setTimeout(() => {
      setWine(pickRandomWine())
      setRevealing(false)
      setSecondsLeft(TIMER_SECONDS)
      setRevealedAt(Date.now())
    }, 180)
  }

  function refreshWine() {
    setWine(pickRandomWine(wine?.id))
    setSecondsLeft(TIMER_SECONDS)
    setRevealedAt(Date.now())
  }

  function askQuestion() {
    setQuestion(pickRandomQuestion())
    setQuestionAskedAt(Date.now())
    setElapsed(0)
  }

  function refreshQuestion() {
    setQuestion(pickRandomQuestion(question?.id))
    setQuestionAskedAt(Date.now())
    setElapsed(0)
    setAnswer("")
    setQuestionSubmitted(false)
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (question) {
      if (!answer.trim()) {
        setQuestionSubmitted(true)
        return
      }

      const record: SaveQuestionAnswerInput = {
        timestamp: Date.now(),
        question: {
          id: question.id,
          year: question.year,
          exam: question.exam,
          paper: question.paper,
          text: question.question,
        },
        wineIds: question.wineIds,
        answer,
        timeTakenMs:
          questionAskedAt === null ? null : Date.now() - questionAskedAt,
      }

      try {
        await saveQuestionAnswer(record)
        setQuestionAnswers(await getQuestionAnswers())
        setQuestion(null)
        setQuestionAskedAt(null)
        setElapsed(0)
        setAnswer("")
        setQuestionSubmitted(false)
      } catch (error) {
        console.error("Failed to save answer", error)
      }
      return
    }

    if (!wine || !Object.values(note).some((value) => value.trim())) {
      setSubmitted(true)
      return
    }

    const record: SaveEvaluationInput = {
      timestamp: Date.now(),
      wine: { id: wine.id, year: wine.year, exam: wine.exam, name: wine.wine },
      answers: note,
      timeTakenMs: revealedAt === null ? null : Date.now() - revealedAt,
    }

    try {
      await saveEvaluation(record)
      setEvaluations(await getEvaluations())
      setNote(initialNote)
      setWine(null)
      setSecondsLeft(null)
      setRevealedAt(null)
      setSubmitted(false)
    } catch (error) {
      console.error("Failed to save evaluation", error)
    }
  }

  async function handleDeleteEvaluation(id: number) {
    try {
      await deleteEvaluation(id)
      setEvaluations((prev) => prev.filter((record) => record.id !== id))
    } catch (error) {
      console.error("Failed to delete evaluation", error)
    }
  }

  async function handleDeleteQuestionAnswer(id: number) {
    try {
      await deleteQuestionAnswer(id)
      setQuestionAnswers((prev) => prev.filter((record) => record.id !== id))
    } catch (error) {
      console.error("Failed to delete answer", error)
    }
  }

  const history = [
    ...evaluations.map((record) => ({
      key: `evaluation-${record.id ?? record.timestamp}`,
      timestamp: record.timestamp,
      element: (
        <EvaluationItem record={record} onDelete={handleDeleteEvaluation} />
      ),
    })),
    ...questionAnswers.map((record) => ({
      key: `answer-${record.id ?? record.timestamp}`,
      timestamp: record.timestamp,
      element: (
        <QuestionAnswerItem
          record={record}
          onDelete={handleDeleteQuestionAnswer}
        />
      ),
    })),
  ].sort((a, b) => b.timestamp - a.timestamp)

  const questionWines = question
    ? question.wineIds
        .map((id) => wineById.get(id))
        .filter((wineItem): wineItem is ExamWine => wineItem !== undefined)
    : []

  return (
    <div className="flex min-h-svh flex-col items-center gap-6 p-6 pt-12">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle>Wine Evaluation</CardTitle>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent>
            <div className="mb-4 flex min-h-14 items-center justify-center">
              {question ? (
                <div className="flex flex-col items-center gap-3">
                  <div className="wine-reveal flex items-center gap-1.5 text-sm font-medium text-muted-foreground tabular-nums">
                    <TimerIcon className="size-4" />
                    {formatTime(elapsed)}
                  </div>
                  <div className="flex items-start justify-center gap-2">
                    <p
                      key={question.id}
                      className="wine-reveal max-w-lg rounded-2xl bg-secondary px-4 py-3 text-left text-sm font-medium text-secondary-foreground"
                    >
                      {question.question}
                    </p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={refreshQuestion}
                      aria-label="New question"
                    >
                      <ArrowClockwiseIcon />
                    </Button>
                  </div>
                  {questionWines.length > 0 && (
                    <div className="wine-reveal flex max-w-lg flex-wrap items-center justify-center gap-1.5">
                      {questionWines.map((wineItem) => (
                        <span
                          key={wineItem.id}
                          className="rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground"
                        >
                          {wineItem.wine}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ) : wine ? (
                <div className="flex flex-col items-center gap-3">
                  {secondsLeft !== null && (
                    <div
                      className={`wine-reveal flex items-center gap-1.5 text-sm font-medium tabular-nums ${
                        secondsLeft < 60
                          ? "text-destructive"
                          : "text-muted-foreground"
                      }`}
                    >
                      <TimerIcon className="size-4" />
                      {formatTime(secondsLeft)}
                    </div>
                  )}
                  <div className="flex items-center justify-center gap-2">
                    <p
                      key={wine.id}
                      className="wine-reveal max-w-md rounded-full bg-secondary px-4 py-2 text-sm font-medium text-secondary-foreground"
                    >
                      {wine.wine}
                    </p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={refreshWine}
                      aria-label="New wine"
                    >
                      <ArrowClockwiseIcon />
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center gap-3">
                  <Button
                    type="button"
                    size="lg"
                    onClick={revealWine}
                    className={`h-10 px-8 text-sm ${
                      revealing ? "reveal-exit" : ""
                    }`}
                  >
                    Reveal Wine
                  </Button>
                  <Button
                    type="button"
                    size="lg"
                    onClick={askQuestion}
                    className="h-10 px-8 text-sm"
                  >
                    Ask Question
                  </Button>
                </div>
              )}
            </div>
            <FieldGroup>
              {question ? (
                <Field>
                  <FieldLabel htmlFor="answer">Answer</FieldLabel>
                  <Textarea
                    id="answer"
                    className="min-h-32"
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                  />
                  {missingAnswer && (
                    <FieldError>
                      Write your answer before submitting.
                    </FieldError>
                  )}
                </Field>
              ) : (
                <>
                  <Field>
                    <FieldLabel htmlFor="variety-origin">
                      Variety &amp; Origin
                    </FieldLabel>
                    <Textarea
                      id="variety-origin"
                      className="min-h-32"
                      value={note.varietyOrigin}
                      onChange={(e) =>
                        updateField("varietyOrigin", e.target.value)
                      }
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="quality">Quality</FieldLabel>
                    <Textarea
                      id="quality"
                      className="min-h-32"
                      value={note.quality}
                      onChange={(e) => updateField("quality", e.target.value)}
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="winemaking">Winemaking</FieldLabel>
                    <Textarea
                      id="winemaking"
                      className="min-h-32"
                      value={note.winemaking}
                      onChange={(e) =>
                        updateField("winemaking", e.target.value)
                      }
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="commercial-potential">
                      Commercial Potential
                    </FieldLabel>
                    <Textarea
                      id="commercial-potential"
                      className="min-h-32"
                      value={note.commercialPotential}
                      onChange={(e) =>
                        updateField("commercialPotential", e.target.value)
                      }
                    />
                  </Field>
                </>
              )}
            </FieldGroup>
          </CardContent>
          <CardFooter className="mt-10 flex-col items-end gap-2">
            {missingAnswers && (
              <p className="text-xs text-destructive">
                Fill in at least one field before submitting.
              </p>
            )}
            {missingAnswer && (
              <p className="text-xs text-destructive">
                Write your answer before submitting.
              </p>
            )}
            <Button type="submit" disabled={!wine && !question}>
              Submit
            </Button>
          </CardFooter>
        </form>
      </Card>
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle>History</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {history.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No evaluations or answers saved yet.
            </p>
          ) : (
            history.map((entry) => <div key={entry.key}>{entry.element}</div>)
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default App
