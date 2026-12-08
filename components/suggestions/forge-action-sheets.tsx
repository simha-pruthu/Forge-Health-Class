"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { ExternalLink, Music2, Pause, Play, ThumbsDown, ThumbsUp } from "lucide-react"

import { AIUnavailable } from "@/components/forged"
import { SuggestWorkout } from "@/components/profile/suggest-workout"
import { Button } from "@/components/ui/button"
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useForge, useForgeMaybe } from "@/lib/store/context"
import { useForgeActions } from "@/lib/forge-actions/context"
import { computeRecovery } from "@/lib/recovery"
import { today } from "@/lib/today"

interface MusicTrack {
  id: string
  title: string
  artist: string
  artwork?: string
  previewUrl?: string
  reason: string
  energy: number
  youtubeUrl?: string
  appleMusicUrl?: string
}

function trackList(value: unknown): MusicTrack[] {
  if (!value || typeof value !== "object") return []
  const raw = value as { tracks?: unknown[]; recommendations?: unknown[]; songs?: unknown[] }
  const items = Array.isArray(raw.tracks) ? raw.tracks : Array.isArray(raw.songs) ? raw.songs : raw.recommendations
  if (!Array.isArray(items)) return []
  return items.flatMap((item, index) => {
    if (!item || typeof item !== "object") return []
    const row = item as Record<string, unknown>
    const title = row.title ?? row.name
    const artist = row.artist ?? row.artistName ?? row.artist_name
    if (typeof title !== "string" || typeof artist !== "string") return []
    const energy = Number(row.energy ?? row.energyLevel ?? 3)
    return [{
      id: String(row.id ?? `${title}-${index}`), title, artist,
      artwork: typeof row.artwork === "string" ? row.artwork : typeof row.artworkUrl === "string" ? row.artworkUrl : typeof row.artwork_url === "string" ? row.artwork_url : undefined,
      previewUrl: typeof row.previewUrl === "string" ? row.previewUrl : typeof row.preview_url === "string" ? row.preview_url : undefined,
      reason: typeof row.reason === "string" ? row.reason : "Picked for your workout vibe.",
      energy: Math.max(1, Math.min(5, Math.round(energy))),
      youtubeUrl: typeof row.youtubeUrl === "string" ? row.youtubeUrl : typeof row.youtube_url === "string" ? row.youtube_url : undefined,
      appleMusicUrl: typeof row.appleMusicUrl === "string" ? row.appleMusicUrl : typeof row.apple_music_url === "string" ? row.apple_music_url : undefined,
    }]
  })
}

export function ForgeActionSheets() {
  const { request, closeAction } = useForgeActions()
  const store = useForgeMaybe()
  const recovery = React.useMemo(() => computeRecovery(store?.logs.workouts ?? []), [store?.logs.workouts])
  const open = request !== null
  return <Drawer open={open} onOpenChange={(next) => { if (!next) closeAction() }}>
    <DrawerContent className="forge-action-sheet">
      {request?.action === "music" && <MusicSheet key={request.id} initialPrompt={request.prompt ?? ""} />}
      {request?.action === "mealText" && <MealTextSheet key={request.id} initialPrompt={request.prompt ?? ""} onSaved={closeAction} />}
      {request?.action === "suggestWorkout" && store && <>
        <DrawerHeader><DrawerTitle>Workout suggestion</DrawerTitle></DrawerHeader>
        <div className="px-5 pb-6"><SuggestWorkout key={request.id} recovery={recovery} autoRun /></div>
      </>}
    </DrawerContent>
  </Drawer>
}

function MusicSheet({ initialPrompt }: { initialPrompt: string }) {
  const [vibe, setVibe] = React.useState(initialPrompt)
  const [tracks, setTracks] = React.useState<MusicTrack[]>([])
  const [loading, setLoading] = React.useState(false)
  const [unavailable, setUnavailable] = React.useState(false)
  const [playing, setPlaying] = React.useState<string | null>(null)
  const audio = React.useRef<HTMLAudioElement | null>(null)
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null)

  const stop = React.useCallback(() => {
    if (timer.current) clearTimeout(timer.current)
    audio.current?.pause()
    audio.current = null
    setPlaying(null)
  }, [])
  React.useEffect(() => () => stop(), [stop])

  const makeMix = async (description = vibe) => {
    if (!description.trim()) return
    setLoading(true); setUnavailable(false); stop()
    try {
      const response = await fetch("/api/ai/music", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ prompt: description.trim() }) })
      if (!response.ok) throw new Error()
      const data: unknown = await response.json()
      const result = trackList(data)
      if (!result.length) throw new Error()
      setTracks(result)
    } catch {
      setUnavailable(true); setTracks([])
    } finally { setLoading(false) }
  }

  const togglePreview = async (track: MusicTrack) => {
    if (playing === track.id) { stop(); return }
    stop()
    if (!track.previewUrl) { setUnavailable(true); return }
    try {
      const player = new Audio(track.previewUrl)
      audio.current = player
      await player.play()
      setPlaying(track.id)
      timer.current = setTimeout(stop, 30_000)
      player.onended = stop
    } catch { setUnavailable(true) }
  }

  const feedback = async (track: MusicTrack, rating: "up" | "down") => {
    try {
      const response = await fetch("/api/ai/music/feedback", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ trackId: track.id, title: track.title, artist: track.artist, vibe, rating, feedback: rating }) })
      if (!response.ok) throw new Error()
    } catch { setUnavailable(true) }
  }

  const vibeIdeas = ["Focused strength", "Upbeat cardio", "Calm warm-up", "High-energy intervals"]
  return <>
    <DrawerHeader className="forge-sheet-heading"><span className="forge-sheet-icon"><Music2 size={19}/></span><DrawerTitle>Vibe DJ</DrawerTitle><p>Find a soundtrack for this session.</p></DrawerHeader>
    <div className="forge-sheet-body">
      <label className="forge-sheet-label" htmlFor="vibe-description">Describe the vibe…</label>
      <div className="forge-vibe-input"><Input id="vibe-description" value={vibe} onChange={(event) => setVibe(event.target.value)} placeholder="e.g. steady, focused, no lyrics" maxLength={180}/><Button onClick={() => void makeMix()} disabled={loading || !vibe.trim()}>{loading ? "Finding tracks…" : "Make my mix"}</Button></div>
      <div className="forge-vibe-chips">{vibeIdeas.map((idea) => <button type="button" key={idea} onClick={() => { setVibe(idea); void makeMix(idea) }}>{idea}</button>)}</div>
      {unavailable && <AIUnavailable fallbackTitle="Vibe DJ is unavailable"><p>Try again later, or choose music in your usual player.</p></AIUnavailable>}
      {tracks.length > 0 && <div className="forge-track-list">{tracks.map((track) => <article className="forge-track" key={track.id}>
        {track.artwork ? <div className="forge-track-art" role="img" aria-label={`${track.title} artwork`} style={{ backgroundImage: `url("${track.artwork.replaceAll('"', '')}")` }}/> : <div className="forge-track-art"><Music2 size={20}/></div>}
        <div className="forge-track-info"><b>{track.title}</b><span>{track.artist}</span><small>{track.reason}</small><span className="forge-energy" aria-label={`Energy ${track.energy} of 5`}>{[1,2,3,4,5].map((dot) => <i key={dot} className={dot <= track.energy ? "on" : ""}/>)}</span>
          <div className="forge-track-links"><a href={track.youtubeUrl ?? `https://www.youtube.com/results?search_query=${encodeURIComponent(`${track.title} ${track.artist}`)}`} target="_blank" rel="noreferrer">YouTube <ExternalLink size={12}/></a><a href={track.appleMusicUrl ?? `https://music.apple.com/us/search?term=${encodeURIComponent(`${track.title} ${track.artist}`)}`} target="_blank" rel="noreferrer">Apple Music <ExternalLink size={12}/></a></div>
        </div>
        <div className="forge-track-actions"><button type="button" aria-label={playing === track.id ? "Pause preview" : "Play 30 second preview"} onClick={() => void togglePreview(track)}>{playing === track.id ? <Pause size={17}/> : <Play size={17}/>}</button><button type="button" aria-label="Like track" onClick={() => void feedback(track,"up")}><ThumbsUp size={15}/></button><button type="button" aria-label="Dislike track" onClick={() => void feedback(track,"down")}><ThumbsDown size={15}/></button></div>
      </article>)}</div>}
    </div>
  </>
}

function MealTextSheet({ initialPrompt, onSaved }: { initialPrompt: string; onSaved: () => void }) {
  const { addMeal } = useForge()
  const router = useRouter()
  const [description, setDescription] = React.useState(initialPrompt)
  const [result, setResult] = React.useState<{ name: string; calories: number; proteinG: number; carbsG: number; fatG: number } | null>(null)
  const [loading, setLoading] = React.useState(false)
  const [unavailable, setUnavailable] = React.useState(false)
  const analyze = async () => {
    if (!description.trim()) return
    setLoading(true); setUnavailable(false)
    try {
      const response = await fetch("/api/ai/meal-text", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ description: description.trim(), text: description.trim() }) })
      if (!response.ok) throw new Error()
      const data = await response.json() as Record<string, unknown>
      const meal = (data.meal && typeof data.meal === "object" ? data.meal : data) as Record<string, unknown>
      const nutrition = (meal.nutrition && typeof meal.nutrition === "object" ? meal.nutrition : meal) as Record<string, unknown>
      const name = String(meal.name ?? meal.title ?? description.trim())
      setResult({ name, calories: Number(nutrition.calories ?? nutrition.kcal ?? 0), proteinG: Number(nutrition.proteinG ?? nutrition.protein ?? nutrition.protein_g ?? 0), carbsG: Number(nutrition.carbsG ?? nutrition.carbs ?? nutrition.carbs_g ?? 0), fatG: Number(nutrition.fatG ?? nutrition.fat ?? nutrition.fat_g ?? 0) })
    } catch { setUnavailable(true); setResult(null) }
    finally { setLoading(false) }
  }
  const update = (key: keyof NonNullable<typeof result>, value: string) => setResult((current) => current ? { ...current, [key]: key === "name" ? value : Number(value) || 0 } : current)
  return <>
    <DrawerHeader className="forge-sheet-heading"><span className="forge-sheet-icon"><span>F</span></span><DrawerTitle>Describe a meal</DrawerTitle><p>Forge estimates nutrition from your description.</p></DrawerHeader>
    <div className="forge-sheet-body">
      <label className="forge-sheet-label" htmlFor="meal-description">What did you eat?</label>
      {!result && <><Textarea id="meal-description" value={description} onChange={(event) => setDescription(event.target.value)} placeholder="e.g. a bowl of rice with tofu, broccoli, and peanut sauce" maxLength={600} rows={4}/><Button className="mt-3 w-full" onClick={() => void analyze()} disabled={loading || !description.trim()}>{loading ? "Estimating…" : "Estimate this meal"}</Button></>}
      {unavailable && <AIUnavailable fallbackTitle="Meal estimate is unavailable"><p>You can still enter nutrition manually in Fuel.</p><Button variant="outline" className="mt-2" onClick={() => { onSaved(); router.push("/fuel") }}>Open manual meal log</Button></AIUnavailable>}
      {result && <div className="forge-meal-estimate"><div className="forge-estimate-label">AI estimate — please check</div><label>Meal name<Input value={result.name} onChange={(event) => update("name",event.target.value)}/></label><div className="forge-meal-fields">{([["calories","Calories (kcal)"],["proteinG","Protein (g)"],["carbsG","Carbs (g)"],["fatG","Fat (g)"]] as const).map(([key,label]) => <label key={key}>{label}<Input type="number" min="0" value={result[key]} onChange={(event) => update(key,event.target.value)}/></label>)}</div><div className="flex gap-2"><Button variant="outline" className="flex-1" onClick={() => setResult(null)}>Edit description</Button><Button className="flex-1" onClick={() => { addMeal({ date: today(), mealType: "Snack", name: result.name, calories: result.calories, proteinG: result.proteinG, carbsG: result.carbsG, fatG: result.fatG }); onSaved() }}>Save meal</Button></div></div>}
    </div>
  </>
}
