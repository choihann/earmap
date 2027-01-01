import * as d3 from 'd3'
import type { Play } from './history'
import { showMonth, hidePanel } from './panel'

export function renderTimeline(el: HTMLElement, plays: Play[]): void {
    el.replaceChildren()
    if (plays.length === 0) {
        el.textContent = 'Press o to open your history file'
        return
    }

  // total ms per month
    const totals = d3.rollup(
        plays,
        (group) => d3.sum(group, (p) => p.ms),
        (p) => +d3.utcMonth(p.time), // turns the date into a number key
    )

  // every month from first to last, including silent ones
    const first = d3.utcMonth(plays[0].time)
    const last = plays[plays.length - 1].time
    const data = d3.utcMonth.range(first, d3.utcMonth.offset(d3.utcMonth(last), 1))
        .map((month) => ({ month, hours: (totals.get(+month) ?? 0) / 3_600_000 }))

    const width = 800, height = 360, left = 40, bottom = 30, top = 10

    const x = d3.scaleUtc()
        .domain([first, d3.utcMonth.offset(d3.utcMonth(last), 1)])
        .range([left, width])
    const y = d3.scaleLinear()
        .domain([0, d3.max(data, (d) => d.hours)!])
        .nice()
        .range([height - bottom, top])

    const box = document.createElement('div') // stays put while the svg shrinks
    box.className = 'chart'
    el.append(box)

    const svg = d3.select(box).append('svg')
        .attr('viewBox', `0 0 ${width} ${height}`)
        .attr('width', '100%')

    const line = d3.line<{ month: Date; hours: number }>()
        .x((d) => x(d.month))
        .y((d) => y(d.hours))
        .curve(d3.curveMonotoneX) // smooths without overshooting below zero

    svg.append('path')
    .attr('d', line(data))
    .attr('fill', 'none')
    .attr('stroke', 'var(--orchid)')
    .attr('stroke-width', 2)

    svg.selectAll('circle')
        .data(data)
        .join('circle')
        .attr('cx', (d) => x(d.month))
        .attr('cy', (d) => y(d.hours))
        .attr('r', 5)
        .attr('fill', 'var(--text)')

    svg.append('g')
        .attr('transform', `translate(0, ${height - bottom})`)
        .call(d3.axisBottom(x).ticks(6))

    svg.append('g')
        .attr('transform', `translate(${left}, 0)`)
        .call(d3.axisLeft(y).ticks(5))

        let current: Date | undefined

    d3.select(box)
        .on('mousemove', (e) => {
            const [px] = d3.pointer(e, svg.node()) // mouse x in chart units
            const nearest = d3.least(data, (d) => Math.abs(x(d.month) - px))!
            if (nearest.month === current) return
            current = nearest.month
            showMonth(plays, current)
            svg.selectAll<SVGCircleElement, (typeof data)[number]>('circle')
            .attr('r', (d) => (d.month === current ? 7 : 5))
        })
        .on('mouseleave', () => {
            current = undefined
            hidePanel()
            svg.selectAll('circle').attr('r', 5)
    })
}