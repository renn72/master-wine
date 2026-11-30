import type { Exam } from "@/data/wines"

const DB_NAME = "master-wine"
const DB_VERSION = 1
const STORE_NAME = "evaluations"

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
  timestamp: number
  wine: StoredWine
  answers: EvaluationAnswers
  timeTakenMs: number | null
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)

    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, {
          keyPath: "id",
          autoIncrement: true,
        })
      }
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

function withStore<T>(
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const transaction = db.transaction(STORE_NAME, mode)
        const request = operation(transaction.objectStore(STORE_NAME))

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

export async function saveEvaluation(record: EvaluationRecord): Promise<void> {
  await withStore("readwrite", (store) => store.add(record))
}

export async function getEvaluations(): Promise<EvaluationRecord[]> {
  const records = await withStore(
    "readonly",
    (store) => store.getAll() as IDBRequest<EvaluationRecord[]>
  )
  return records.sort((a, b) => b.timestamp - a.timestamp)
}

export async function deleteEvaluation(id: number): Promise<void> {
  await withStore("readwrite", (store) => store.delete(id))
}
