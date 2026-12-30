import './style.css'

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

function show(view: View): void {
  modeEl.textContent = view
  viewEl.textContent = `${view}: nothing to show yet`
}

window.addEventListener('keydown', (e) => {
  const next = keys[e.key]
  if (next) show(next)
})

show('bars')