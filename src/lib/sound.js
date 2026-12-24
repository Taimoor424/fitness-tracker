const KEY = 'fitness-tracker:muted'
let context = null
let muted = false
try {
  muted = localStorage.getItem(KEY) === 'yes'
} catch {
  // Storage blocked: sound stays on for this visit.
}

export const isMuted = () => muted

export function setMuted(value) {
  muted = value
  try {
    localStorage.setItem(KEY, value ? 'yes' : 'no')
  } catch {
    // Not remembered, but still applies to this visit.
  }
}

// Browsers only allow sound once the page has been tapped or clicked.
export function unlockSound() {
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return
  try {
    if (!context) {
      const created = new AudioContext()
      // The device can vanish (headphones unplugged); the next beep starts afresh.
      created.onerror = () => {
        if (context === created) releaseSound()
      }
      context = created
    }
    context.resume().catch(() => {})
  } catch {
    // No audio support: the timer still works on screen.
  }
}

// Lets go of the sound device once no timer needs it.
export function releaseSound() {
  context?.close().catch(() => {})
  context = null
}

export function beep(frequency, seconds) {
  if (muted) return
  if (context?.state !== 'running') unlockSound()
  if (!context) return
  const tone = context.createOscillator()
  const volume = context.createGain()
  const now = context.currentTime
  tone.frequency.value = frequency
  volume.gain.setValueAtTime(0.25, now)
  volume.gain.exponentialRampToValueAtTime(0.001, now + seconds)
  tone.connect(volume).connect(context.destination)
  tone.start(now)
  tone.stop(now + seconds)
}
