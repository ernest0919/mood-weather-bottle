<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useMoodStore } from '../store'
import { moodWeatherOptions, type MoodEntry, type MoodWeather } from '../types'

const store = useMoodStore()
const {
  entriesByDate,
  monthEntries,
  mostFrequentWeather,
  recordedDays,
  selectedDate,
  selectedEntry,
  streakDays,
} = storeToRefs(store)

const draftWeather = ref<MoodWeather>('sunny')
const draftNote = ref('')
const notice = ref('')

const today = toDateKey(new Date())
const calendarCursor = ref(toMonthKey(new Date()))

const selectedWeatherOption = computed(() => getWeatherOption(draftWeather.value))
const selectedDateLabel = computed(() => formatReadableDate(selectedDate.value))
const selectedEntryOption = computed(() =>
  selectedEntry.value ? getWeatherOption(selectedEntry.value.weather) : null,
)
const mostWeatherOption = computed(() =>
  mostFrequentWeather.value ? getWeatherOption(mostFrequentWeather.value.weather) : null,
)

const monthlyWeatherReview = computed(() => {
  const total = monthEntries.value.length
  return moodWeatherOptions.map((option) => {
    const count = monthEntries.value.filter((entry) => entry.weather === option.value).length
    return {
      ...option,
      count,
      percent: total ? Math.round((count / total) * 100) : 0,
    }
  })
})

const monthSummary = computed(() => {
  if (!monthEntries.value.length) {
    return '这个月还没有开始收集情绪。先从今天的一小句开始，也很好。'
  }

  const dominant = mostWeatherOption.value
  const stormyDays = monthEntries.value.filter((entry) => entry.weather === 'stormy').length
  const rainbowDays = monthEntries.value.filter((entry) => entry.weather === 'rainbow').length

  if (rainbowDays >= 2) {
    return `这个月的你已经好几次看见彩虹。不是每天都轻松，但你有能力把转机认出来。`
  }
  if (stormyDays >= 2) {
    return `这个月有些日子像雷雨，但你仍然把它们记录下来了。能说出来，本身就是在照顾自己。`
  }
  if (dominant) {
    return `这个月出现最多的是${dominant.label}。它像这个月的底色，提醒你认真看见自己的状态。`
  }
  return '这个月的情绪正在慢慢长出形状。每一个瓶子都算数。'
})

const letterToPastSelf = computed(() => {
  const latest = monthEntries.value[0]
  if (!latest) {
    return '亲爱的过去的我：不用急着变好，先写下一句话。你愿意靠近自己，就是开始。'
  }

  const option = getWeatherOption(latest.weather)
  return `亲爱的过去的我：那天你把${option.label}装进瓶子，也把一句真实的话留了下来。谢谢你没有忽略自己。现在的我想告诉你，我们正在一点点往前走。`
})

const calendarTitle = computed(() => {
  const [year, month] = calendarCursor.value.split('-')
  return `${year} 年 ${Number(month)} 月`
})

const calendarDays = computed(() => buildCalendarDays(calendarCursor.value, entriesByDate.value))

watch(
  selectedEntry,
  (entry) => {
    if (entry) {
      draftWeather.value = entry.weather
      draftNote.value = entry.note
      return
    }
    draftWeather.value = 'sunny'
    draftNote.value = ''
  },
  { immediate: true },
)

function toDateKey(date: Date) {
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  return `${year}-${month}-${day}`
}

function toMonthKey(date: Date) {
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  return `${year}-${month}`
}

function getWeatherOption(weather: MoodWeather) {
  return moodWeatherOptions.find((option) => option.value === weather) ?? moodWeatherOptions[0]
}

function getBottleImage(weather: MoodWeather) {
  return `/mood-bottles/${weather}.png`
}

function formatReadableDate(dateKey: string) {
  const [, month, day] = dateKey.split('-')
  return `${Number(month)} 月 ${Number(day)} 日`
}

function buildCalendarDays(monthKey: string, entryMap: Map<string, MoodEntry>) {
  const [year, month] = monthKey.split('-').map(Number)
  const firstDay = new Date(year, month - 1, 1)
  const startOffset = firstDay.getDay()
  const daysInMonth = new Date(year, month, 0).getDate()
  const cells: Array<{ date: string; day: number | null; entry: MoodEntry | null; isToday: boolean }> = []

  for (let i = 0; i < startOffset; i += 1) {
    cells.push({ date: '', day: null, entry: null, isToday: false })
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = `${monthKey}-${`${day}`.padStart(2, '0')}`
    cells.push({
      date,
      day,
      entry: entryMap.get(date) ?? null,
      isToday: date === today,
    })
  }

  return cells
}

function moveMonth(delta: number) {
  const [year, month] = calendarCursor.value.split('-').map(Number)
  calendarCursor.value = toMonthKey(new Date(year, month - 1 + delta, 1))
}

function selectDate(date: string) {
  if (!date) return
  store.selectDate(date)
}

function saveMood() {
  const note = draftNote.value.trim()
  if (!note) {
    notice.value = '给今天留一句话吧，哪怕很短也可以。'
    return
  }

  store.save({
    date: selectedDate.value,
    weather: draftWeather.value,
    note,
  })
  calendarCursor.value = selectedDate.value.slice(0, 7)
  notice.value = '今天的情绪已经收进瓶子里了。'
}
</script>

<template>
  <section class="mood-page">
    <header class="mood-hero">
      <div>
        <p class="mood-hero__eyebrow">Mood Weather Bottle</p>
        <h1>情绪天气瓶</h1>
        <p class="mood-hero__copy">给今天选一种天气，再把心里的话轻轻放进瓶子。</p>
      </div>
      <div class="mood-hero__bottle" :class="`is-${draftWeather}`">
        <span>{{ selectedWeatherOption.symbol }}</span>
      </div>
    </header>

    <div class="mood-grid">
      <section class="mood-panel mood-panel--compose">
        <div class="mood-panel__head">
          <div>
            <p class="mood-panel__label">今日记录</p>
            <h2>{{ selectedDateLabel }}</h2>
          </div>
          <button class="mood-link" type="button" @click="selectDate(today)">回到今天</button>
        </div>

        <div class="weather-heading">
          <div class="weather-heading__icon">
            <span class="weather-icon weather-icon--mini is-sunny">
              <span class="weather-icon__sun"></span>
              <span class="weather-icon__cloud"></span>
            </span>
          </div>
          <div>
            <h3>选择天气</h3>
            <p>选一个天气，开启美好的一天</p>
          </div>
        </div>

        <div class="weather-picker" aria-label="选择今天的情绪天气">
          <button
            v-for="option in moodWeatherOptions"
            :key="option.value"
            type="button"
            class="weather-picker__item"
            :class="[`is-${option.value}`, { 'is-active': draftWeather === option.value }]"
            @click="draftWeather = option.value"
          >
            <span class="weather-picker__art" aria-hidden="true">
              <span class="weather-icon" :class="`is-${option.value}`">
                <span class="weather-icon__sun"></span>
                <span class="weather-icon__cloud"></span>
                <span class="weather-icon__drops"></span>
                <span class="weather-icon__bolt"></span>
                <span class="weather-icon__rainbow"></span>
              </span>
            </span>
            <span class="weather-picker__text">
              <strong>{{ option.label }}</strong>
              <span>{{ option.symbol }}</span>
              <i></i>
            </span>
          </button>
        </div>

        <p class="mood-hint">{{ selectedWeatherOption.shortHint }}</p>

        <label class="mood-note">
          <span>今天想留在瓶子里的话</span>
          <textarea
            v-model="draftNote"
            maxlength="120"
            placeholder="比如：今天有点累，但我还是完成了一件小事。"
          />
        </label>

        <div class="mood-actions">
          <span>{{ draftNote.trim().length }}/120</span>
          <button type="button" class="mood-save" @click="saveMood">收进瓶子</button>
        </div>

        <p v-if="notice" class="mood-notice">{{ notice }}</p>
      </section>

      <section class="mood-panel mood-panel--bottle">
        <p class="mood-panel__label">情绪瓶</p>
        <div v-if="selectedEntry" class="bottle-card" :class="`is-${selectedEntry.weather}`">
          <div class="bottle-card__scene">
            <img
              class="bottle-card__image"
              :src="getBottleImage(selectedEntry.weather)"
              :alt="`${selectedEntryOption?.label}情绪瓶`"
            />
          </div>
          <div class="bottle-card__content">
            <p class="bottle-card__date">{{ selectedDateLabel }}</p>
            <h2>{{ selectedEntryOption?.label }}情绪瓶</h2>
            <p class="bottle-card__note">{{ selectedEntry.note }}</p>
            <p class="bottle-card__encouragement">{{ selectedEntry.encouragement }}</p>
          </div>
        </div>
        <div v-else class="empty-bottle">
          <div class="empty-bottle__shape">BOT</div>
          <p>这一天还没有装进情绪。可以补记，也可以只让它安静地空着。</p>
        </div>
      </section>
    </div>

    <section class="mood-stats" aria-label="情绪统计">
      <article>
        <strong>{{ recordedDays }}</strong>
        <span>累计记录</span>
      </article>
      <article>
        <strong>{{ streakDays }}</strong>
        <span>连续记录</span>
      </article>
      <article>
        <strong>{{ mostWeatherOption?.label ?? '暂无' }}</strong>
        <span>本月最多天气</span>
      </article>
      <article>
        <strong>{{ monthEntries.length }}</strong>
        <span>本月瓶子</span>
      </article>
    </section>

    <section class="mood-review">
      <div class="mood-review__main">
        <p class="mood-panel__label">情绪回顾</p>
        <h2>本月情绪分布</h2>
        <div class="mood-review__bars">
          <div
            v-for="item in monthlyWeatherReview"
            :key="item.value"
            class="mood-review__bar"
            :class="`is-${item.value}`"
          >
            <div class="mood-review__bar-head">
              <span>{{ item.label }}</span>
              <strong>{{ item.count }} 天</strong>
            </div>
            <div class="mood-review__track">
              <span :style="{ width: `${item.percent}%` }"></span>
            </div>
          </div>
        </div>
      </div>

      <article class="mood-review__card">
        <span>本月总结</span>
        <p>{{ monthSummary }}</p>
      </article>

      <article class="mood-review__card mood-review__card--letter">
        <span>给过去自己的小纸条</span>
        <p>{{ letterToPastSelf }}</p>
      </article>
    </section>

    <section class="mood-calendar">
      <header class="mood-calendar__head">
        <button type="button" aria-label="上个月" @click="moveMonth(-1)">&lt;</button>
        <h2>{{ calendarTitle }}</h2>
        <button type="button" aria-label="下个月" @click="moveMonth(1)">&gt;</button>
      </header>

      <div class="mood-calendar__weekdays">
        <span>日</span>
        <span>一</span>
        <span>二</span>
        <span>三</span>
        <span>四</span>
        <span>五</span>
        <span>六</span>
      </div>

      <div class="mood-calendar__grid">
        <button
          v-for="(cell, index) in calendarDays"
          :key="cell.date || `blank-${index}`"
          type="button"
          class="calendar-day"
          :class="[
            cell.entry ? `is-${cell.entry.weather}` : '',
            {
              'is-empty': !cell.day,
              'is-selected': cell.date === selectedDate,
              'is-today': cell.isToday,
            },
          ]"
          :disabled="!cell.day"
          @click="selectDate(cell.date)"
        >
          <span class="calendar-day__number">{{ cell.day }}</span>
          <span v-if="cell.entry" class="calendar-day__weather">
            {{ getWeatherOption(cell.entry.weather).symbol }}
          </span>
        </button>
      </div>
    </section>
  </section>
</template>

<style lang="less" scoped>
.mood-page {
  max-width: 1120px;
  margin: 0 auto;
  color: #38404a;
}

.mood-hero {
  min-height: 180px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding: 30px;
  border: 1px solid #f1d8dc;
  border-radius: 8px;
  background:
    linear-gradient(135deg, rgba(255, 245, 236, 0.96), rgba(239, 248, 255, 0.96)),
    #fff7ef;
  box-shadow: 0 18px 50px rgba(173, 118, 117, 0.14);

  h1 {
    margin: 6px 0 10px;
    font-size: 36px;
    line-height: 1.2;
  }

  &__eyebrow {
    color: #d9777d;
    font-weight: 700;
    font-size: 13px;
    letter-spacing: 0;
  }

  &__copy {
    max-width: 520px;
    color: #6f7782;
    font-size: 16px;
  }

  &__bottle {
    width: 120px;
    height: 150px;
    flex: 0 0 auto;
    display: grid;
    place-items: center;
    border: 5px solid rgba(255, 255, 255, 0.8);
    border-radius: 52px 52px 26px 26px;
    box-shadow: inset 0 -24px 42px rgba(255, 255, 255, 0.48), 0 14px 28px rgba(95, 96, 120, 0.16);
    font-weight: 800;
    color: rgba(55, 65, 81, 0.68);
  }
}

.mood-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(300px, 0.95fr);
  gap: 20px;
  margin-top: 20px;
}

.mood-panel,
.mood-calendar {
  border: 1px solid #eadde1;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 12px 34px rgba(135, 121, 137, 0.1);
}

.mood-panel {
  padding: 22px;

  &__head {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    align-items: flex-start;
    margin-bottom: 18px;
  }

  &__label {
    margin-bottom: 6px;
    color: #d9777d;
    font-size: 13px;
    font-weight: 700;
  }

  h2 {
    font-size: 24px;
    line-height: 1.25;
  }
}

.mood-link {
  border: 0;
  background: #fff1f3;
  color: #bd5f67;
  border-radius: 999px;
  padding: 8px 14px;
  cursor: pointer;
}

.weather-heading {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 18px;

  &__icon {
    width: 52px;
    height: 52px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: linear-gradient(145deg, #fff8da, #f7e5ff 82%);
    box-shadow: 0 12px 28px rgba(160, 172, 207, 0.16);
  }

  h3 {
    color: #273652;
    font-size: 24px;
    line-height: 1.2;
  }

  p {
    margin-top: 4px;
    color: #8490a3;
    font-size: 15px;
  }
}

.weather-picker {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;

  &__item {
    position: relative;
    min-height: 142px;
    border: 1px solid rgba(214, 224, 242, 0.86);
    border-radius: 8px;
    background: linear-gradient(145deg, rgba(255, 255, 255, 0.98), rgba(247, 251, 255, 0.96));
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: 24px;
    padding: 22px 26px;
    color: #273652;
    cursor: pointer;
    overflow: hidden;
    box-shadow:
      inset 0 0 0 1px rgba(255, 255, 255, 0.8),
      0 12px 28px rgba(125, 143, 180, 0.08);
    transition:
      transform 180ms ease,
      border-color 180ms ease,
      box-shadow 180ms ease;

    &::before {
      content: '';
      position: absolute;
      inset: 0;
      opacity: 0.82;
      pointer-events: none;
    }

    &:hover {
      transform: translateY(-2px);
      box-shadow:
        inset 0 0 0 1px rgba(255, 255, 255, 0.86),
        0 20px 42px rgba(125, 143, 180, 0.14);
    }

    &.is-active {
      border-color: #ff8d99;
      box-shadow:
        inset 0 0 0 1px rgba(255, 255, 255, 0.9),
        0 18px 46px rgba(255, 141, 153, 0.22);
      transform: translateY(-2px);
    }

    &.is-sunny::before {
      background: radial-gradient(circle at 24% 44%, rgba(255, 228, 145, 0.42), transparent 30%);
    }

    &.is-cloudy::before {
      background: radial-gradient(circle at 25% 48%, rgba(192, 215, 255, 0.32), transparent 32%);
    }

    &.is-rainy::before {
      background: radial-gradient(circle at 24% 48%, rgba(171, 208, 255, 0.3), transparent 34%);
    }

    &.is-stormy::before {
      background: radial-gradient(circle at 24% 48%, rgba(196, 176, 246, 0.34), transparent 34%);
    }

    &.is-rainbow {
      grid-column: span 1;

      &::before {
        background: radial-gradient(circle at 24% 48%, rgba(255, 190, 211, 0.28), transparent 34%);
      }
    }
  }

  &__art,
  &__text {
    position: relative;
    z-index: 1;
  }

  &__art {
    width: 112px;
    height: 92px;
    flex: 0 0 112px;
    display: grid;
    place-items: center;
  }

  &__text {
    display: grid;
    gap: 7px;
    text-align: left;

    strong {
      font-size: 30px;
      line-height: 1.15;
    }

    span {
      font-size: 18px;
      font-weight: 800;
    }

    i {
      width: 30px;
      height: 5px;
      border-radius: 999px;
      background: currentColor;
    }
  }

  &__item.is-sunny &__text span,
  &__item.is-sunny &__text i {
    color: #f6a22c;
  }

  &__item.is-cloudy &__text span,
  &__item.is-cloudy &__text i {
    color: #8caee7;
  }

  &__item.is-rainy &__text span,
  &__item.is-rainy &__text i {
    color: #5d9bef;
  }

  &__item.is-stormy &__text span,
  &__item.is-stormy &__text i {
    color: #9b7ccc;
  }

  &__item.is-rainbow &__text span,
  &__item.is-rainbow &__text i {
    color: #f27f9a;
  }
}

.weather-icon {
  position: relative;
  width: 104px;
  height: 86px;
  display: block;
  filter: drop-shadow(0 16px 16px rgba(97, 112, 148, 0.16));

  &--mini {
    width: 38px;
    height: 32px;
    filter: none;
  }

  &__sun,
  &__cloud,
  &__drops,
  &__bolt,
  &__rainbow {
    position: absolute;
    display: block;
  }

  &__sun {
    width: 56px;
    height: 56px;
    left: 22px;
    top: 11px;
    border-radius: 50%;
    background:
      radial-gradient(circle at 34% 28%, rgba(255, 255, 255, 0.68) 0 11px, transparent 12px),
      linear-gradient(145deg, #ffe67a, #ffab32 76%);
    box-shadow:
      0 0 0 8px rgba(255, 194, 75, 0.12),
      0 0 36px rgba(255, 185, 56, 0.46);

    &::before,
    &::after {
      content: '';
      position: absolute;
      inset: -18px;
      border-radius: 50%;
      background:
        linear-gradient(#ffc84e, #ffc84e) 50% 0 / 5px 13px no-repeat,
        linear-gradient(#ffc84e, #ffc84e) 50% 100% / 5px 13px no-repeat,
        linear-gradient(90deg, #ffc84e, #ffc84e) 0 50% / 13px 5px no-repeat,
        linear-gradient(90deg, #ffc84e, #ffc84e) 100% 50% / 13px 5px no-repeat;
      opacity: 0.9;
    }

    &::after {
      transform: rotate(45deg);
      opacity: 0.72;
    }
  }

  &__cloud {
    width: 76px;
    height: 31px;
    left: 14px;
    top: 35px;
    border-radius: 999px;
    background: linear-gradient(145deg, rgba(255, 255, 255, 0.96), rgba(205, 225, 255, 0.92));
    box-shadow:
      inset 9px 8px 16px rgba(255, 255, 255, 0.82),
      inset -8px -10px 18px rgba(135, 178, 238, 0.2),
      0 12px 20px rgba(112, 145, 192, 0.12);

    &::before,
    &::after {
      content: '';
      position: absolute;
      border-radius: 50%;
      background: inherit;
      box-shadow: inherit;
    }

    &::before {
      width: 43px;
      height: 43px;
      left: 8px;
      top: -23px;
    }

    &::after {
      width: 50px;
      height: 50px;
      left: 32px;
      top: -28px;
    }
  }

  &__drops {
    left: 31px;
    top: 66px;
    width: 9px;
    height: 17px;
    border-radius: 8px 8px 10px 10px;
    background: linear-gradient(#95c8ff, #4c9af3);
    transform: rotate(12deg);
    box-shadow:
      21px 3px 0 -1px #62aaf5,
      42px -2px 0 -1px #8cc4ff;
  }

  &__bolt {
    left: 45px;
    top: 46px;
    width: 30px;
    height: 52px;
    background: linear-gradient(180deg, #ffe56c, #ffb300);
    clip-path: polygon(43% 0, 82% 0, 60% 39%, 100% 39%, 28% 100%, 45% 55%, 14% 55%);
    filter: drop-shadow(0 9px 8px rgba(255, 178, 0, 0.3));
  }

  &__rainbow {
    width: 100px;
    height: 54px;
    left: 2px;
    top: 12px;
    border-radius: 100px 100px 0 0;
    background:
      radial-gradient(ellipse at 50% 100%, transparent 0 32%, #f6e8ff 33% 43%, transparent 44%),
      conic-gradient(from 270deg at 50% 100%, #f8879e, #ffd86b, #77d892, #7db5ff, #a78bfa, #f8879e);
    clip-path: inset(0 0 42% 0);
    opacity: 0.95;

    &::before,
    &::after {
      content: '';
      position: absolute;
      width: 38px;
      height: 19px;
      bottom: 15px;
      border-radius: 999px;
      background: linear-gradient(145deg, rgba(255, 255, 255, 0.98), rgba(218, 228, 255, 0.95));
      box-shadow:
        9px -8px 0 2px rgba(255, 255, 255, 0.96),
        18px -2px 0 0 rgba(218, 228, 255, 0.94);
    }

    &::before {
      left: 0;
    }

    &::after {
      right: 0;
      transform: scaleX(-1);
    }
  }

  &.is-sunny {
    .weather-icon__cloud,
    .weather-icon__drops,
    .weather-icon__bolt,
    .weather-icon__rainbow {
      display: none;
    }
  }

  &.is-cloudy {
    .weather-icon__sun,
    .weather-icon__drops,
    .weather-icon__bolt,
    .weather-icon__rainbow {
      display: none;
    }

    .weather-icon__cloud {
      width: 96px;
      height: 36px;
      left: 4px;
      top: 38px;
      background: linear-gradient(145deg, rgba(248, 252, 255, 0.98), rgba(171, 204, 252, 0.92));
    }
  }

  &.is-rainy {
    .weather-icon__sun,
    .weather-icon__bolt,
    .weather-icon__rainbow {
      display: none;
    }

    .weather-icon__cloud {
      width: 86px;
      left: 7px;
      top: 29px;
      background: linear-gradient(145deg, rgba(246, 251, 255, 0.98), rgba(149, 183, 243, 0.92));
    }
  }

  &.is-stormy {
    .weather-icon__sun,
    .weather-icon__rainbow {
      display: none;
    }

    .weather-icon__cloud {
      width: 92px;
      left: 4px;
      top: 24px;
      background: linear-gradient(145deg, rgba(214, 202, 255, 0.98), rgba(133, 111, 211, 0.92));
    }

    .weather-icon__drops {
      opacity: 0.4;
      transform: rotate(18deg) translateY(4px);
    }
  }

  &.is-rainbow {
    .weather-icon__sun,
    .weather-icon__cloud,
    .weather-icon__drops,
    .weather-icon__bolt {
      display: none;
    }
  }

  &--mini {
    .weather-icon__sun {
      width: 22px;
      height: 22px;
      left: 11px;
      top: 4px;

      &::before,
      &::after {
        display: none;
      }
    }

    .weather-icon__cloud {
      width: 30px;
      height: 13px;
      left: 3px;
      top: 18px;

      &::before {
        width: 17px;
        height: 17px;
        top: -10px;
      }

      &::after {
        width: 18px;
        height: 18px;
        left: 15px;
        top: -11px;
      }
    }
  }
}

.mood-hint {
  margin: 14px 0 16px;
  color: #7a8490;
}

.mood-note {
  display: block;

  span {
    display: block;
    margin-bottom: 8px;
    font-weight: 700;
  }

  textarea {
    width: 100%;
    min-height: 112px;
    resize: vertical;
    border: 1px solid #eadde1;
    border-radius: 8px;
    padding: 14px;
    color: #38404a;
    font: inherit;
    line-height: 1.6;
    background: #fffbfb;

    &:focus {
      outline: 3px solid rgba(229, 141, 149, 0.22);
      border-color: #e58d95;
    }
  }
}

.mood-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  margin-top: 14px;
  color: #8a929d;
}

.mood-save {
  border: 0;
  border-radius: 999px;
  background: #e58d95;
  color: #fff;
  padding: 11px 20px;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 10px 20px rgba(229, 141, 149, 0.24);
}

.mood-notice {
  margin-top: 12px;
  color: #bd5f67;
}

.bottle-card {
  position: relative;
  min-height: 360px;
  display: grid;
  grid-template-columns: 230px minmax(0, 1fr);
  align-items: center;
  gap: 28px;
  padding: 28px;
  border-radius: 8px;
  overflow: hidden;
  background: linear-gradient(150deg, #fffefe, #f6fbff 72%, #fff7f4);
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.7),
    0 18px 42px rgba(126, 121, 159, 0.12);

  &::before {
    content: '';
    position: absolute;
    inset: 0;
    background:
      radial-gradient(circle at 15% 18%, rgba(255, 255, 255, 0.72), transparent 24%),
      radial-gradient(circle at 90% 15%, rgba(255, 255, 255, 0.55), transparent 30%),
      linear-gradient(145deg, rgba(255, 255, 255, 0.55), transparent 52%);
    pointer-events: none;
  }

  &::after {
    content: '';
    position: absolute;
    right: -44px;
    bottom: -52px;
    width: 170px;
    height: 170px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.24);
  }

  &__scene,
  &__content {
    position: relative;
    z-index: 1;
  }

  &__scene {
    position: relative;
    min-height: 300px;
    display: grid;
    place-items: center;

    &::before {
      content: '';
      position: absolute;
      width: min(250px, 84%);
      height: 88%;
      border-radius: 46%;
      background: radial-gradient(ellipse at center, rgba(255, 255, 255, 0.72), transparent 70%);
      filter: blur(18px);
      opacity: 0.76;
    }
  }

  &__image {
    position: relative;
    z-index: 2;
    width: min(215px, 100%);
    max-height: 310px;
    object-fit: contain;
    filter: drop-shadow(0 24px 26px rgba(72, 86, 124, 0.16)) saturate(1.04);
  }

  &__content {
    padding: 6px 0;
  }

  h2 {
    margin-bottom: 14px;
    color: #273652;
    font-size: 28px;
    line-height: 1.2;
  }

  &__date {
    display: inline-flex;
    margin-bottom: 10px;
    padding: 6px 11px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.5);
    color: rgba(39, 54, 82, 0.62);
    font-size: 13px;
    font-weight: 700;
  }

  &__note {
    position: relative;
    color: #3f4858;
    line-height: 1.7;
    padding: 15px 16px;
    border-radius: 8px;
    background: rgba(255, 255, 255, 0.55);
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.46);
  }

  &__encouragement {
    margin-top: 14px;
    padding: 15px 16px;
    border-radius: 8px;
    background: rgba(255, 255, 255, 0.7);
    color: #566174;
    line-height: 1.7;
    box-shadow: 0 12px 24px rgba(97, 105, 150, 0.08);
  }
}

.bottle-card.is-sunny {
  background: linear-gradient(150deg, #fff6d6, #fffdf7 44%, #ffe0ad);
}

.bottle-card.is-cloudy {
  background: linear-gradient(150deg, #f3f8ff, #fff 48%, #dfeaf6);
}

.bottle-card.is-rainy {
  background: linear-gradient(150deg, #edf8ff, #fff 46%, #cfe8ff);
}

.bottle-card.is-stormy {
  background: linear-gradient(150deg, #f4f0ff, #fff 44%, #cfc5ef);
}

.bottle-card.is-rainbow {
  background: linear-gradient(150deg, #ffeaf2, #fffdf6 44%, #dcf4e8);
}

.empty-bottle {
  min-height: 318px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 18px;
  color: #818996;
  text-align: center;

  &__shape {
    width: 94px;
    height: 124px;
    display: grid;
    place-items: center;
    border: 3px dashed #dbcbd0;
    border-radius: 42px 42px 20px 20px;
    color: #b7a5ac;
    font-size: 12px;
    font-weight: 800;
  }
}

.mood-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
  margin: 20px 0;

  article {
    padding: 18px;
    border: 1px solid #eadde1;
    border-radius: 8px;
    background: #fff;
    box-shadow: 0 10px 28px rgba(135, 121, 137, 0.08);
  }

  strong,
  span {
    display: block;
  }

  strong {
    min-height: 34px;
    color: #d9777d;
    font-size: 26px;
    line-height: 1.25;
  }

  span {
    color: #7a8490;
    font-size: 13px;
  }
}

.mood-review {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) repeat(2, minmax(220px, 0.9fr));
  gap: 16px;
  margin: 20px 0;

  &__main,
  &__card {
    border: 1px solid #eadde1;
    border-radius: 8px;
    background:
      linear-gradient(145deg, rgba(255, 255, 255, 0.96), rgba(255, 248, 249, 0.92)),
      #fff;
    box-shadow: 0 12px 34px rgba(135, 121, 137, 0.1);
  }

  &__main {
    padding: 20px;

    h2 {
      color: #273652;
      font-size: 22px;
      line-height: 1.25;
    }
  }

  &__bars {
    display: grid;
    gap: 13px;
    margin-top: 18px;
  }

  &__bar-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 7px;
    color: #5d6675;
    font-size: 14px;

    strong {
      color: #273652;
      font-size: 13px;
    }
  }

  &__track {
    height: 9px;
    border-radius: 999px;
    background: #f3edf0;
    overflow: hidden;

    span {
      display: block;
      min-width: 8px;
      height: 100%;
      border-radius: inherit;
      transition: width 220ms ease;
    }
  }

  &__bar.is-sunny &__track span {
    background: linear-gradient(90deg, #ffd572, #f6a22c);
  }

  &__bar.is-cloudy &__track span {
    background: linear-gradient(90deg, #dce8f7, #91afd4);
  }

  &__bar.is-rainy &__track span {
    background: linear-gradient(90deg, #bfe2ff, #5d9bef);
  }

  &__bar.is-stormy &__track span {
    background: linear-gradient(90deg, #cfc3f0, #9277c8);
  }

  &__bar.is-rainbow &__track span {
    background: linear-gradient(90deg, #ff98ad, #ffe07b 42%, #87ddb7);
  }

  &__card {
    min-height: 150px;
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
    gap: 14px;
    padding: 20px;

    span {
      color: #d9777d;
      font-size: 13px;
      font-weight: 800;
    }

    p {
      color: #4f5a69;
      font-size: 17px;
      line-height: 1.75;
    }
  }

  &__card--letter {
    background:
      linear-gradient(145deg, rgba(255, 253, 244, 0.96), rgba(255, 241, 245, 0.92)),
      #fffaf7;
  }
}

.mood-calendar {
  padding: 20px;

  &__head {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 14px;
    margin-bottom: 16px;

    h2 {
      min-width: 150px;
      text-align: center;
      font-size: 22px;
    }

    button {
      width: 34px;
      height: 34px;
      border: 1px solid #eadde1;
      border-radius: 50%;
      background: #fff8f8;
      color: #bd5f67;
      cursor: pointer;
    }
  }

  &__weekdays,
  &__grid {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 8px;
  }

  &__weekdays {
    margin-bottom: 8px;
    color: #8a929d;
    text-align: center;
    font-size: 13px;
  }
}

.calendar-day {
  position: relative;
  min-height: 74px;
  border: 1px solid #eadde1;
  border-radius: 8px;
  background: #fffdfd;
  color: #4b5563;
  cursor: pointer;
  transition: transform 160ms ease, box-shadow 160ms ease;

  &:not(.is-empty):hover {
    transform: translateY(-2px);
    box-shadow: 0 10px 22px rgba(135, 121, 137, 0.12);
  }

  &.is-empty {
    border-color: transparent;
    background: transparent;
    cursor: default;
  }

  &.is-selected {
    outline: 3px solid rgba(229, 141, 149, 0.26);
  }

  &.is-today .calendar-day__number {
    color: #bd5f67;
    font-weight: 800;
  }

  &__number,
  &__weather {
    display: block;
  }

  &__weather {
    margin-top: 8px;
    font-size: 11px;
    font-weight: 800;
  }
}

.is-sunny {
  background: linear-gradient(160deg, #fff4b8, #ffd8a8);
}

.is-cloudy {
  background: linear-gradient(160deg, #e7edf7, #cdd9eb);
}

.is-rainy {
  background: linear-gradient(160deg, #dbeafe, #a7d7f4);
}

.is-stormy {
  background: linear-gradient(160deg, #d8d3f5, #aaa7d9);
}

.is-rainbow {
  background: linear-gradient(160deg, #ffd6e0, #fff0a6 45%, #b9efd1);
}

@media (max-width: 820px) {
  .mood-hero,
  .mood-grid,
  .bottle-card,
  .mood-review {
    grid-template-columns: 1fr;
  }

  .bottle-card {
    gap: 14px;
    min-height: auto;

    &__scene {
      min-height: 238px;
    }

    &__image {
      max-height: 260px;
    }
  }

  .mood-hero {
    align-items: flex-start;

    h1 {
      font-size: 30px;
    }
  }

  .weather-picker,
  .mood-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 560px) {
  .mood-hero,
  .mood-panel,
  .mood-calendar {
    padding: 16px;
  }

  .weather-heading {
    gap: 12px;

    h3 {
      font-size: 22px;
    }
  }

  .weather-picker {
    &__item {
      min-height: 122px;
      gap: 16px;
      padding: 16px;
    }

    &__art {
      width: 88px;
      height: 76px;
      flex-basis: 88px;
    }

    &__art .weather-icon {
      transform: scale(0.78);
      transform-origin: center;
    }

    &__text strong {
      font-size: 26px;
    }
  }

  .weather-picker,
  .mood-stats {
    grid-template-columns: 1fr;
  }

  .bottle-card {
    padding: 16px;

    h2 {
      font-size: 24px;
    }

    &__scene {
      min-height: 218px;
    }

    &__image {
      width: min(180px, 100%);
      max-height: 236px;
    }
  }

  .calendar-day {
    min-height: 58px;
    font-size: 12px;
  }
}
</style>
