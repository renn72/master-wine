import type { Exam } from "@/data/wines"

const DB_NAME = "master-wine"
const DB_VERSION = 3
const EVALUATIONS_STORE = "evaluations"
const ANSWERS_STORE = "question_answers"
const VERSION_INDEX = "version"

export const SCHEMA_VERSION = "1.0"

export type StoredWine = {
  id: number
  year: number
  exam: Exam
  name: string
}

export type EvaluationAnswers = {
  varietyOrigin: string
  quality: string
  winemaking: string
  commercialPotential: string
}

export type EvaluationRecord = {
  id?: number
  version: string
  timestamp: number
  wine: StoredWine
  answers: EvaluationAnswers
  timeTakenMs: number | null
}

type StoredEvaluation = Omit<EvaluationRecord, "version"> & {
  version?: string
}

export type SaveEvaluationInput = Omit<EvaluationRecord, "id" | "version">

export type StoredQuestion = {
  id: number
  year: number
  exam: Exam
  paper: string
  text: string
}

export type QuestionAnswerRecord = {
  id?: number
  version: string
  timestamp: number
  question: StoredQuestion
  wineIds: number[]
  answer: string
  timeTakenMs: number | null
}

export type SaveQuestionAnswerInput = Omit<
  QuestionAnswerRecord,
  "id" | "version"
>

function ensureStore(db: IDBDatabase, name: string) {
  if (!db.objectStoreNames.contains(name)) {
    db.createObjectStore(name, { keyPath: "id", autoIncrement: true })
  }
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)

    request.onupgradeneeded = () => {
      const db = request.result
      const transaction = request.transaction

      ensureStore(db, EVALUATIONS_STORE)
      ensureStore(db, ANSWERS_STORE)

      for (const name of [EVALUATIONS_STORE, ANSWERS_STORE]) {
        const store = transaction?.objectStore(name)
        if (store && !store.indexNames.contains(VERSION_INDEX)) {
          store.createIndex(VERSION_INDEX, "version")
        }
      }
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

function withStore<T>(
  storeName: string,
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const transaction = db.transaction(storeName, mode)
        const request = operation(transaction.objectStore(storeName))

        transaction.oncomplete = () => {
          db.close()
          resolve(request.result)
        }

        transaction.onerror = () => {
          db.close()
          reject(transaction.error)
        }
      })
  )
}

async function stampLegacyRecords(
  storeName: string,
  records: Array<Record<string, unknown>>
): Promise<void> {
  if (records.length === 0) {
    return
  }

  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(storeName, "readwrite")
    const store = transaction.objectStore(storeName)

    for (const record of records) {
      store.put({ ...record, version: SCHEMA_VERSION })
    }

    transaction.oncomplete = () => {
      db.close()
      resolve()
    }

    transaction.onerror = () => {
      db.close()
      reject(transaction.error)
    }
  })
}

export async function saveEvaluation(
  record: SaveEvaluationInput
): Promise<void> {
  await withStore(EVALUATIONS_STORE, "readwrite", (store) =>
    store.add({ ...record, version: SCHEMA_VERSION })
  )
}

export async function getEvaluations(): Promise<EvaluationRecord[]> {
  const records = await withStore(
    EVALUATIONS_STORE,
    "readonly",
    (store) => store.getAll() as IDBRequest<StoredEvaluation[]>
  )

  const legacy = records.filter((record) => record.version === undefined)
  if (legacy.length > 0) {
    await stampLegacyRecords(EVALUATIONS_STORE, legacy)
  }

  return records
    .map((record) => ({ ...record, version: SCHEMA_VERSION }))
    .sort((a, b) => b.timestamp - a.timestamp)
}

export async function deleteEvaluation(id: number): Promise<void> {
  await withStore(EVALUATIONS_STORE, "readwrite", (store) => store.delete(id))
}

export async function saveQuestionAnswer(
  record: SaveQuestionAnswerInput
): Promise<void> {
  await withStore(ANSWERS_STORE, "readwrite", (store) =>
    store.add({ ...record, version: SCHEMA_VERSION })
  )
}

export async function getQuestionAnswers(): Promise<QuestionAnswerRecord[]> {
  const records = await withStore(
    ANSWERS_STORE,
    "readonly",
    (store) => store.getAll() as IDBRequest<QuestionAnswerRecord[]>
  )
  return records.sort((a, b) => b.timestamp - a.timestamp)
}

export async function deleteQuestionAnswer(id: number): Promise<void> {
  await withStore(ANSWERS_STORE, "readwrite", (store) => store.delete(id))
}
