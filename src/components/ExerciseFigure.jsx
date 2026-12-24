import { GROUND, solve } from '../lib/figure'

const NEAR = 'var(--color-move)'
const FAR = '#8ab4f8'
const line = (...points) => `M${points.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join('L')}`

export function Figure({ body, front, prop }) {
  const far = front ? NEAR : FAR
  const leg = (s, color) => (
    <path
      d={line(body[`foot${s}`].from, body[`foot${s}`].joint, body[`foot${s}`].end, body[`toe${s}`])}
      stroke={color}
      strokeWidth="8"
    />
  )
  const arm = (s, color) => {
    const { from, joint, end } = body[`hand${s}`]
    return (
      <g>
        <path d={line(from, joint, end)} stroke={color} strokeWidth="6.5" />
        {prop === 'dumbbells' && (
          <circle cx={end[0]} cy={end[1]} r="6" fill="var(--color-ink)" stroke="none" />
        )}
      </g>
    )
  }
  const { hip, bow, shoulder, head } = body
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      {arm('L', far)}
      {leg('L', far)}
      {front && (
        <path d={line(body.handL.from, body.handR.from)} stroke={NEAR} strokeWidth="8" />
      )}
      <path
        d={`M${hip.join(' ')}Q${bow.join(' ')} ${shoulder.join(' ')}`}
        stroke={NEAR}
        strokeWidth={front ? 17 : 13}
      />
      {leg('R', NEAR)}
      <circle cx={head[0]} cy={head[1]} r="9" fill={NEAR} />
      {/* A light edge keeps the near arm readable where it crosses the body. */}
      {!front && (
        <path
          d={line(body.handR.from, body.handR.joint, body.handR.end)}
          stroke="var(--color-move-soft)"
          strokeWidth="9.5"
        />
      )}
      {arm('R', front ? NEAR : 'var(--color-move-dark)')}
    </g>
  )
}

export function Stage({ label, children }) {
  return (
    <svg
      viewBox="0 -20 200 180"
      className="block h-full w-full"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <path d={`M10 ${GROUND + 1}H190`} stroke="#c3d6f5" strokeWidth="2" strokeLinecap="round" />
      {children}
    </svg>
  )
}

export function StillFigure({ exercise }) {
  const frame = exercise.frames[exercise.preview ?? 1]
  return (
    <Stage>
      <Figure
        body={solve(frame, exercise.view)}
        front={exercise.view === 'front'}
        prop={exercise.prop}
      />
    </Stage>
  )
}
