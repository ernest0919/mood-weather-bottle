import type { MoodEntry, MoodEntryInput, MoodWeather } from '../types'

const STORAGE_KEY = 'mood-weather-bottle.entries.v1'

const encouragements: Record<MoodWeather, string[]> = {
  sunny: [
    '今天的你有在发光。把这份轻盈好好收起来，它会在别的日子里继续照亮你。',
    '能感受到好心情，本身就是很珍贵的能力。谢谢你认真接住了今天。',
  ],
  cloudy: [
    '阴天也不是坏天气，它只是提醒你可以把步子放慢一点。你不用一直明亮，也值得被喜欢。',
    '今天也许不算轻松，但你已经在好好生活了。慢慢来，云会移动，心也会透气。',
  ],
  rainy: [
    '如果今天有点难过，就先不要急着变好。被雨淋到的人，也可以先被温柔地抱一会儿。',
    '你的低落不是麻烦，它只是心在请求照顾。今晚先对自己柔软一点。',
  ],
  stormy: [
    '雷雨来的时候，先找一个安全的小角落。你不需要立刻解决全部，只要先陪自己撑过这一阵。',
    '现在的混乱不会定义你。先呼吸，先喝水，先把自己放回地面，后面的事可以慢慢处理。',
  ],
  rainbow: [
    '你走过了一段不容易的路，所以这道彩虹很值得。请允许自己开心，也允许希望回来。',
    '今天像一个小小转弯。不是所有事都好了，但你看见了光，这已经很了不起。',
  ],
}

function isMoodWeather(value: unknown): value is MoodWeather {
  return (
    value === 'sunny' ||
    value === 'cloudy' ||
    value === 'rainy' ||
    value === 'stormy' ||
    value === 'rainbow'
  )
}

function isMoodEntry(value: unknown): value is MoodEntry {
  if (!value || typeof value !== 'object') return false
  const entry = value as Record<string, unknown>
  return (
    typeof entry.id === 'string' &&
    typeof entry.date === 'string' &&
    isMoodWeather(entry.weather) &&
    typeof entry.note === 'string' &&
    typeof entry.encouragement === 'string' &&
    typeof entry.createdAt === 'string' &&
    typeof entry.updatedAt === 'string'
  )
}

function createId() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `mood-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function readEntries() {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return []

  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(isMoodEntry)
  } catch {
    return []
  }
}

function writeEntries(entries: MoodEntry[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries))
}

function pickEncouragement(weather: MoodWeather, note: string) {
  const pool = encouragements[weather]
  const index = note.length % pool.length
  return pool[index]
}

export const moodApi = {
  list() {
    return readEntries().sort((a, b) => b.date.localeCompare(a.date))
  },

  getByDate(date: string) {
    return readEntries().find((entry) => entry.date === date) ?? null
  },

  save(input: MoodEntryInput) {
    const now = new Date().toISOString()
    const entries = readEntries()
    const existing = entries.find((entry) => entry.date === input.date)
    const note = input.note.trim()

    const next: MoodEntry = {
      id: existing?.id ?? createId(),
      date: input.date,
      weather: input.weather,
      note,
      encouragement: pickEncouragement(input.weather, note),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    }

    const rest = entries.filter((entry) => entry.date !== input.date)
    const updated = [next, ...rest].sort((a, b) => b.date.localeCompare(a.date))
    writeEntries(updated)
    return next
  },
}
