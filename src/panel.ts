import * as d3 from 'd3'
import type { Play } from './history'

const panel = document.createElement('aside')
panel.id = 'panel'
panel.hidden = true
document.body.append(panel)

export const hidePanel = (): void => {
    panel.hidden = true
    document.body.classList.remove('panel-open')
}

window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') hidePanel()
})

// textContent (not innerHTML) keeps odd characters in names harmless
function add(tag: string, text: string): void {
    const el = document.createElement(tag)
    el.textContent = text
    panel.append(el)
}

// total ms per track or artist, top five
function topFive(plays: Play[], key: 'track' | 'artist') {
    const totals = d3.rollup(plays, (g) => d3.sum(g, (p) => p.ms), (p) => p[key])
    return [...totals].sort((a, b) => b[1] - a[1]).slice(0, 5)
}

function show(title: string, plays: Play[], key: 'track' | 'artist'): void {
    panel.replaceChildren()
    panel.hidden = false
    document.body.classList.add('panel-open') 
    add('h2', title)
    add('p', `${Math.round(d3.sum(plays, (p) => p.ms) / 60_000)} min, ${plays.length} plays`)
    add('h3', key === 'track' ? 'Top tracks' : 'Top artists')
    for (const [name, ms] of topFive(plays, key)) {
    add('p', `${name} (${Math.round(ms / 60_000)} min)`)
    }
}

export function showArtist(plays: Play[], artist: string): void {
    show(artist, plays.filter((p) => p.artist === artist), 'track')
}

export function showMonth(plays: Play[], month: Date): void {
    const inMonth = plays.filter((p) => +d3.utcMonth(p.time) === +month)
    show(d3.utcFormat('%B %Y')(month), inMonth, 'artist')
}