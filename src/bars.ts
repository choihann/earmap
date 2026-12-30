import { topArtists, type Play } from './history'

export function renderBars(el: HTMLElement, plays: Play[]): void {
  const top = topArtists(plays, 15)
  el.replaceChildren() // clear the view

  if (top.length === 0) {
    el.textContent = 'Press o to open your history file'
    return
  }

  const max = top[0].ms // the list is sorted, so the first is the biggest

  for (const { artist, ms } of top) {
    const row = document.createElement('div')
    row.className = 'row'

    const name = document.createElement('span')
    name.textContent = artist

    const bar = document.createElement('div')
    bar.className = 'bar'
    bar.style.width = `${(ms / max) * 100}%`

    const time = document.createElement('span')
    time.textContent = `${Math.round(ms / 60_000)} min`

    row.append(name, bar, time)
    el.append(row)
  }
}