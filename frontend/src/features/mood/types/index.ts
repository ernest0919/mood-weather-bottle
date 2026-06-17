export type MoodWeather = 'sunny' | 'cloudy' | 'rainy' | 'stormy' | 'rainbow'

export type MoodEntry = {
  id: string
  date: string
  weather: MoodWeather
  note: string
  encouragement: string
  createdAt: string
  updatedAt: string
}

export type MoodEntryInput = {
  date: string
  weather: MoodWeather
  note: string
}

export type MoodWeatherOption = {
  value: MoodWeather
  label: string
  symbol: string
  shortHint: string
}

export const moodWeatherOptions: MoodWeatherOption[] = [
  {
    value: 'sunny',
    label: '晴天',
    symbol: 'SUN',
    shortHint: '把今天的好状态收进瓶子里',
  },
  {
    value: 'cloudy',
    label: '阴天',
    symbol: 'CLD',
    shortHint: '慢一点也没有关系',
  },
  {
    value: 'rainy',
    label: '雨天',
    symbol: 'RAN',
    shortHint: '难过可以被轻轻接住',
  },
  {
    value: 'stormy',
    label: '雷雨',
    symbol: 'STM',
    shortHint: '先稳住，再向前一点点',
  },
  {
    value: 'rainbow',
    label: '彩虹',
    symbol: 'RBW',
    shortHint: '转机值得被认真纪念',
  },
]
