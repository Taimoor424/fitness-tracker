// A small jointed figure. Poses say where the hips, hands and feet go; knees and
// elbows are solved, so planted hands and feet stay put while the body moves.
//
// Pose: hip [x, y] · torso angle (0 upright, 90 leaning flat to the right)
//   head angle (defaults to torso) · spine bow towards the figure's front
//   handL/handR/footL/footR: [x, y] in the scene, or { a, r } swung from the
//   shoulder or hip (a: 0 down, 90 right, 180 up; r: share of full reach)
//   toeL/toeR: foot direction (0 right, 90 down)
export const GROUND = 151
const TORSO = 42
const HEAD = 17
const FOOT = 9
const ARM = 21
const LEG = 31
const LIMBS = ['handL', 'handR', 'footL', 'footR']
const NUMBERS = ['torso', 'head', 'spine', 'toeL', 'toeR']

// Which way each elbow and knee bends.
const BENDS = {
  side: { handL: -1, handR: -1, footL: 1, footR: 1 },
  front: { handL: -1, handR: 1, footL: -1, footR: 1 },
}

const rad = (deg) => (deg * Math.PI) / 180
const boneOf = (limb) => (limb.startsWith('hand') ? ARM : LEG)

function complete(pose) {
  return { torso: 0, spine: 0, toeL: 0, toeR: 0, head: pose.torso ?? 0, ...pose }
}

function anchors(pose, view) {
  const t = rad(pose.torso)
  const [x, y] = pose.hip
  const shoulder = [x + TORSO * Math.sin(t), y - TORSO * Math.cos(t)]
  const across = view === 'front' ? 1 : 0
  const at = ([px, py], offset) => [
    px + across * offset * Math.cos(t),
    py + across * offset * Math.sin(t),
  ]
  return {
    shoulder,
    handL: at(shoulder, -11),
    handR: at(shoulder, 11),
    footL: [x - across * 5, y],
    footR: [x + across * 5, y],
  }
}

function toSwing(target, from, reach) {
  if (!Array.isArray(target)) return target
  const dx = target[0] - from[0]
  const dy = target[1] - from[1]
  return { a: (Math.atan2(dx, dy) * 180) / Math.PI, r: Math.hypot(dx, dy) / reach }
}

const mix = (a, b, k) => a + (b - a) * k

function blend(from, to, k, view) {
  const pose = { hip: [mix(from.hip[0], to.hip[0], k), mix(from.hip[1], to.hip[1], k)] }
  for (const key of NUMBERS) pose[key] = mix(from[key], to[key], k)
  for (const limb of LIMBS) {
    let a = from[limb]
    let b = to[limb]
    if (Array.isArray(a) && Array.isArray(b)) {
      pose[limb] = [mix(a[0], b[0], k), mix(a[1], b[1], k)]
    } else {
      const reach = boneOf(limb) * 2
      a = toSwing(a, anchors(from, view)[limb], reach)
      b = toSwing(b, anchors(to, view)[limb], reach)
      pose[limb] = { a: mix(a.a, b.a, k), r: mix(a.r, b.r, k) }
    }
  }
  return pose
}

function solveLimb(from, target, bone, bend) {
  const swing = toSwing(target, from, bone * 2)
  const reach = Math.min(swing.r, 0.999) * bone * 2
  const ux = Math.sin(rad(swing.a))
  const uy = Math.cos(rad(swing.a))
  const out = Math.sqrt(Math.max(0, bone * bone - (reach / 2) ** 2)) * bend
  return {
    from,
    joint: [from[0] + (ux * reach) / 2 + uy * out, from[1] + (uy * reach) / 2 - ux * out],
    end: [from[0] + ux * reach, from[1] + uy * reach],
    overreach: Math.max(0, swing.r - 1) * bone * 2,
  }
}

export function solve(rawPose, view = 'side') {
  const pose = complete(rawPose)
  const from = anchors(pose, view)
  const t = rad(pose.torso)
  const h = rad(pose.head)
  const { shoulder } = from
  const body = { hip: pose.hip, shoulder }
  body.head = [shoulder[0] + HEAD * Math.sin(h), shoulder[1] - HEAD * Math.cos(h)]
  // Quadratic control point: twice the bow puts the curve's middle on the bow.
  body.bow = [
    (pose.hip[0] + shoulder[0]) / 2 + 2 * pose.spine * Math.cos(t),
    (pose.hip[1] + shoulder[1]) / 2 + 2 * pose.spine * Math.sin(t),
  ]
  for (const limb of LIMBS) {
    body[limb] = solveLimb(from[limb], pose[limb], boneOf(limb), BENDS[view][limb])
  }
  for (const side of ['L', 'R']) {
    const angle = rad(pose[`toe${side}`])
    const [x, y] = body[`foot${side}`].end
    body[`toe${side}`] = [x + FOOT * Math.cos(angle), y + FOOT * Math.sin(angle)]
  }
  return body
}

const ease = (k) => (1 - Math.cos(Math.PI * k)) / 2

// Each frame is held for `hold` ms, then moves to the next one over `move` ms.
export const loopLength = ({ frames }) =>
  frames.reduce((sum, f) => sum + (f.hold ?? 0) + f.move, 0)

export function poseAt({ frames, view = 'side' }, ms) {
  let left = ms % loopLength({ frames })
  for (let i = 0; i < frames.length; i++) {
    const frame = frames[i]
    const next = frames[(i + 1) % frames.length]
    const hold = frame.hold ?? 0
    if (left < hold) return { body: solve(frame, view), cue: frame.cue }
    left -= hold
    if (left < frame.move) {
      const pose = blend(complete(frame), complete(next), ease(left / frame.move), view)
      return { body: solve(pose, view), cue: next.cue }
    }
    left -= frame.move
  }
  return { body: solve(frames[0], view), cue: frames[0].cue }
}
