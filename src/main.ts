import './style.css'
import { parseHistory, type Play } from './history'
import { renderBars } from './bars'
import { renderTimeline } from './timeline'
import { renderConstellation } from './constellation'
import { hidePanel } from './panel'
import { merge, exportPlays, askMode, askPlay } from './data'

// a union type so view can only be one of these
type View = 'constellation' | 'bars' | 'timeline' | 'help'

// TypeScript should complains if a key is missing
const keys: Record<string, View> = { '1': 'constellation', '2': 'bars', '3': 'timeline', '?': 'help' }

// the ! means "trust me, this element exists"
const app = document.querySelector<HTMLDivElement>('#app')!

app.innerHTML = `
  <main id="view"></main>
  <footer id="status">
    <span id="mode"></span>
    <span>1 constellation  2 bars  3 timeline  ? help</span>
    <span style="margin-left:auto">o open  e export  a add</span>
  </footer>
`

const viewEl = document.querySelector<HTMLElement>('#view')!
const modeEl = document.querySelector<HTMLSpanElement>('#mode')!

let plays: Play[] = []
let current: View = 'constellation'

function show(view: View): void {
  current = view
  hidePanel()
  modeEl.textContent = view
  viewEl.classList.toggle('full', view === 'constellation')
  if (view === 'constellation') renderConstellation(viewEl, plays)
  else if (view === 'bars') renderBars(viewEl, plays)
  else if (view === 'timeline') renderTimeline(viewEl, plays)
  else viewEl.textContent = `${view}: nothing to show yet`
}

const picker = document.createElement('input')
picker.type = 'file'
picker.accept = '.json'
picker.multiple = true

picker.addEventListener('change', async () => {
  if (!picker.files?.length) return
  try {
    const incoming = await parseHistory(picker.files)
    const mode = plays.length ? await askMode() : 'replace'
    if (mode === 'add') plays = merge(plays, incoming)
    else if (mode === 'replace') plays = incoming
    show(current)
  } catch {
    viewEl.textContent = "Couldn't read that file. Pick a history .json file."
  } finally {
    picker.value = '' // lets you pick the same file again
  }
})

window.addEventListener('keydown', async (e) => {
  // ignore shortcuts while typing in a dialog
  if (document.querySelector('dialog') || e.ctrlKey || e.metaKey) return

  const next = keys[e.key]
  if (next) show(next)
  else if (e.key === 'o') picker.click()
  else if (e.key === 'e' && plays.length) exportPlays(plays)
  else if (e.key === 'a') {
    e.preventDefault() // don't type "a" into the form
    const play = await askPlay()
    if (play) { plays = merge(plays, [play]); show(current) }
  }
})

show('constellation')