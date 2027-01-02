import * as d3 from 'd3'
import { topArtists, type Play } from './history'
import { showArtist, hidePanel } from './panel'

interface Star extends d3.SimulationNodeDatum { id: string; ms: number }
interface Link extends d3.SimulationLinkDatum<Star> { weight: number }

const GAP = 30 * 60_000

function build(plays: Play[]) {
  const nodes: Star[] = topArtists(plays, 250).map((a) => ({ id: a.artist, ms: a.ms })) // this determines how many artists are displayed
  const shown = new Set(nodes.map((n) => n.id))
  const pairs = new Map<string, Link>()

  for (let i = 1; i < plays.length; i++) {
    const a = plays[i - 1], b = plays[i]
    // time is when a play ended (subtract ms to get b's start)
    const gap = b.time.getTime() - b.ms - a.time.getTime()
    if (gap > GAP || a.artist === b.artist) continue
    if (!shown.has(a.artist) || !shown.has(b.artist)) continue

    const [source, target] = [a.artist, b.artist].sort()
    const key = `${source}\n${target}`
    const link = pairs.get(key) ?? { source, target, weight: 0 }
    link.weight++
    pairs.set(key, link)
  }
  return { nodes, links: [...pairs.values()] }
}

let sim: d3.Simulation<Star, Link> | undefined

let spin: d3.Timer | undefined
const GALAXY = 50 // number of artists needed to form a "galaxy"

export function renderConstellation(el: HTMLElement, plays: Play[]): void {
  sim?.stop() // stop the previous layout
  spin?.stop() // stop the previous spin timer
  el.replaceChildren()
  if (plays.length === 0) {
    el.textContent = 'Press o to open your history file'
    return
  }

  const { nodes, links } = build(plays)
  const w = el.clientWidth, h = el.clientHeight
  const r = d3.scalePow().exponent(1.5)
    .domain(d3.extent(nodes, (n) => n.ms) as [number, number])
    .range([2, 18])


  const svg = d3.select(el).append('svg')
    .attr('width', w).attr('height', h).style('display', 'block')
  const world = svg.append('g') // zoom moves this group

  svg.call(d3.zoom<SVGSVGElement, unknown>()
    .on('zoom', (e) => world.attr('transform', e.transform)))

  const line = world.selectAll<SVGLineElement, Link>('line')
    .data(links).join('line')
    .attr('stroke', 'var(--muted)')

  const star = world.selectAll<SVGGElement, Star>('g')
    .data(nodes).join('g')
  star.append('circle').attr('r', (d) => r(d.ms)).attr('fill', 'var(--text)')
  star.append('text').text((d) => d.id)
    .attr('y', (d) => r(d.ms) + 14)
    .attr('text-anchor', 'middle')
    .attr('font-size', 11)
    .attr('fill', 'var(--text)')

    const galaxy = nodes.length >= GALAXY
  const tilt = galaxy ? 0.45 : 1 // 1 is top view, 0 is edge-on (viewing the disc from the side)
  const cx = w / 2, cy = h / 2
  let angle = 0

  // a two-armed spiral on a flat disc (biggest at the center)
  const spiral = (i: number) => {
    const t = Math.sqrt(i / nodes.length)
    const a = t * 3 * Math.PI + (i % 2) * Math.PI
    const radius = t * Math.min(w / 2, h / (2 * tilt)) * 0.9
    return [cx + radius * Math.cos(a), cy + radius * Math.sin(a)]
  }

  // disc position
  const project = (d: Star) => {
    const dx = d.x! - cx, dy = d.y! - cy
    const cos = Math.cos(angle), sin = Math.sin(angle)
    return [cx + dx * cos - dy * sin, cy + (dx * sin + dy * cos) * tilt]
  }

  // screen position for dragging
  const unproject = (px: number, py: number) => {
    const dx = px - cx, dy = (py - cy) / tilt
    const cos = Math.cos(angle), sin = Math.sin(angle)
    return [cx + dx * cos + dy * sin, cy - dx * sin + dy * cos]
  }

  const linkForce = d3.forceLink<Star, Link>(links).id((d) => d.id).distance(80)
  if (galaxy) linkForce.strength(0.01)

  const draw = () => {
    line
      .attr('x1', (d) => project(d.source as Star)[0])
      .attr('y1', (d) => project(d.source as Star)[1])
      .attr('x2', (d) => project(d.target as Star)[0])
      .attr('y2', (d) => project(d.target as Star)[1])
    star.attr('transform', (d) => `translate(${project(d)})`)
  }

  sim = d3.forceSimulation(nodes)
    .force('link', linkForce)
    .force('charge', d3.forceManyBody().strength(galaxy ? -20 : -200))
    .force('x', d3.forceX<Star>((_, i) => (galaxy ? spiral(i)[0] : cx))
      .strength(galaxy ? 0.3 : 0.06))
    .force('y', d3.forceY<Star>((_, i) => (galaxy ? spiral(i)[1] : cy))
      .strength(galaxy ? 0.3 : 0.06))
    .on('tick', draw)

  const turning = world.append('g')
  turning.node()!.append(...line.nodes(), ...star.nodes())

  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let last = 0
  if (galaxy && !still) {
    spin = d3.timer((elapsed) => {
      const dt = elapsed - last
      last = elapsed
      if (!el.querySelector('svg')) return void spin?.stop()
      if (turning.node()!.matches(':hover')) return
      angle -= dt * 0.000035 // radians, about 3 minutes per turn
      draw()
    })
  }

  // hover: keep the star and its neighbors, fade the rest
  star.on('mouseenter', (_, d) => {
    const near = new Set([d.id])
    for (const l of links) {
      const s = (l.source as Star).id, t = (l.target as Star).id
      if (s === d.id) near.add(t)
      if (t === d.id) near.add(s)
    }
    star.attr('opacity', (n) => (near.has(n.id) ? 1 : 0.15))
    star.select('circle').attr('fill', (n) => (n.id === d.id ? 'var(--orchid)' : 'var(--text)'))
    line.attr('opacity', (l) =>
      (l.source as Star).id === d.id || (l.target as Star).id === d.id ? 1 : 0.1)
  })
  star.on('mouseleave', () => {
    star.attr('opacity', 1)
    star.select('circle').attr('fill', 'var(--text)')
    line.attr('opacity', 1)
  })

  star.call(d3.drag<SVGGElement, Star>()
    .subject((_, d) => { const [x, y] = project(d); return { x, y } })
    .on('start', (_, d) => { sim!.alphaTarget(0.3).restart(); d.fx = d.x; d.fy = d.y })
    .on('drag', (e, d) => { [d.fx, d.fy] = unproject(e.x, e.y) })
    .on('end', (_, d) => { sim!.alphaTarget(0); d.fx = null; d.fy = null }))

  star.style('cursor', 'pointer').on('click', (e, d) => {
    e.stopPropagation() // don't count as a background click
    showArtist(plays, d.id)
  })
  svg.on('click', hidePanel)
}