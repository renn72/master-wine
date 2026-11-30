import { useEffect, useState } from "react"

import { ArrowClockwiseIcon, TimerIcon } from "@phosphor-icons/react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"
import { examWines, type ExamWine } from "@/data/wines"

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

export function App() {
  const [note, setNote] = useState(initialNote)
  const [wine, setWine] = useState<ExamWine | null>(null)
  const [revealing, setRevealing] = useState(false)
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null)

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

  function updateField(field: keyof typeof initialNote, value: string) {
    setNote((prev) => ({ ...prev, [field]: value }))
  }

  function revealWine() {
    setRevealing(true)
    window.setTimeout(() => {
      setWine(pickRandomWine())
      setRevealing(false)
      setSecondsLeft(TIMER_SECONDS)
    }, 180)
  }

  function refreshWine() {
    setWine(pickRandomWine(wine?.id))
    setSecondsLeft(TIMER_SECONDS)
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
  }

  return (
    <div className="flex min-h-svh items-center justify-center p-6">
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
          <CardFooter className="mt-10 justify-end">
            <Button type="submit">Save evaluation</Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}

export default App
