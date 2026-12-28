import React, { useEffect, useRef, useState } from "react"
import styled from "styled-components"
import { consentKey, optedIn, samplePerformance } from "../performanceReports"

export default function PerformanceSettings() {
  const dialog = useRef<HTMLDialogElement>(null)
  const [enabled, setEnabled] = useState<boolean>()
  const [unavailable, setUnavailable] = useState(false)
  useEffect(() => {
    const sync = () => setEnabled(optedIn())
    sync()
    window.addEventListener("storage", sync)
    return () => window.removeEventListener("storage", sync)
  }, [])
  useEffect(() => {
    if (enabled) return samplePerformance()
  }, [enabled])
  function toggle() {
    try {
      if (enabled) localStorage.removeItem(consentKey)
      else localStorage.setItem(consentKey, "on")
      setEnabled(!enabled)
    } catch {
      setEnabled(false)
      setUnavailable(true)
    }
  }
  return (
    <>
      <Trigger
        type="button"
        disabled={enabled === undefined}
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        Performance
      </Trigger>
      <Settings
        ref={dialog}
        onKeyDown={event => event.stopPropagation()}
        aria-labelledby="performance-title"
      >
        <h2 id="performance-title">Performance reports</h2>
        <p>
          Help me make the site and Earth viewer smoother. Share one 10-second
          sample per day from this browser.
        </p>
        <p>
          Reports include page response and paint times, browser frame delays,
          screen size category and whether you’re viewing Earth, its background
          or a regular page. They exclude URLs, map positions and personal IDs.
        </p>
        <p>
          Reports stay in private Vercel storage for about 30 days. Turn sharing
          off here at any time to stop future reports.
        </p>
        <label>
          <input
            type="checkbox"
            checked={enabled === true}
            onChange={toggle}
            disabled={unavailable}
          />{" "}
          Share performance reports
        </label>
        {unavailable && (
          <p role="alert">
            Couldn’t save this preference. Check your browser’s site storage
            settings.
          </p>
        )}
        <form method="dialog">
          <button type="submit">Done</button>
        </form>
      </Settings>
    </>
  )
}

const Trigger = styled.button`
  background: none;
  border: 0;
  font: inherit;
  color: inherit;
  cursor: pointer;
  padding: 0.5rem 0;
  &:hover,
  &:focus-visible {
    color: var(--color-blue);
  }
`
const Settings = styled.dialog`
  position: fixed;
  inset: 0;
  box-sizing: border-box;
  && {
    margin: auto;
  }
  width: min(29rem, 100vw - 2rem);
  max-height: calc(100dvh - 2rem);
  padding: 1.5rem;
  border: 1px solid var(--color-divider);
  border-radius: 1rem;
  color: var(--color-text);
  background: var(--color-post-background);
  font:
    normal 1rem/1.55 system-ui,
    sans-serif;
  text-align: left;
  &::backdrop {
    background: #0009;
  }
  h2 {
    font-size: 1.25rem;
  }
  p {
    margin: 1rem 0;
  }
  label {
    display: flex;
    align-items: center;
    gap: 0.65rem;
    cursor: pointer;
    font-weight: 600;
  }
  input {
    width: 1.2rem;
    height: 1.2rem;
  }
  form {
    margin-top: 1rem;
    text-align: right;
  }
  form button {
    background: var(--color-text);
    color: var(--color-post-background);
    padding: 0.55rem 1rem;
    border: 0;
    border-radius: 0.5rem;
    cursor: pointer;
    font: inherit;
  }
`
