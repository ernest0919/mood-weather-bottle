import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { moodApi } from '../api'
import type { MoodEntry, MoodEntryInput } from '../types'

function toDateKey(date: Date) {
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  return `${year}-${month}-${day}`
}

function diffInDays(a: string, b: string) {
  const start = new Date(`${a}T00:00:00`).getTime()
  const end = new Date(`${b}T00:00:00`).getTime()
  return Math.round((end - start) / 86_400_000)
}

export const useMoodStore = defineStore('mood', () => {
  const entries = ref<MoodEntry[]>(moodApi.list())
  const selectedDate = ref(toDateKey(new Date()))

  const entriesByDate = computed(() => {
    const map = new Map<string, MoodEntry>()
    for (const entry of entries.value) {
      map.set(entry.date, entry)
    }
    return map
  })

  const selectedEntry = computed(() => entriesByDate.value.get(selectedDate.value) ?? null)

  const monthEntries = computed(() => {
    const monthKey = selectedDate.value.slice(0, 7)
    return entries.value.filter((entry) => entry.date.startsWith(monthKey))
  })

  const mostFrequentWeather = computed(() => {
    const counts = new Map<MoodEntry['weather'], number>()
    for (const entry of monthEntries.value) {
      counts.set(entry.weather, (counts.get(entry.weather) ?? 0) + 1)
    }

    let best: MoodEntry['weather'] | null = null
    let bestCount = 0
    for (const [weather, count] of counts) {
      if (count > bestCount) {
        best = weather
        bestCount = count
      }
    }
    return best ? { weather: best, count: bestCount } : null
  })

  const streakDays = computed(() => {
    const recorded = new Set(entries.value.map((entry) => entry.date))
    let cursor = new Date()
    let streak = 0

    while (recorded.has(toDateKey(cursor))) {
      streak += 1
      cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() - 1)
    }

    return streak
  })

  const recordedDays = computed(() => entries.value.length)

  const daysSinceLastEntry = computed(() => {
    const latest = entries.value[0]
    if (!latest) return null
    return diffInDays(latest.date, toDateKey(new Date()))
  })

  function selectDate(date: string) {
    selectedDate.value = date
  }

  function save(input: MoodEntryInput) {
    const entry = moodApi.save(input)
    entries.value = moodApi.list()
    selectedDate.value = entry.date
    return entry
  }

  return {
    entries,
    entriesByDate,
    selectedDate,
    selectedEntry,
    monthEntries,
    mostFrequentWeather,
    streakDays,
    recordedDays,
    daysSinceLastEntry,
    selectDate,
    save,
  }
})
