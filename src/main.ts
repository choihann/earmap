import './style.css'
import { parseHistory, type Play } from './history'
import { renderBars } from './bars'

// a union type so view can only be one of these
type View = 'bars' | 'timeline' | 'graph' | 'help'

// record<Keys, Value>: TypeScript complains if a key is missing
const keys: Record<string, View> = { '1': 'bars', '2': 'timeline', '3': 'graph', '?': 'help' }

// the ! means "trust me, this element exists"
const app = document.querySelector<HTMLDivElement>('#app')!

app.innerHTML = `
  <main id="view"></main>
  <footer id="status">
    <span id="mode"></span>
    <span>1 bars  2 timeline  3 graph  ? help</span>
  </footer>
`

const viewEl = document.querySelector<HTMLElement>('#view')!
const modeEl = document.querySelector<HTMLSpanElement>('#mode')!

let plays: Play[] = []

function show(view: View): void {
  modeEl.textContent = view
  if (view === 'bars') renderBars(viewEl, plays)
  else viewEl.textContent = `${view}: nothing to show yet`
}

window.addEventListener('keydown', (e) => {
  const next = keys[e.key]
  if (next) show(next)
})

show('bars')

const picker = document.createElement('input')
picker.type = 'file'
picker.accept = '.json'
picker.multiple = true

picker.addEventListener('change', async () => {
  if (!picker.files) return
  try {
    plays = await parseHistory(picker.files)
    viewEl.textContent = `Loaded ${plays.length} plays`
    console.table(plays)
  } catch {
    show('bars')
  }
})

window.addEventListener('keydown', (e) => {
  if (e.key === 'o') picker.click()
})