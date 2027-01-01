import { mkdirSync, writeFileSync } from 'node:fs'

const ARTISTS = 100
const SESSIONS = 600

const rand = (n) => Math.floor(Math.random() * n)
const start = Date.UTC(2025, 0, 1)
const span = 540 * 24 * 60 * 60_000 // about 18 months
const plays = []

for (let s = 0; s < SESSIONS; s++) {
  let time = start + Math.random() * span
  const scene = rand(10) // each session sticks to a group of 10 artists
  const length = 3 + rand(12)

  for (let i = 0; i < length; i++) {
    // squaring the random number makes some artists favorites
    let artist = scene * 10 + Math.floor(Math.random() ** 2 * 10)
    if (Math.random() < 0.05) artist = rand(ARTISTS) // occasional wildcard
    const ms = 120_000 + rand(180_000)
    time += ms

    plays.push({
      ts: new Date(time).toISOString(),
      ms_played: ms,
      master_metadata_track_name: `Track ${artist + 1}-${1 + rand(8)}`,
      master_metadata_album_artist_name: `Artist ${artist + 1}`,
    })
  }
}

mkdirSync('data', { recursive: true })
writeFileSync('data/big.json', JSON.stringify(plays))
console.log(`Wrote ${plays.length} plays to data/big.json`)