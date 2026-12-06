'use strict'

const $ = (id) => document.getElementById(id)
let statusTimer
function setStatus(message) {
  $('status').textContent = message
  clearTimeout(statusTimer)
  if (message) statusTimer = setTimeout(() => { $('status').textContent = '' }, 4000)
}
const dbVersion = 2
const dbReady = new Promise((resolve, reject) => {
  if (!window.indexedDB) { reject(new Error('IndexedDB is not available in this browser.')); return }
  const request = indexedDB.open('forge-health-class-db', dbVersion)
  request.onupgradeneeded = () => {
    const db = request.result
    if (!db.objectStoreNames.contains('metrics')) db.createObjectStore('metrics', { keyPath: 'id' })
    if (!db.objectStoreNames.contains('photos')) db.createObjectStore('photos', { keyPath: 'id' })
  }
  request.onsuccess = () => resolve(request.result)
  request.onerror = () => reject(request.error)
})
async function idbStore(name, mode) {
  const db = await dbReady
  return db.transaction(name, mode).objectStore(name)
}
async function idbGetAll(name) {
  const store = await idbStore(name, 'readonly')
  return new Promise((resolve, reject) => {
    const request = store.getAll()
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}
async function idbGet(name, key) {
  const store = await idbStore(name, 'readonly')
  return new Promise((resolve, reject) => {
    const request = store.get(key)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}
async function idbPut(name, value) {
  const store = await idbStore(name, 'readwrite')
  return new Promise((resolve, reject) => {
    const request = store.put(value)
    request.onsuccess = () => resolve()
    request.onerror = () => reject(request.error)
  })
}
async function idbDelete(name, key) {
  const store = await idbStore(name, 'readwrite')
  return new Promise((resolve, reject) => {
    const request = store.delete(key)
    request.onsuccess = () => resolve()
    request.onerror = () => reject(request.error)
  })
}
async function idbClear(name) {
  const store = await idbStore(name, 'readwrite')
  return new Promise((resolve, reject) => {
    const request = store.clear()
    request.onsuccess = () => resolve()
    request.onerror = () => reject(request.error)
  })
}
async function idbReplaceAll(name, rows) {
  const db = await dbReady
  return new Promise((resolve, reject) => {
    const tx = db.transaction(name, 'readwrite')
    const store = tx.objectStore(name)
    store.clear()
    for (const row of rows) store.put(row)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}

const storageKey = 'forge-health-class-v1'
const labels = {
  weight: 'Body weight', steps: 'Step samples', heart: 'Heart rate', resting: 'Resting heart rate',
  hrv: 'Heart rate variability', recovery: 'Recovery', strain: 'Strain', sleep: 'Sleep',
  distance: 'Workout distance', activity: 'Workout duration', energy: 'Active energy'
}
const units = {
  steps: 'steps', heart: 'bpm', resting: 'bpm', hrv: 'ms', recovery: '%', strain: '',
  sleep: 'hr', distance: 'km', activity: 'min', energy: 'kcal'
}
const sumKinds = new Set(['distance', 'activity', 'energy'])
const replaceKinds = new Set(['sleep', 'steps'])
let state = { goal: null, metrics: [], demo: false, units: { weight: 'lb', distance: 'km' } }
let legacyMetrics = []
try {
  const saved = JSON.parse(localStorage.getItem(storageKey))
  if (saved) {
    state.goal = saved.goal ?? null
    state.demo = Boolean(saved.demo)
    state.units = { weight: saved.units?.weight || saved.goal?.unit || 'lb', distance: saved.units?.distance || 'km' }
    if (Array.isArray(saved.metrics)) legacyMetrics = saved.metrics
  }
} catch {}

function savePrefs(message) {
  try {
    localStorage.setItem(storageKey, JSON.stringify({ goal: state.goal, demo: state.demo, units: state.units }))
  } catch {
    if (message != null) message += ' Browser storage is unavailable or full. Changes are available for this session.'
  }
  return message
}
function save(message) {
  message = savePrefs(message)
  setStatus(message)
  render()
}

function mergeMetrics(existing, rawRecords) {
  const byId = new Map(existing.map((row) => [row.id, row]))
  // Dedupe against the time each bucket had BEFORE this call, not against byId as it
  // mutates mid-loop -- otherwise two records for the same bucket that arrive out of
  // chronological order within one import (seen with WHOOP's in-progress + completed
  // cycles landing on the same day) would wrongly skip the earlier-timestamped one.
  const baseline = new Map(existing.map((row) => [row.id, row.time]))
  let added = 0
  for (const record of rawRecords) {
    const id = record.source + '|' + record.kind + '|' + record.date
    const current = byId.get(id)
    if (replaceKinds.has(record.kind)) {
      if (current && record.value <= current.value) continue
      added++
      byId.set(id, { id, source: record.source, kind: record.kind, date: record.date, time: Math.max(current?.time || 0, record.time), value: record.value })
      continue
    }
    if (record.time <= (baseline.get(id) || 0)) continue
    added++
    const total = (current?.total || 0) + record.value
    const samples = (current?.samples || 0) + 1
    const time = Math.max(current?.time || 0, record.time)
    const value = sumKinds.has(record.kind) ? total : total / samples
    byId.set(id, { id, source: record.source, kind: record.kind, date: record.date, time, value, total, samples })
  }
  return { metrics: [...byId.values()], added }
}

async function persistMetrics() {
  try {
    await idbReplaceAll('metrics', state.metrics)
  } catch {
    setStatus('Metrics could not be saved for next visit. Browser storage may be full or unavailable.')
  }
}

async function initMetrics() {
  try {
    const stored = await idbGetAll('metrics')
    if (stored.length) {
      state.metrics = stored
    } else if (legacyMetrics.length) {
      state.metrics = mergeMetrics([], legacyMetrics).metrics
      savePrefs()
      await persistMetrics()
    }
  } catch {
    setStatus('Metrics storage is unavailable; imported data will not be saved between visits.')
  }
  render()
}

function number(raw) {
  return raw == null || String(raw).trim() === '' ? NaN : Number(raw)
}

function parseTime(date) {
  return Date.parse(String(date ?? '').replace(/^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2})/, '$1T$2').replace(/ ([+-]\d{2})(\d{2})$/, '$1:$2'))
}

function metric(source, kind, date, value, detail = '') {
  const day = String(date ?? '').slice(0, 10)
  const time = parseTime(date)
  if (!Number.isFinite(time) || !Number.isFinite(value) || value < 0) return null
  return { source, kind, date: /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : new Date(time).toISOString().slice(0, 10), time, value, detail }
}

const appleTypes = {
  BodyMass: 'weight', HeartRate: 'heart',
  RestingHeartRate: 'resting', HeartRateVariabilitySDNN: 'hrv', ActiveEnergyBurned: 'energy'
}
function preferredSteps(samples) {
  const bySourceAndDate = new Map()
  for (const sample of samples) {
    const key = sample.date + '|' + sample.sourceName
    const existing = bySourceAndDate.get(key)
    if (existing) existing.value += sample.value
    else bySourceAndDate.set(key, { date: sample.date, value: sample.value })
  }
  const bestByDate = new Map()
  for (const entry of bySourceAndDate.values()) {
    const best = bestByDate.get(entry.date)
    if (!best || entry.value > best.value) bestByDate.set(entry.date, entry)
  }
  return [...bestByDate.values()]
}
function mergeNights(segments) {
  const sorted = [...segments].sort((a, b) => a.start - b.start)
  const nights = []
  for (const segment of sorted) {
    const night = nights[nights.length - 1]
    if (night && segment.start - night.end <= 12 * 3600000) {
      night.segments.push(segment)
      night.end = Math.max(night.end, segment.end)
    } else {
      nights.push({ end: segment.end, segments: [segment] })
    }
  }
  return nights.map((night) => {
    let covered = 0, cursor = -Infinity, endDate = night.segments[0].endDate, latestEnd = -Infinity
    for (const segment of night.segments) {
      const start = Math.max(segment.start, cursor)
      if (segment.end > start) covered += segment.end - start
      cursor = Math.max(cursor, segment.end)
      if (segment.end > latestEnd) { latestEnd = segment.end; endDate = segment.endDate }
    }
    return { endDate, hours: covered / 3600000 }
  })
}
function apple(text) {
  const xml = new DOMParser().parseFromString(text, 'application/xml')
  if (xml.querySelector('parsererror') || xml.documentElement.nodeName !== 'HealthData') {
    throw new Error('Choose the Apple Health export.xml file.')
  }
  const source = 'Apple Health'
  const result = []
  const sleepSegments = []
  const stepSamples = []
  for (const record of xml.querySelectorAll('Record, Workout')) {
    const get = (key) => record.getAttribute(key)
    const unit = get('unit')
    const date = get('startDate')
    const detail = [get('endDate'), get('sourceName'), get('workoutActivityType')].join('|')
    if (record.nodeName === 'Workout') {
      const durationFactor = { min: 1, s: 1 / 60, hr: 60, h: 60 }[get('durationUnit')]
      const distance = record.querySelector('WorkoutStatistics[type^="HKQuantityTypeIdentifierDistance"]')
      const distUnit = get('totalDistanceUnit') || distance?.getAttribute('unit')
      const distanceFactor = { mi: 1.609344, km: 1, m: .001 }[distUnit]
      result.push(metric(source, 'activity', date, number(get('duration')) * durationFactor, detail))
      result.push(metric(source, 'distance', date, number(get('totalDistance') ?? distance?.getAttribute('sum')) * distanceFactor, detail))
      continue
    }
    const type = get('type')?.replace(/^HK(?:Quantity|Category)TypeIdentifier/, '')
    if (type === 'SleepAnalysis' && /^HKCategoryValueSleepAnalysisAsleep(?:Core|Deep|REM|Unspecified)?$/.test(get('value'))) {
      const start = parseTime(date)
      const end = parseTime(get('endDate'))
      if (Number.isFinite(start) && Number.isFinite(end) && end > start) sleepSegments.push({ start, end, endDate: get('endDate') })
      continue
    }
    if (type === 'StepCount') {
      const value = number(get('value'))
      if (Number.isFinite(value) && value >= 0) stepSamples.push({ date: String(date).slice(0, 10), sourceName: get('sourceName') || '', value })
      continue
    }
    const kind = appleTypes[type]
    if (!kind) continue
    const factors = {
      weight: { lb: .45359237, kg: 1, g: .001 },
      heart: { 'count/min': 1, bpm: 1 }, resting: { 'count/min': 1, bpm: 1 },
      hrv: { ms: 1, s: 1000 }, energy: { kcal: 1, Cal: 1, kJ: 1 / 4.184 }
    }
    result.push(metric(source, kind, date, number(get('value')) * factors[kind][unit], detail))
  }
  for (const night of mergeNights(sleepSegments)) {
    result.push(metric(source, 'sleep', night.endDate, night.hours))
  }
  for (const entry of preferredSteps(stepSamples)) {
    result.push(metric(source, 'steps', entry.date, entry.value))
  }
  return result.filter(Boolean)
}

function csv(text) {
  const rows = []
  let row = [], cell = '', quoted = false
  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    if (char === '"' && quoted && text[i + 1] === '"') {
      cell += '"'
      i++
    } else if (char === '"' && (quoted || cell === '')) {
      quoted = !quoted
    } else if (!quoted && char === ',') {
      row.push(cell)
      cell = ''
    } else if (!quoted && (char === '\n' || char === '\r')) {
      row.push(cell)
      if (row.some((field) => field.trim())) rows.push(row)
      row = []
      cell = ''
      if (char === '\r' && text[i + 1] === '\n') i++
    } else {
      cell += char
    }
  }
  if (quoted) throw new Error('The CSV contains an unclosed quoted field.')
  row.push(cell)
  if (row.some((field) => field.trim())) rows.push(row)
  return rows
}

function readCsv(text, source) {
  const [header = [], ...rows] = csv(text.replace(/^\uFEFF/, ''))
  const columns = header.map((name) => name.trim().toLowerCase())
  return rows.flatMap((row) => {
    const get = (name) => row[columns.indexOf(name)]
    const value = (name) => number(get(name))
    if (source === 'Strava') {
      const rawDate = get('activity date')
      const date = /^[A-Za-z]{3} /.test(rawDate) ? rawDate + ' UTC' : rawDate
      const detail = get('activity id') || get('activity type') || ''
      const duration = value('moving time')
      const firstDistance = columns.indexOf('distance')
      const lastDistance = columns.lastIndexOf('distance')
      const distance = lastDistance > firstDistance ? number(row[lastDistance]) / 1000 : value('distance')
      return [
        metric(source, 'activity', date, (Number.isFinite(duration) ? duration : value('elapsed time')) / 60, detail),
        metric(source, 'distance', date, distance, detail)
      ].filter(Boolean)
    }
    const date = get('wake onset') || get('cycle start time') || get('workout start time') || get('sleep onset')
    const columnsToImport = [
      ['recovery', 'recovery score %', 1], ['resting', 'resting heart rate (bpm)', 1],
      ['hrv', 'heart rate variability (ms)', 1], ['strain', 'day strain', 1],
      ['sleep', 'asleep duration (min)', 1 / 60], ['activity', 'duration (min)', 1], ['energy', 'energy burned (cal)', 1],
      ['heart', 'average hr (bpm)', 1]
    ]
    return columnsToImport.map(([kind, column, factor]) => {
      const isWorkout = Boolean(get('workout start time'))
      if (kind === 'sleep' && (get('nap') ?? get('nap?'))?.toLowerCase() === 'true') return null
      const metricDate = isWorkout ? get('workout start time') : date
      return metric(source, kind, metricDate, value(column) * factor, isWorkout ? get('activity name') : '')
    }).filter(Boolean)
  })
}

const goalForm = $('goals')
const current = goalForm.elements.current
const target = goalForm.elements.target
const weightUnit = $('weight-unit')
const distanceUnit = $('distance-unit')
const asKg = (value) => value * (weightUnit.value === 'lb' ? .45359237 : 1)
const fromKg = (value) => value / (weightUnit.value === 'lb' ? .45359237 : 1)
const asKm = (value) => value * (distanceUnit.value === 'mi' ? 1.609344 : 1)
const fromKm = (value) => value / (distanceUnit.value === 'mi' ? 1.609344 : 1)
const format = (value) => Number(value.toFixed(1)).toLocaleString()
let oldWeightUnit = weightUnit.value
function fillGoal() {
  current.value = state.goal ? fromKg(state.goal.current).toFixed(1) : ''
  target.value = state.goal ? fromKg(state.goal.target).toFixed(1) : ''
}
function fillUnits() {
  weightUnit.value = state.units.weight
  distanceUnit.value = state.units.distance
  oldWeightUnit = weightUnit.value
}
weightUnit.addEventListener('change', () => {
  const ratio = oldWeightUnit === 'lb' ? .45359237 : 1 / .45359237
  for (const input of [current, target]) {
    if (input.value !== '') input.value = (Number(input.value) * ratio).toFixed(1)
  }
  oldWeightUnit = weightUnit.value
  state.units.weight = weightUnit.value
  savePrefs()
  render()
  document.dispatchEvent(new Event('forge:units'))
})
distanceUnit.addEventListener('change', () => {
  state.units.distance = distanceUnit.value
  savePrefs()
  render()
  document.dispatchEvent(new Event('forge:units'))
})
goalForm.addEventListener('submit', (event) => {
  event.preventDefault()
  state.goal = { current: asKg(Number(current.value)), target: asKg(Number(target.value)) }
  save('Weight goal saved.')
})
$('use-weight').addEventListener('click', () => {
  const latest = sorted().find((item) => item.kind === 'weight')
  if (latest) current.value = fromKg(latest.value).toFixed(1)
})
const hints = {
  'Apple Health': 'Unzip the Apple Health export and select export.xml.',
  WHOOP: 'Unzip the WHOOP export and select physiological_cycles.csv, sleeps.csv, or workouts.csv.',
  Strava: 'Unzip the Strava archive and select activities.csv. A single Distance column is interpreted as kilometers. If the file has two, the second is read in meters.'
}
function updateSource() {
  const source = $('source').value
  $('files').accept = source === 'Apple Health' ? '.xml' : '.csv'
  $('files').value = ''
  $('file-help').textContent = hints[source]
}
$('source').addEventListener('change', updateSource)
$('import-form').addEventListener('submit', async (event) => {
  event.preventDefault()
  const source = $('source').value
  const files = Array.from($('files').files)
  const controls = [$('source'), $('files'), event.submitter, $('demo'), $('clear')].filter(Boolean)
  controls.forEach((control) => { control.disabled = true })
  setStatus('Reading export files…')
  const errors = []
  const imported = []
  try {
    for (const file of files) {
      try {
        if (file.size > 100 * 1024 * 1024) throw new Error('The file exceeds the 100 MB browser import limit.')
        const text = await file.text()
        const data = source === 'Apple Health' ? apple(text) : readCsv(text, source)
        if (!data.length) throw new Error('No supported measurements found.')
        imported.push(data)
      } catch (error) {
        errors.push(file.name + ' — ' + error.message)
      }
    }
    if (imported.length) {
      const previous = state.demo ? [] : state.metrics
      const { metrics, added } = mergeMetrics(previous, imported.flat())
      state.metrics = metrics
      state.demo = false
      $('files').value = ''
      setStatus('Saving…')
      await persistMetrics()
      save([added + ' new measurements imported.', ...errors].join(' '))
    } else {
      setStatus(errors.join(' '))
    }
  } finally {
    controls.forEach((control) => { control.disabled = false })
  }
})
$('clear').addEventListener('click', () => {
  if (!confirm('Clear your imports, goals, training plan, logs, and photos from this browser?')) return
  state = { goal: null, metrics: [], demo: false, units: { weight: 'lb', distance: 'km' } }
  document.dispatchEvent(new Event('forge:clear'))
  try { localStorage.removeItem(storageKey) } catch {}
  fillGoal()
  fillUnits()
  save('Saved data cleared.')
  idbClear('metrics').catch(() => {})
  document.dispatchEvent(new Event('forge:units'))
})
$('demo').addEventListener('click', async () => {
  if (state.metrics.length && !state.demo) {
    setStatus('Sample data is available when the dashboard has no imported metrics.')
    return
  }
  const demoButton = $('demo')
  demoButton.disabled = true
  try {
    const demoRaw = [
      ['Apple Health', 'weight', demoDate(7), 77.3],
      ['Apple Health', 'weight', demoDate(0), 76.8],
      ['WHOOP', 'sleep', demoDate(1), 7.5],
      ['WHOOP', 'recovery', demoDate(0), 81],
      ['WHOOP', 'resting', demoDate(0), 56],
      ['Strava', 'activity', demoDate(0), 32],
      ['Strava', 'distance', demoDate(0), 5.1]
    ].map((entry) => metric(...entry))
    state.metrics = mergeMetrics([], demoRaw).metrics
    state.demo = true
    setStatus('Saving…')
    await persistMetrics()
    save('Synthetic sample data loaded.')
  } finally {
    demoButton.disabled = false
  }
})
function demoDate(daysAgo) {
  const date = new Date()
  date.setDate(date.getDate() - daysAgo)
  return date.toLocaleDateString('sv-SE')
}
function sorted() {
  return [...state.metrics].sort((a, b) => b.time - a.time)
}
function display(item) {
  const weight = item.kind === 'weight'
  const distance = item.kind === 'distance'
  const value = weight ? fromKg(item.value) : distance ? fromKm(item.value) : item.value
  const suffix = weight ? weightUnit.value : distance ? distanceUnit.value : units[item.kind]
  return [format(value), suffix].filter(Boolean).join(' ')
}
function element(tag, text, parent) {
  const node = document.createElement(tag)
  if (text) node.textContent = text
  parent.append(node)
  return node
}
function render() {
  const all = sorted()
  const filter = $('filter').value
  const visible = all.filter((item) => filter === 'All sources' || item.source === filter)
  const latest = new Map()
  for (const item of visible) {
    if (!latest.has(item.kind)) latest.set(item.kind, item)
  }
  $('use-weight').disabled = state.demo || !all.some((item) => item.kind === 'weight')
  const goal = state.goal
  $('goal-summary').textContent = goal ? (
    'Saved: ' + format(fromKg(goal.current)) + ' → ' + format(fromKg(goal.target)) + ' ' + weightUnit.value +
    ' · ' + format(Math.abs(fromKg(goal.target - goal.current))) + ' ' + weightUnit.value + ' from target'
  ) : 'Enter your current and target weight to track the gap.'
  $('metrics').replaceChildren()
  if (!latest.size) element('p', 'Import an export file or load sample data to see measurements.', $('metrics'))
  for (const [kind, item] of latest) {
    const card = element('article', '', $('metrics'))
    card.className = 'card'
    element('small', labels[kind], card)
    element('strong', display(item), card)
    element('small', (state.demo ? 'Sample · ' : '') + item.source + ' · ' + item.date, card)
  }
  $('history').hidden = !latest.size
  const series = $('series')
  const selected = series.value
  series.replaceChildren()
  for (const kind of latest.keys()) element('option', labels[kind], series).value = kind
  if (latest.has(selected)) series.value = selected
  document.dispatchEvent(new Event('forge:metrics'))
  $('rows').replaceChildren()
  for (const item of visible.filter((record) => record.kind === series.value).slice(0, 100)) {
    const row = element('tr', '', $('rows'))
    for (const value of [item.date, item.source, display(item)]) element('td', value, row)
  }
}
$('filter').addEventListener('change', render)
$('series').addEventListener('change', render)

const exercises = {
  'Lower body': ['Goblet squat', 'Barbell back squat', 'Back Squat', 'Romanian deadlift', 'Deadlift', 'Reverse lunge', 'Step-up', 'Leg press', 'Standing calf raise', 'Glute bridge'],
  Push: ['Push-up', 'Dumbbell bench press', 'Barbell bench press', 'Dumbbell shoulder press', 'Lateral raise', 'Cable triceps pushdown'],
  Pull: ['Pull-up', 'Lat pulldown', 'One-arm dumbbell row', 'Seated cable row', 'Face pull', 'Dumbbell biceps curl'],
  Core: ['Front plank', 'Side plank', 'Dead bug', 'Bird dog', 'Pallof press', 'Suitcase carry'],
  'Cardio and mobility': ['Treadmill walking', 'Rowing machine', 'Stationary cycling', 'Jump rope', 'Hip flexor stretch', 'Thoracic rotation']
}
function renderLibrary() {
  const query = $('exercise-search').value.trim().toLowerCase()
  const library = $('library')
  library.replaceChildren()
  for (const [group, names] of Object.entries(exercises)) {
    const matches = names.filter((name) => (group + ' ' + name).toLowerCase().includes(query))
    if (!matches.length) continue
    const card = element('article', '', library)
    card.className = 'card'
    element('h3', group, card)
    for (const name of matches) {
      const link = element('a', name + ' ↗', card)
      link.href = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(name + ' exercise form tutorial')
      link.target = '_blank'
      link.rel = 'noopener noreferrer'
      link.setAttribute('aria-label', name + ' form tutorials on YouTube (opens in a new tab)')
    }
  }
  if (!library.children.length) element('p', 'No exercises match that search.', library)
}
$('exercise-search').addEventListener('input', renderLibrary)
fillUnits()
fillGoal()
updateSource()
renderLibrary()
initMetrics()
