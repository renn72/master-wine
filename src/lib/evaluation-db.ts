import type { Exam } from "@/data/wines"

const DB_NAME = "master-wine"
const DB_VERSION = 2
const STORE_NAME = "evaluations"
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

export type SaveEvaluationInput = Omit<EvaluationRecord, "id" | "version">

type StoredEvaluation = Omit<EvaluationRecord, "version"> & {
  version?: string
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)

    request.onupgradeneeded = () => {
      const db = request.result
      const store = request.transaction?.objectStore(STORE_NAME)

      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, {
          keyPath: "id",
          autoIncrement: true,
        })
      }

      if (store && !store.indexNames.contains(VERSION_INDEX)) {
        store.createIndex(VERSION_INDEX, "version")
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

export async function saveEvaluation(
  record: SaveEvaluationInput
): Promise<void> {
  await withStore("readwrite", (store) =>
    store.add({ ...record, version: SCHEMA_VERSION })
  )
}

async function stampLegacyRecords(records: StoredEvaluation[]): Promise<void> {
  if (records.length === 0) {
    return
  }

  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite")
    const store = transaction.objectStore(STORE_NAME)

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

export async function getEvaluations(): Promise<EvaluationRecord[]> {
  const records = await withStore(
    "readonly",
    (store) => store.getAll() as IDBRequest<StoredEvaluation[]>
  )

  const legacy = records.filter((record) => record.version === undefined)
  if (legacy.length > 0) {
    await stampLegacyRecords(legacy)
  }

  return records
    .map((record) => ({ ...record, version: SCHEMA_VERSION }))
    .sort((a, b) => b.timestamp - a.timestamp)
}

export async function deleteEvaluation(id: number): Promise<void> {
  await withStore("readwrite", (store) => store.delete(id))
}
