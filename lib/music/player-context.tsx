"use client"

import * as React from "react"

import type { MusicTrack } from "@/lib/ai/music-track"
import { useForgeMaybe } from "@/lib/store/context"

interface PlayerState {
  queue: MusicTrack[]
  index: number | null
  isPlaying: boolean
  currentTime: number
  duration: number
}

export interface MusicPlayerContextValue extends PlayerState {
  current: MusicTrack | null
  /** Replaces the queue (only tracks with a previewUrl are kept) and starts playing it. */
  setQueue: (tracks: MusicTrack[], startIndex?: number) => void
  playAt: (index: number) => void
  togglePlay: () => void
  next: () => void
  previous: () => void
  close: () => void
}

const MusicPlayerContext = React.createContext<MusicPlayerContextValue | null>(null)

const initialState: PlayerState = { queue: [], index: null, isPlaying: false, currentTime: 0, duration: 30 }

/** One shared <audio> element for the whole app (PLAN: global music player), so a Vibe DJ
 *  mix keeps playing across route changes and after the sheet that started it closes. Mount
 *  once in the root layout, inside ForgeProvider so it can see sign-out. */
export function MusicPlayerProvider({ children }: { children: React.ReactNode }) {
  const store = useForgeMaybe()
  // A real DOM <audio> element (rendered below, hidden) rather than a detached `new Audio()`
  // -- keeps playback inspectable (devtools, Playwright's `audio.paused`) and consistent with
  // how the Media Session API expects to find it.
  const audioRef = React.useRef<HTMLAudioElement | null>(null)
  const [state, setState] = React.useState<PlayerState>(initialState)
  const stateRef = React.useRef(state)
  React.useEffect(() => {
    stateRef.current = state
  }, [state])

  const getAudio = React.useCallback(() => audioRef.current, [])

  const playAt = React.useCallback(
    (index: number) => {
      const track = stateRef.current.queue[index]
      const audio = getAudio()
      if (!track?.previewUrl || !audio) return
      if (stateRef.current.index !== index) {
        audio.src = track.previewUrl
        audio.currentTime = 0
      }
      void audio
        .play()
        .then(() => setState((s) => ({ ...s, index, isPlaying: true })))
        .catch(() => {})
    },
    [getAudio]
  )

  const setQueue = React.useCallback(
    (tracks: MusicTrack[], startIndex = 0) => {
      const playable = tracks.filter((t) => t.previewUrl)
      setState((s) => ({ ...s, queue: playable }))
      stateRef.current = { ...stateRef.current, queue: playable }
      if (playable.length) playAt(Math.min(startIndex, playable.length - 1))
    },
    [playAt]
  )

  const next = React.useCallback(() => {
    const { queue, index } = stateRef.current
    if (index == null || !queue.length) return
    playAt((index + 1) % queue.length)
  }, [playAt])

  const previous = React.useCallback(() => {
    const { queue, index } = stateRef.current
    if (index == null || !queue.length) return
    playAt((index - 1 + queue.length) % queue.length)
  }, [playAt])

  const togglePlay = React.useCallback(() => {
    const audio = getAudio()
    if (!audio || stateRef.current.index == null) return
    if (stateRef.current.isPlaying) {
      audio.pause()
      setState((s) => ({ ...s, isPlaying: false }))
    } else {
      void audio.play().catch(() => {})
      setState((s) => ({ ...s, isPlaying: true }))
    }
  }, [getAudio])

  const close = React.useCallback(() => {
    audioRef.current?.pause()
    setState(initialState)
  }, [])

  // Keeps the progress bar moving and advances the queue when a preview ends.
  React.useEffect(() => {
    const audio = getAudio()
    if (!audio) return
    const onTimeUpdate = () => setState((s) => ({ ...s, currentTime: audio.currentTime }))
    const onEnded = () => next()
    audio.addEventListener("timeupdate", onTimeUpdate)
    audio.addEventListener("ended", onEnded)
    return () => {
      audio.removeEventListener("timeupdate", onTimeUpdate)
      audio.removeEventListener("ended", onEnded)
    }
  }, [getAudio, next])

  // Media Session API: lock-screen / keyboard media-key controls.
  React.useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return
    const track = state.index != null ? state.queue[state.index] : null
    if (!track) {
      navigator.mediaSession.metadata = null
      return
    }
    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.title,
      artist: track.artist,
      artwork: track.artwork ? [{ src: track.artwork, sizes: "600x600", type: "image/jpeg" }] : [],
    })
    navigator.mediaSession.setActionHandler("play", togglePlay)
    navigator.mediaSession.setActionHandler("pause", togglePlay)
    navigator.mediaSession.setActionHandler("nexttrack", next)
    navigator.mediaSession.setActionHandler("previoustrack", previous)
    navigator.mediaSession.playbackState = state.isPlaying ? "playing" : "paused"
  }, [state.index, state.queue, state.isPlaying, togglePlay, next, previous])

  // Pauses on sign-out -- a guest/next user shouldn't inherit someone else's mix.
  const userId = store?.user?.id ?? null
  const previousUserId = React.useRef(userId)
  React.useEffect(() => {
    if (previousUserId.current && !userId) close()
    previousUserId.current = userId
  }, [userId, close])

  const current = state.index != null ? (state.queue[state.index] ?? null) : null

  const value: MusicPlayerContextValue = React.useMemo(
    () => ({ ...state, current, setQueue, playAt, togglePlay, next, previous, close }),
    [state, current, setQueue, playAt, togglePlay, next, previous, close]
  )

  return (
    <MusicPlayerContext.Provider value={value}>
      {children}
      <audio ref={audioRef} preload="auto" style={{ display: "none" }} data-testid="music-player-audio" />
    </MusicPlayerContext.Provider>
  )
}

export function useMusicPlayer(): MusicPlayerContextValue {
  const context = React.useContext(MusicPlayerContext)
  if (!context) throw new Error("useMusicPlayer must be used within a MusicPlayerProvider.")
  return context
}

export function useMusicPlayerMaybe(): MusicPlayerContextValue | null {
  return React.useContext(MusicPlayerContext)
}
