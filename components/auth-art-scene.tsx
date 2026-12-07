'use client'

import { motion } from 'motion/react'
import { Mesh, Program, Renderer, Texture, Triangle } from 'ogl'
import { useEffect, useRef, useState } from 'react'

import { canvasRevealVariants } from '@/lib/motion-variants'

const ENABLE_QUERY =
  '(min-width: 1024px) and (pointer: fine) and (prefers-reduced-motion: no-preference)'

const vertex = /* glsl */ `
attribute vec2 uv;
attribute vec2 position;
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position, 0.0, 1.0);
}
`

const fragment = /* glsl */ `
precision mediump float;
uniform sampler2D uTexture;
uniform vec2 uRes;
uniform vec2 uImg;
uniform vec2 uMouse;
uniform float uTime;
uniform float uDepth;
varying vec2 vUv;

float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

vec2 coverTop(vec2 uv, float zoom) {
  float scale = max(uRes.x / uImg.x, uRes.y / uImg.y) * zoom;
  vec2 size = uImg * scale;
  float x = (uv.x * uRes.x - (uRes.x - size.x) * 0.5) / size.x;
  float fromTop = (1.0 - uv.y) * uRes.y / size.y + (zoom - 1.0) * 0.5;
  return vec2(x, 1.0 - fromTop);
}

void main() {
  vec2 uv = coverTop(vUv, 1.0 + 0.04 * uDepth);
  vec2 tilt = (uMouse - 0.5) * uDepth;

  float depth = smoothstep(0.05, 0.5, luma(texture2D(uTexture, uv).rgb));
  vec2 shifted = clamp(uv + tilt * (0.006 + depth * 0.014), 0.001, 0.999);
  vec3 base = texture2D(uTexture, shifted).rgb;

  vec2 aspect = vec2(uRes.x / uRes.y, 1.0);
  float d = length((vUv - uMouse) * aspect);
  float light = exp(-d * d * 9.0);
  float cards = smoothstep(0.08, 0.35, luma(base));

  vec3 tint = vec3(0.62, 0.74, 1.0);
  vec3 color = base * (0.8 + 0.85 * light * (0.3 + cards));
  color += tint * light * cards * 0.26;
  color += (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) * 0.03;

  gl_FragColor = vec4(color, 1.0);
}
`

interface Scene {
  gl: Renderer['gl']
  texture: Texture
  program: Program
}

function loadTexture(scene: Scene, src: string, onLoad: () => void) {
  let cancelled = false
  const image = new Image()
  image.decoding = 'async'
  image.src = src
  image
    .decode()
    .then(() => {
      if (cancelled || scene.gl.isContextLost()) return
      scene.texture.image = image
      scene.program.uniforms.uImg.value = [
        image.naturalWidth,
        image.naturalHeight,
      ]
      onLoad()
    })
    .catch(() => {})
  return () => {
    cancelled = true
  }
}

function createRenderer() {
  try {
    return new Renderer({
      dpr: Math.min(window.devicePixelRatio, 1.5),
      powerPreference: 'high-performance',
    })
  } catch {
    // OGL throws instead of returning null when no WebGL context is available.
    return null
  }
}

export function AuthArtScene({ src }: { src: string }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<Scene | null>(null)
  const srcRef = useRef(src)
  const [enabled, setEnabled] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const query = window.matchMedia(ENABLE_QUERY)
    const strongDevice = (navigator.hardwareConcurrency ?? 8) > 4
    const update = () => setEnabled(query.matches && strongDevice)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    const container = containerRef.current
    if (!enabled || !container) return

    const renderer = createRenderer()
    if (!renderer) return
    const gl = renderer.gl
    const canvas = gl.canvas
    canvas.className = 'absolute inset-0'
    container.appendChild(canvas)

    const texture = new Texture(gl, {
      generateMipmaps: false,
      minFilter: gl.LINEAR,
    })
    const mouse = [0.5, 0.6]
    const program = new Program(gl, {
      vertex,
      fragment,
      uniforms: {
        uTexture: { value: texture },
        uRes: { value: [1, 1] },
        uImg: { value: [1, 1] },
        uMouse: { value: mouse },
        uTime: { value: 0 },
        uDepth: { value: 0 },
      },
    })
    const geometry = new Triangle(gl)
    const mesh = new Mesh(gl, { geometry, program })
    const scene = { gl, texture, program }
    sceneRef.current = scene

    const target = [0.5, 0.6]
    let pointerInside = false
    let frame = 0
    let last = 0
    let tabVisible = !document.hidden
    let onScreen = true
    let depthStartsAt = Infinity

    const cancelLoad = loadTexture(scene, srcRef.current, () => {
      // Hold the zoom until the fade-in ends so the canvas lines up with the static image beneath it.
      depthStartsAt = performance.now() / 1000 + 0.9
      setReady(true)
    })

    const tick = (now: number) => {
      const t = now / 1000
      const dt = last ? Math.min(t - last, 0.05) : 0
      last = t
      if (!pointerInside) {
        target[0] = 0.5 + 0.3 * Math.sin(t * 0.23)
        target[1] = 0.62 + 0.18 * Math.sin(t * 0.31 + 1.2)
      }
      const k = 1 - Math.exp(-dt * (pointerInside ? 7 : 2))
      mouse[0] += (target[0] - mouse[0]) * k
      mouse[1] += (target[1] - mouse[1]) * k
      if (t > depthStartsAt) {
        const depth = program.uniforms.uDepth
        depth.value += (1 - depth.value) * (1 - Math.exp(-dt * 1.5))
      }
      program.uniforms.uTime.value = t
      renderer.render({ scene: mesh })
      frame = requestAnimationFrame(tick)
    }

    const syncLoop = () => {
      const shouldRun = tabVisible && onScreen && !gl.isContextLost()
      if (shouldRun && !frame) {
        last = 0
        frame = requestAnimationFrame(tick)
      } else if (!shouldRun && frame) {
        cancelAnimationFrame(frame)
        frame = 0
      }
    }

    const resize = () => {
      const { width, height } = container.getBoundingClientRect()
      if (!width || !height) return
      renderer.setSize(width, height)
      program.uniforms.uRes.value = [width, height]
    }

    const onPointerMove = (event: PointerEvent) => {
      const rect = container.getBoundingClientRect()
      const x = (event.clientX - rect.left) / rect.width
      const y = (event.clientY - rect.top) / rect.height
      pointerInside = x >= 0 && x <= 1 && y >= 0 && y <= 1
      if (pointerInside) {
        target[0] = x
        target[1] = 1 - y
      }
    }
    const onPointerLeave = () => {
      pointerInside = false
    }
    const onVisibility = () => {
      tabVisible = !document.hidden
      syncLoop()
    }
    const onContextLost = () => {
      setReady(false)
      syncLoop()
    }

    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(container)
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting
      syncLoop()
    })
    intersectionObserver.observe(container)
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    document.documentElement.addEventListener('pointerleave', onPointerLeave)
    document.addEventListener('visibilitychange', onVisibility)
    canvas.addEventListener('webglcontextlost', onContextLost)
    resize()
    syncLoop()

    return () => {
      cancelLoad()
      cancelAnimationFrame(frame)
      resizeObserver.disconnect()
      intersectionObserver.disconnect()
      window.removeEventListener('pointermove', onPointerMove)
      document.documentElement.removeEventListener(
        'pointerleave',
        onPointerLeave
      )
      document.removeEventListener('visibilitychange', onVisibility)
      canvas.removeEventListener('webglcontextlost', onContextLost)
      geometry.remove()
      program.remove()
      gl.deleteTexture(texture.texture)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
      canvas.remove()
      sceneRef.current = null
      setReady(false)
    }
  }, [enabled])

  useEffect(() => {
    srcRef.current = src
    const scene = sceneRef.current
    if (!scene) return
    return loadTexture(scene, src, () => {})
  }, [src])

  if (!enabled) return null

  return (
    <motion.div
      ref={containerRef}
      variants={canvasRevealVariants}
      initial="hidden"
      animate={ready ? 'visible' : 'hidden'}
      className="absolute inset-0"
    />
  )
}
