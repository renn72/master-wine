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
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"
import { examWines, type ExamWine } from "@/data/wines"
import {
  deleteEvaluation,
  getEvaluations,
  saveEvaluation,
  type EvaluationRecord,
  type SaveEvaluationInput,
} from "@/lib/evaluation-db"

const initialNote = {
  varietyOrigin: "",
  quality: "",
  winemaking: "",
  commercialPotential: "",
}

const TIMER_SECONDS = 600

function pickRandomWine(currentId?: number): ExamWine {
  let next = examWines[Math.floor(Math.random() * examWines.length)]
  while (next.id === currentId) {
    next = examWines[Math.floor(Math.random() * examWines.length)]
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

function EvaluationItem({
  record,
  onDelete,
}: {
  record: EvaluationRecord
  onDelete: (id: number) => void
}) {
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)

  const answers: Array<[string, string]> = [
    ["Variety & Origin", record.answers.varietyOrigin],
    ["Quality", record.answers.quality],
    ["Winemaking", record.answers.winemaking],
    ["Commercial Potential", record.answers.commercialPotential],
  ]

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(formatEvaluationText(record))
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch (error) {
      console.error("Failed to copy evaluation", error)
    }
  }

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
              <Button
                variant="ghost"
                size="icon"
                onClick={handleCopy}
                aria-label="Copy evaluation to clipboard"
              >
                {copied ? <CheckIcon className="text-primary" /> : <CopyIcon />}
              </Button>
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

export function App() {
  const [note, setNote] = useState(initialNote)
  const [wine, setWine] = useState<ExamWine | null>(null)
  const [revealing, setRevealing] = useState(false)
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null)
  const [revealedAt, setRevealedAt] = useState<number | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const [evaluations, setEvaluations] = useState<EvaluationRecord[]>([])

  const timerRunning = secondsLeft !== null && secondsLeft > 0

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
    getEvaluations()
      .then(setEvaluations)
      .catch((error) => console.error("Failed to load evaluations", error))
  }, [])

  const missingAnswers =
    submitted && !Object.values(note).some((value) => value.trim())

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

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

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

  return (
    <div className="flex min-h-svh flex-col items-center gap-6 p-6 pt-12">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle>Wine Evaluation</CardTitle>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent>
            <div className="mb-4 flex min-h-14 items-center justify-center">
              {wine ? (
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
                <Button
                  type="button"
                  size="lg"
                  onClick={revealWine}
                  className={`h-10 px-8 text-sm ${revealing ? "reveal-exit" : ""}`}
                >
                  Reveal Wine
                </Button>
              )}
            </div>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="variety-origin">
                  Variety &amp; Origin
                </FieldLabel>
                <Textarea
                  id="variety-origin"
                  className="min-h-32"
                  value={note.varietyOrigin}
                  onChange={(e) => updateField("varietyOrigin", e.target.value)}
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
                  onChange={(e) => updateField("winemaking", e.target.value)}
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
            </FieldGroup>
          </CardContent>
          <CardFooter className="mt-10 flex-col items-end gap-2">
            {missingAnswers && (
              <p className="text-xs text-destructive">
                Fill in at least one field before submitting.
              </p>
            )}
            <Button type="submit" disabled={!wine}>
              Submit
            </Button>
          </CardFooter>
        </form>
      </Card>
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle>Previous Evaluations</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {evaluations.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No evaluations saved yet.
            </p>
          ) : (
            evaluations.map((record) => (
              <EvaluationItem
                key={record.id ?? record.timestamp}
                record={record}
                onDelete={handleDeleteEvaluation}
              />
            ))
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default App
