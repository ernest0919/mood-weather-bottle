import type { RouteRecordRaw } from 'vue-router'

export const moodRoutes: RouteRecordRaw[] = [
  {
    path: 'mood',
    name: 'mood-home',
    component: () => import('./views/MoodHomeView.vue'),
  },
]
