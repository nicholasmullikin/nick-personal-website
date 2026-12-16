import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react"
import styled from "styled-components"

import surface from "../../../static/harp/resources/earth/opening-surface.json"
import { earthDemoUrl, EarthOpening } from "../map5"
import { graphicsSupport } from "../mapGraphics"

const openingScene = earthDemoUrl("", true, true)

type Connection = EventTarget & { saveData?: boolean; effectiveType?: string }
type DeviceNavigator = Navigator & {
  deviceMemory?: number
  connection?: Connection
}
export const preferenceKey = "earth-background-motion"

// Gatsby also runs this before React loads. Keep it independent of module state.
export function backgroundMotion(key: string) {
  const device = navigator as DeviceNavigator
  const allowed =
    !matchMedia("(prefers-reduced-motion: reduce)").matches &&
    !device.connection?.saveData &&
    !/^(slow-2g|2g|3g)$/.test(device.connection?.effectiveType ?? "") &&
    (device.hardwareConcurrency || 8) > 4 &&
    (device.deviceMemory || 8) > 4
  let enabled = true
  try {
    enabled = localStorage.getItem(key) !== "off"
  } catch {
    /* optional */
  }
  return { allowed, enabled }
}

const rotationKey = "earth-background-rotation"
const MotionContext = createContext({
  allowed: false,
  enabled: true,
  toggle: () => {},
  rotating: true,
  toggleRotation: () => {},
})

// Gatsby keeps this wrapper mounted across page navigation. The iframe, WebGL
// context, orbit and weather clock survive article changes and pause/resume.
export function EarthBackgroundRoot({
  children,
  pathname,
}: React.PropsWithChildren<{ pathname: string }>) {
  const fullWindow = /^\/blog\/earth\/?$/.test(pathname)
  const active = !fullWindow && !/^\/thumbgen\/?$/.test(pathname)
  const frame = useRef<HTMLIFrameElement>(null)
  const [failed, setFailed] = useState(false)
  const launchButton = useRef<HTMLButtonElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const [exploring, setExploring] = useState(false)
  const [allowed, setAllowed] = useState<boolean | null>(null)
  const [enabled, setEnabled] = useState(true)
  const [rotating, setRotating] = useState(true)
  const [mounted, setMounted] = useState(false)
  const [mediaVisible, setMediaVisible] = useState(false)
  const [previewReady, setPreviewReady] = useState(false)
  const [ready, setReady] = useState(false)
  const [navigationReady, setNavigationReady] = useState(false)
  const canRender = allowed === true || exploring
  const closeExplore = useCallback(() => {
    setExploring(false)
    requestAnimationFrame(() =>
      launchButton.current?.focus({ preventScroll: true }),
    )
  }, [])
  const command = (value: string) =>
    frame.current?.contentWindow?.postMessage(
      { type: "earth-background-command", command: value },
      location.origin,
    )
  useEffect(() => {
    setExploring(false)
  }, [pathname])
  useEffect(() => {
    if (!exploring) return
    const overflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    closeButton.current?.focus({ preventScroll: true })
    const keydown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault()
        closeExplore()
      }
      if (event.key === "Tab") {
        const buttons = [
          ...document.querySelectorAll<HTMLButtonElement>(
            "[data-earth-toolbar] button",
          ),
        ]
        const index = buttons.indexOf(
          document.activeElement as HTMLButtonElement,
        )
        if (
          index === -1 ||
          (event.shiftKey && index === 0) ||
          (!event.shiftKey && index === buttons.length - 1)
        ) {
          event.preventDefault()
          if (ready) frame.current?.focus()
          else closeButton.current?.focus()
        }
      }
    }
    addEventListener("keydown", keydown)
    return () => {
      document.body.style.overflow = overflow
      removeEventListener("keydown", keydown)
    }
  }, [exploring, closeExplore, ready])
  useEffect(() => {
    const device = navigator as DeviceNavigator
    const media = matchMedia("(prefers-reduced-motion: reduce)")
    const update = () => setAllowed(backgroundMotion(preferenceKey).allowed)
    const initial = backgroundMotion(preferenceKey)
    setAllowed(initial.allowed)
    setEnabled(initial.enabled)
    try {
      setRotating(localStorage.getItem(rotationKey) !== "off")
    } catch {
      /* optional */
    }
    media.addEventListener("change", update)
    device.connection?.addEventListener("change", update)
    return () => {
      media.removeEventListener("change", update)
      device.connection?.removeEventListener("change", update)
    }
  }, [])
  useEffect(() => {
    if (!active || !canRender) {
      setFailed(false)
      setMounted(false)
      setPreviewReady(false)
      setReady(false)
      setNavigationReady(false)
      return
    }
    if (((!enabled || mediaVisible) && !exploring) || mounted || failed) return
    const start = () => {
      if (!exploring && document.hidden) return
      if (graphicsSupport() === "unavailable") setFailed(true)
      else setMounted(true)
    }
    if (exploring) return start()
    let frameId = 0,
      idle = 0
    const defer = () => {
      if (document.hidden) return
      // Let the first media intersection report arrive before starting WebGL.
      cancelAnimationFrame(frameId)
      frameId = requestAnimationFrame(() => {
        frameId = requestAnimationFrame(() => {
          if ("requestIdleCallback" in window)
            idle = requestIdleCallback(start, { timeout: 200 })
          else start()
        })
      })
    }
    defer()
    document.addEventListener("visibilitychange", defer)
    return () => {
      cancelAnimationFrame(frameId)
      if (idle) cancelIdleCallback(idle)
      document.removeEventListener("visibilitychange", defer)
    }
  }, [active, canRender, enabled, mounted, exploring, mediaVisible, failed])

  const failStartup = useCallback(() => {
    setFailed(true)
    setPreviewReady(false)
    setReady(false)
    setNavigationReady(false)
    setMounted(false)
  }, [])
  useEffect(() => {
    // If the iframe document fails, no renderer exists to send a failure message.
    if (!exploring || !mounted || ready) return
    const timeout = window.setTimeout(failStartup, 20_000)
    return () => clearTimeout(timeout)
  }, [exploring, mounted, ready, failStartup])

  useEffect(() => {
    if (!active || !canRender) return
    let timer = 0,
      scrolling = false
    const visible = new Set<Element>()
    const observed = new Set<Element>()
    const send = () =>
      frame.current?.contentWindow?.postMessage(
        {
          type: "earth-background-active",
          interactive: exploring,
          rotating,
          active:
            !document.hidden &&
            (exploring ||
              (enabled &&
                !document.fullscreenElement &&
                !scrolling &&
                visible.size === 0)),
        },
        location.origin,
      )
    const message = (event: MessageEvent) => {
      if (
        event.source !== frame.current?.contentWindow ||
        event.origin !== location.origin
      )
        return
      if (event.data?.type === "earth-background-preview") {
        setPreviewReady(true)
        send()
      }
      if (event.data?.type === "earth-background-loaded") send()
      if (event.data?.type === "earth-navigation-ready")
        setNavigationReady(true)
      if (event.data?.type === "earth-background-ready") setReady(true)
      if (event.data?.type === "earth-background-exit") closeExplore()
      if (event.data?.type === "earth-background-focus-controls")
        closeButton.current?.focus({ preventScroll: true })
      if (event.data?.type === "earth-background-failed") failStartup()
    }
    const scroll = () => {
      scrolling = true
      clearTimeout(timer)
      send()
      timer = window.setTimeout(() => {
        scrolling = false
        send()
      }, 250)
    }
    const observer = new IntersectionObserver(
      entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target)
          else visible.delete(entry.target)
        }
        setMediaVisible(visible.size > 0)
        send()
      },
      { rootMargin: "120px" },
    )
    const observeMedia = () => {
      for (const element of observed)
        if (!element.isConnected) {
          observer.unobserve(element)
          observed.delete(element)
          visible.delete(element)
        }
      for (const element of document.querySelectorAll(
        "main canvas, main iframe, main video",
      )) {
        if (
          !observed.has(element) &&
          !element.closest('[aria-hidden="true"]')
        ) {
          observed.add(element)
          observer.observe(element)
        }
      }
      setMediaVisible(visible.size > 0)
      send()
    }
    const mutations = new MutationObserver(observeMedia)
    const main = document.querySelector("main")
    if (main) mutations.observe(main, { childList: true, subtree: true })
    observeMedia()
    addEventListener("message", message)
    addEventListener("scroll", scroll, { passive: true })
    document.addEventListener("visibilitychange", send)
    document.addEventListener("fullscreenchange", send)
    return () => {
      clearTimeout(timer)
      observer.disconnect()
      mutations.disconnect()
      removeEventListener("message", message)
      removeEventListener("scroll", scroll)
      document.removeEventListener("visibilitychange", send)
      document.removeEventListener("fullscreenchange", send)
    }
  }, [
    active,
    canRender,
    mounted,
    enabled,
    rotating,
    pathname,
    exploring,
    closeExplore,
    failStartup,
  ])
  const toggleRotation = () => {
    setRotating(!rotating)
    try {
      localStorage.setItem(rotationKey, rotating ? "off" : "on")
    } catch {
      /* optional */
    }
  }
  const toggle = () => {
    setEnabled(!enabled)
    try {
      localStorage.setItem(preferenceKey, enabled ? "off" : "on")
    } catch {
      /* optional */
    }
  }
  const starting =
    !ready &&
    !failed &&
    (exploring || (enabled && !mediaVisible && allowed !== false))
  return (
    <MotionContext.Provider
      value={{
        allowed: allowed === true,
        enabled,
        toggle,
        rotating,
        toggleRotation,
      }}
    >
      <Root $fullWindow={fullWindow}>
        {active && (
          <Backdrop
            aria-hidden={exploring ? undefined : true}
            role={exploring ? "dialog" : undefined}
            aria-modal={exploring ? true : undefined}
            aria-label={exploring ? "Explore Earth" : undefined}
            data-earth-interactive={exploring}
            data-earth-background
            data-earth-article={pathname.startsWith("/blog/")}
            data-earth-starting={starting}
            data-earth-preview={previewReady || undefined}
            data-earth-state={ready ? "ready" : "idle"}
          >
            {starting && !previewReady && <EarthOpening />}
            {canRender && mounted && (
              <iframe
                ref={frame}
                src={openingScene}
                title={
                  exploring
                    ? "Interactive Earth globe"
                    : "Decorative Earth background"
                }
                inert={!exploring || undefined}
              />
            )}
            {exploring && (
              <>
                <ExploreHint>
                  {failed
                    ? "3D Earth is unavailable in this browser."
                    : ready
                      ? navigationReady
                        ? "Drag to rotate · Scroll or pinch to zoom · Esc to return"
                        : "Loading map controls… · Use + and − to zoom"
                      : "Loading Earth…"}
                </ExploreHint>
                <ExploreToolbar data-earth-toolbar>
                  <button
                    ref={closeButton}
                    type="button"
                    onClick={closeExplore}
                  >
                    Back to page
                  </button>
                  <button
                    type="button"
                    disabled={!ready}
                    onClick={() => command("zoom-out")}
                    aria-label="Zoom out"
                  >
                    −
                  </button>
                  <button
                    type="button"
                    disabled={!ready}
                    onClick={() => command("zoom-in")}
                    aria-label="Zoom in"
                  >
                    +
                  </button>
                  <button
                    type="button"
                    disabled={!ready}
                    onClick={() => command("reset")}
                  >
                    Reset view
                  </button>
                </ExploreToolbar>
              </>
            )}
          </Backdrop>
        )}
        <div inert={exploring || undefined}>{children}</div>
        {active && allowed !== null && !exploring && (
          <ExploreLauncher
            ref={launchButton}
            type="button"
            onClick={() => {
              setFailed(false)
              setExploring(true)
            }}
            aria-haspopup="dialog"
          >
            Explore Earth
          </ExploreLauncher>
        )}
      </Root>
    </MotionContext.Provider>
  )
}

export default function EarthBackground() {
  const { allowed, enabled, toggle, rotating, toggleRotation } =
    useContext(MotionContext)
  return (
    <Controls>
      <a href="/harp/resources/earth/background/credits.html">Earth imagery</a>
      {allowed && (
        <>
          <button type="button" onClick={toggle}>
            {enabled ? "Pause Earth background" : "Animate Earth background"}
          </button>
          <button
            type="button"
            aria-pressed={rotating}
            onClick={toggleRotation}
          >
            Rotate Earth · {rotating ? "On" : "Off"}
          </button>
        </>
      )}
    </Controls>
  )
}

const Root = styled.div<{ $fullWindow: boolean }>`
  position: relative;
  isolation: isolate;
  min-height: ${({ $fullWindow }) => ($fullWindow ? "0" : "100vh")};
`
const Backdrop = styled.div`
  position: fixed;
  inset: 0;
  z-index: -1;
  overflow: hidden;
  pointer-events: none;
  user-select: none;
  background: var(--color-post-background, #161b22);
  contain: strict;
  canvas[data-earth-opening] {
    display: none;
  }
  &[data-earth-starting="true"] canvas[data-earth-opening] {
    display: block;
    position: absolute;
    inset: 0;
    margin: auto;
  }
  &[data-earth-starting="true"] {
    background: ${surface.background};
  }
  iframe {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }
  iframe {
    border: 0;
    visibility: hidden;
  }
  &[data-earth-preview="true"] iframe,
  &[data-earth-state="ready"] iframe {
    visibility: visible;
  }
  &::after {
    content: "";
    position: absolute;
    inset: 0;
    background: linear-gradient(
      90deg,
      rgba(255, 255, 255, 0.18),
      rgba(255, 255, 255, 0.78) max(16px, calc(50% - 370px)),
      rgba(255, 255, 255, 0.78) min(calc(100% - 16px), calc(50% + 370px)),
      rgba(255, 255, 255, 0.18)
    );
  }
  body.dark &::after {
    background: linear-gradient(
      90deg,
      rgba(18, 24, 32, 0.08),
      rgba(28, 28, 28, 0.7) max(16px, calc(50% - 370px)),
      rgba(28, 28, 28, 0.7) min(calc(100% - 16px), calc(50% + 370px)),
      rgba(18, 24, 32, 0.08)
    );
  }
  @media (max-width: 767px) {
    &::after {
      background: rgba(255, 255, 255, 0.78);
    }
    body.dark &::after {
      background: rgba(28, 28, 28, 0.7);
    }
  }
  &[data-earth-article="true"]::after {
    display: none;
  }
  &[data-earth-interactive="true"] {
    z-index: 1000;
    pointer-events: auto;
    &::after {
      display: none;
    }
    iframe {
      touch-action: none;
    }
  }
`
const Controls = styled.span`
  display: inline-flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 16px;
  font-size: var(--text-sm);
  a,
  button {
    color: var(--color-gray-6);
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  button {
    background: none;
    border: 0;
    padding: 0;
    font: inherit;
    cursor: pointer;
  }
`

const ExploreLauncher = styled.button`
  position: fixed;
  bottom: 24px;
  left: 24px;
  z-index: 20;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 24px;
  background: #172333;
  color: #f3f6fa;
  padding: 12px 18px;
  font: inherit;
  font-size: 14px;
  cursor: pointer;
  box-shadow: 0 3px 16px #0003;
  &:hover {
    background: #263a50;
  }
  @media (max-width: 767px) {
    left: 16px;
    bottom: 16px;
  }
`
const ExploreHint = styled.p`
  position: absolute;
  top: 20px;
  left: 16px;
  right: 16px;
  text-align: center;
  color: #f3f6fa;
  font-size: 14px;
  line-height: 1.5;
  text-shadow: 0 1px 6px #000;
  pointer-events: none;
`
const ExploreToolbar = styled.div`
  position: absolute;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px;
  border: 1px solid #ffffff30;
  border-radius: 28px;
  background: #172333f2;
  white-space: nowrap;
  box-shadow: 0 4px 24px #0005;
  button {
    background: transparent;
    border: 0;
    border-radius: 22px;
    color: #f3f6fa;
    padding: 10px 14px;
    min-height: 44px;
    min-width: 44px;
    font: inherit;
    font-size: 14px;
    cursor: pointer;
    &:hover {
      background: #ffffff20;
    }
    &:disabled {
      opacity: 0.4;
      cursor: default;
    }
  }
  @media (max-width: 767px) {
    bottom: 16px;
    gap: 0;
    button {
      padding: 10px;
    }
  }
`
