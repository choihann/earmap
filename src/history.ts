interface RawEntry {
  ts: string
  ms_played: number
  master_metadata_track_name: string | null // null for podcasts
  master_metadata_album_artist_name: string | null
}

export interface Play {
  time: Date
  ms: number
  track: string
  artist: string
}

export async function parseHistory(files: FileList): Promise<Play[]> {
  const plays: Play[] = []

  for (const file of Array.from(files)) {
    const entries: RawEntry[] = JSON.parse(await file.text())

    for (const e of entries) {
      const track = e.master_metadata_track_name
      const artist = e.master_metadata_album_artist_name
      if (!track || !artist || e.ms_played < 30_000) continue
      plays.push({ time: new Date(e.ts), ms: e.ms_played, track, artist })
    }
  }

  return plays.sort((a, b) => a.time.getTime() - b.time.getTime())
}

export function topArtists(plays: Play[], n: number): { artist: string; ms: number }[] {
    // Map<string,number>: with the artist names as keys and total ms as values
    const totals = new Map<string, number>()

    for (const p of plays) {
        totals.set(p.artist, (totals.get(p.artist) ?? 0) + p.ms)
    }

    return Array.from(totals.entries())
        .map(([artist, ms]) => ({ artist, ms }))
        .sort((a, b) => b.ms - a.ms)
        .slice(0, n)    
}