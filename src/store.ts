import type { Play } from './history'

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('earmap', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('data') // first run only
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

export async function savePlays(plays: Play[]): Promise<void> {
  const db = await open()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('data', 'readwrite')
    tx.objectStore('data').put(plays, 'plays')
    tx.oncomplete = () => { db.close(); resolve() }
    tx.onabort = () => { db.close(); reject(tx.error) }
  })
}

export async function loadPlays(): Promise<Play[]> {
  const db = await open()
  return new Promise((resolve, reject) => {
    const req = db.transaction('data').objectStore('data').get('plays')
    req.onsuccess = () => { db.close(); resolve(req.result ?? []) }
    req.onerror = () => { db.close(); reject(req.error) }
  })
}