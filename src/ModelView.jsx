import {useEffect, useRef, useState} from 'react'
import {Box, RotateCcw} from 'lucide-react'
import {Button} from './ui/button'
import {cn} from './utils'

// Interactive, illustrative 3D model for the recipe dialog, rendered with
// Google's <model-viewer>. The library loads only when a dialog with a model
// opens. Without WebGL, or when the library or model fails to load, a small
// flat notice replaces it and the recipe stays fully usable.

// Reset re-applies the starting view. model-viewer ignores an unchanged value,
// so reset alternates with a visually identical orbit nudged by 0.001deg.
const nudge = orbit => orbit.replace(/^([\d.]+)deg/, (_, a) => `${+a + 0.001}deg`)

// Lighting tuned in the browser: the legacy environment with neutral tone
// mapping keeps the soups' greens and golds rich and the bowls white in both
// themes; the default lighting washed them out.
const LIGHTING = {'environment-image': 'legacy', 'tone-mapping': 'neutral', exposure: '0.9'}

export function hasWebGL() {
  try {
    const canvas = document.createElement('canvas')
    return !!(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')))
  } catch { return false }
}

let library
const loadLibrary = () => (library ??= import('@google/model-viewer'))

export function ModelView({model, dark, className}) {
  const [status, setStatus] = useState(() => (hasWebGL() ? 'loading' : 'fallback'))
  const [orbit, setOrbit] = useState(model.orbit)
  const viewer = useRef(null)
  const src = import.meta.env.BASE_URL + 'models/' + model.file

  useEffect(() => {
    if (status === 'fallback') return
    let alive = true
    loadLibrary().catch(() => { library = undefined; if (alive) setStatus('fallback') })
    return () => { alive = false }
  }, [status])

  useEffect(() => {
    const el = viewer.current
    if (!el) return
    // The keyboard target is model-viewer's internal .userInput element, which
    // isn't exposed as a ::part, so give it the app's focus ring from inside.
    customElements.whenDefined('model-viewer').then(() => {
      const root = el.shadowRoot
      if (!root || root.querySelector('style[data-focus-ring]')) return
      const style = document.createElement('style')
      style.dataset.focusRing = ''
      style.textContent = '.userInput:focus{outline:none}.userInput:focus-visible{outline:3px solid color-mix(in oklch,var(--ring) 70%,transparent);outline-offset:-3px;border-radius:14px}'
      root.append(style)
    })
    const loaded = () => setStatus('ready')
    const failed = () => setStatus('fallback')
    el.addEventListener('load', loaded)
    el.addEventListener('error', failed)
    return () => { el.removeEventListener('load', loaded); el.removeEventListener('error', failed) }
  }, [status === 'fallback'])

  if (status === 'fallback') return <div role="note" className={cn('flex items-center gap-3 rounded-xl bg-card p-4 text-sm text-muted-foreground', className)}>
    <Box className="size-5 shrink-0" aria-hidden="true" />
    <span>The 3D model can’t load on this device.</span>
  </div>

  return <figure className={cn('space-y-2.5', className)}>
    <div className="relative overflow-hidden rounded-xl bg-card">
      <model-viewer
        ref={viewer}
        src={src}
        alt={model.alt}
        camera-controls=""
        disable-zoom=""
        disable-pan=""
        disable-tap=""
        touch-action="pan-y"
        interaction-prompt="none"
        camera-orbit={orbit}
        min-camera-orbit="auto 20deg auto"
        max-camera-orbit="auto 95deg auto"
        {...LIGHTING}
        shadow-intensity={dark ? '0.5' : '0.35'}
        shadow-softness="1"
        loading="eager"
        class="model-viewer block h-52 w-full sm:h-60"
      />
      {status === 'loading' && <p aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-items-center text-sm text-muted-foreground">Loading 3D model…</p>}
    </div>
    <figcaption className="flex justify-end text-[13px] text-muted-foreground">
      <Button variant="ghost" size="touch" className="-mr-2 h-11 shrink-0 px-2 text-[13px] text-muted-foreground sm:h-8" disabled={status !== 'ready'}
        onClick={() => setOrbit(o => (o === model.orbit ? nudge(model.orbit) : model.orbit))}>
        <RotateCcw className="size-3.5" aria-hidden="true" />Reset view
      </Button>
    </figcaption>
  </figure>
}
