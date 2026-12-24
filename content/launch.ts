// Fictional fixtures shared by the films and the local interactive samples.
export const launch = 'Winter gift series'
export const gift = {
  title: 'Velvet bow',
  sold: 240,
  leadDays: 28,
  code: 'SNOW-023',
  note: {
    en: 'May you always find a little magic in the everyday.',
    zh: '願你每日都喺平凡日子入面，發現一點小魔法。',
  },
}
export const posts = [
  {
    channel: 'Instagram',
    title: { en: 'Behind the scenes', zh: '製作花絮' },
    count: 2430,
    color: '#b5348f',
    sheet: false,
  },
  {
    channel: 'Xiaohongshu',
    title: { en: 'Unboxing', zh: '開箱分享' },
    count: 1260,
    color: '#e14d51',
    sheet: true,
  },
  {
    channel: 'Facebook',
    title: { en: 'Launch date', zh: '發售日期' },
    count: 810,
    color: '#2773e9',
    sheet: false,
  },
]
export function interactionCount(entries: typeof posts) {
  return entries.reduce((total, { count }) => total + count, 0)
}
