import { useState } from "react"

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

const initialNote = {
  varietyOrigin: "",
  quality: "",
  winemaking: "",
  commercialPotential: "",
}

export function App() {
  const [note, setNote] = useState(initialNote)

  function updateField(field: keyof typeof initialNote, value: string) {
    setNote((prev) => ({ ...prev, [field]: value }))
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
