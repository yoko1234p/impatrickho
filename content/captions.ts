import { chapterSeconds, copy, films, reelProjects, reelShotSeconds, type Language } from './projects.ts'

// A reel shot is only 2.5 seconds. Keep the copy shorter than the full walkthrough.
export const highlights: Record<string, Record<Language, string>> = {
  store: copy('Inspect a toy without leaving the list.', '留喺清單，放大睇公仔。'),
  goals: copy('One idea becomes three measurable goals.', '一句目標，拆成三個指標。'),
  operations: copy('Preview approved art in the brand story.', '揀好素材，即睇品牌故事版面。'),
  cards: copy('Tilt the card to preview gold foil.', '轉吓角度，預覽燙金反光。'),
  campaigns: copy('Find the post behind a campaign result.', '由成效數字，追到原帖。'),
  booking: copy('Confirm a table in the same chat.', '同一段對話，揀位兼確認。'),
  substudio: copy('Local AI turns speech into timed captions.', '本機 AI 將語音轉為帶時間碼的字幕。'),
  capture: copy('Select a screen area to copy text with OCR.', '框選畫面，透過 OCR 即時複製文字。'),
  scriptpad: copy('Trace kana, then write from memory.', '先跟筆順描寫假名，再收起提示默寫。'),
  notchhub: copy('See a free slot without switching apps.', '唔使轉 App，睇到日程空檔。'),
}
const reelCues = [
  copy('Selected work by Patrick Ho', 'Patrick Ho　作品選輯'),
  ...reelProjects.map((p) => highlights[p.id]),
  copy('Get in touch with Patrick', '聯絡 Patrick'),
]

export function captionsFor(id: string, language: Language) {
  const reel = id === 'reel'
  const interval = reel ? reelShotSeconds : chapterSeconds
  const cues = reel ? reelCues : (films.find((p) => p.id === id)?.chapters.map((c) => c.caption) ?? [])
  return cues.map((cue, i) => ({ start: i * interval, end: (i + 1) * interval, text: cue[language] }))
}

export function subtitleFile(id: string, language: Language, format: 'vtt' | 'srt') {
  const vtt = format === 'vtt'
  const time = (seconds: number) =>
    new Date(seconds * 1000)
      .toISOString()
      .slice(11, 23)
      .replace('.', vtt ? '.' : ',')
  const body = captionsFor(id, language)
    .map(({ start, end, text }, i) => [i + 1, time(start) + ' --> ' + time(end), text].join('\n'))
    .join('\n\n')
  return (vtt ? 'WEBVTT\n\n' : '') + body + '\n\n'
}
