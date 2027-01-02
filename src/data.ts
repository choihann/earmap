import type { Play } from './history'

// combine two sets while skipping exact duplicates
export function merge(old: Play[], incoming: Play[]): Play[] {
  const unique = new Map<string, Play>()
  for (const p of [...old, ...incoming]) {
    unique.set(JSON.stringify([p.time.getTime(), p.artist, p.track, p.ms]), p)
  }
  return [...unique.values()].sort((a, b) => a.time.getTime() - b.time.getTime())
}

export function exportPlays(plays: Play[]): void {
  const rows = plays.map((p) => ({
    ts: p.time.toISOString(),
    ms_played: p.ms,
    master_metadata_track_name: p.track,
    master_metadata_album_artist_name: p.artist,
  }))
  const link = document.createElement('a')
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(rows, null, 2)], { type: 'application/json' }),
  )
  link.download = 'earmap-data.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

// opens a dialog
function ask(html: string): Promise<HTMLDialogElement> {
  const dialog = document.createElement('dialog')
  dialog.innerHTML = `<form method="dialog">${html}</form>`
  document.body.append(dialog)
  dialog.showModal()
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => { dialog.remove(); resolve(dialog) })
  })
}

export async function askMode(): Promise<string> {
  const dialog = await ask(`
    <p>Add to your current data, or replace it?</p>
    <button value="add">Add</button>
    <button value="replace">Replace</button>
    <button value="cancel">Cancel</button>
  `)
  return dialog.returnValue // empty if closed with esc key
}

export async function askPlay(): Promise<Play | null> {
  const dialog = await ask(`
    <label>Artist <input name="artist" required pattern=".*\\S.*"></label>
    <label>Track <input name="track" required pattern=".*\\S.*"></label>
    <label>Minutes <input name="minutes" type="number" min="0.5" step="any" required></label>
    <label>Finished at <input name="time" type="datetime-local" required></label>
    <button value="save">Add</button>
    <button value="cancel" formnovalidate>Cancel</button>
  `)
  if (dialog.returnValue !== 'save') return null

  const value = (name: string) =>
    dialog.querySelector<HTMLInputElement>(`[name="${name}"]`)!.value.trim()

  return {
    artist: value('artist'),
    track: value('track'),
    ms: Math.round(Number(value('minutes')) * 60_000),
    time: new Date(value('time')),
  }
}

export async function askReset(): Promise<boolean> {
  const dialog = await ask(`
    <p>Delete all your data? This can't be undone.</p>
    <button value="cancel">Cancel</button>
    <button value="yes">Delete everything</button>
  `)
  return dialog.returnValue === 'yes'
}