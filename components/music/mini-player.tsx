"use client"

import { Music2, Pause, Play, SkipForward, X } from "lucide-react"

import { useForgeActions } from "@/lib/forge-actions/context"
import { useMusicPlayerMaybe } from "@/lib/music/player-context"

function formatTime(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds))
  return `0:${String(whole).padStart(2, "0")}`
}

/** Fixed mini bar for the shared music player (PLAN: global music player). Renders nothing
 *  until a track is actually loaded, and stays mounted across route changes since it (and
 *  the player state it reads) live in the root layout, not a page. */
export function MiniPlayer() {
  const player = useMusicPlayerMaybe()
  const { openAction } = useForgeActions()
  if (!player?.current) return null

  const { current, isPlaying, currentTime, duration } = player
  const progress = Math.min(100, (currentTime / duration) * 100)

  return (
    <div
      className="music-mini-player"
      role="button"
      tabIndex={0}
      aria-label={`Reopen Vibe DJ, now playing ${current.title} by ${current.artist}`}
      onClick={() => openAction("music", "")}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") openAction("music", "")
      }}
    >
      {current.artwork ? (
        <div className="music-mini-art" style={{ backgroundImage: `url("${current.artwork.replaceAll('"', "")}")` }} />
      ) : (
        <div className="music-mini-art music-mini-art-empty">
          <Music2 size={16} />
        </div>
      )}
      <div className="music-mini-info">
        <b>{current.title}</b>
        <span>{current.artist}</span>
        <div className="music-mini-progress">
          <i style={{ width: `${progress}%` }} />
        </div>
        <small>
          {formatTime(currentTime)} / 0:{duration}
        </small>
      </div>
      <div className="music-mini-controls">
        <button
          type="button"
          aria-label={isPlaying ? "Pause" : "Play"}
          onClick={(event) => {
            event.stopPropagation()
            player.togglePlay()
          }}
        >
          {isPlaying ? <Pause size={16} /> : <Play size={16} />}
        </button>
        <button
          type="button"
          aria-label="Next track"
          onClick={(event) => {
            event.stopPropagation()
            player.next()
          }}
        >
          <SkipForward size={16} />
        </button>
        <button
          type="button"
          aria-label="Close player"
          onClick={(event) => {
            event.stopPropagation()
            player.close()
          }}
        >
          <X size={16} />
        </button>
      </div>
    </div>
  )
}
