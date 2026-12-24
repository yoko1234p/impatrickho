import { useEffect, useRef, useState } from 'react'
import { Pause, Play, RotateCcw, Undo2 } from 'lucide-react'
import type { Language } from '../../content/projects'

export interface Example {
  language: Language
}

export function Focus({ language }: Example) {
  const zh = language === 'zh'
  const [minutes, setMinutes] = useState(25)
  const [remaining, setRemaining] = useState(25 * 60)
  const [end, setEnd] = useState<number>()
  useEffect(() => {
    if (!end) return
    function tick() {
      const next = Math.max(0, Math.ceil((end! - Date.now()) / 1000))
      setRemaining(next)
      if (next === 0) setEnd(undefined)
    }
    const timer = setInterval(tick, 250)
    return () => clearInterval(timer)
  }, [end])
  function reset(value: number) {
    setEnd(undefined)
    setMinutes(value)
    setRemaining(value * 60)
  }
  return (
    <div className="example">
      <p>
        {zh
          ? '揀一段專注時間，試吓喺瀏海位置開始同暫停計時。'
          : 'Choose a session length and control the timer from the notch.'}
      </p>
      <div className="focus-box">
        <span>{remaining ? (zh ? '專注模式' : 'Focus') : zh ? '完成' : 'Complete'}</span>
        <b role="timer">
          {String(Math.floor(remaining / 60)).padStart(2, '0')}:{String(remaining % 60).padStart(2, '0')}
        </b>
        <progress
          max={minutes * 60}
          value={minutes * 60 - remaining}
          aria-label={zh ? '專注進度' : 'Focus progress'}
        />
        <div className="example-row">
          <button onClick={() => reset(minutes)} aria-label={zh ? '重設計時器' : 'Reset timer'}>
            <RotateCcw size={18} />
          </button>
          <button
            onClick={() => {
              if (!remaining) setRemaining(minutes * 60)
              setEnd(end ? undefined : Date.now() + 1000 * (remaining || minutes * 60))
            }}
          >
            {end ? (
              <>
                <Pause size={15} />
                {zh ? '暫停' : 'Pause'}
              </>
            ) : (
              <>
                <Play size={15} />
                {zh ? '開始' : 'Start'}
              </>
            )}
          </button>
        </div>
      </div>
      <div className="segment">
        {[5, 15, 25].map((value) => (
          <button key={value} aria-pressed={minutes === value} onClick={() => reset(value)}>
            {value}
            {zh ? ' 分鐘' : ' min'}
          </button>
        ))}
      </div>
    </div>
  )
}

const strokes = [
  'M48 79 Q118 75 197 75',
  'M119 33 Q122 117 119 207',
  'M116 81 Q84 150 30 178',
  'M126 82 Q164 153 213 172',
]

export function Handwriting({ language }: Example) {
  const zh = language === 'zh'
  const [guide, setGuide] = useState(true)
  const [ink, setInk] = useState<string[]>([])
  const [drawing, setDrawing] = useState<number>()
  function point(e: React.PointerEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    return [e.clientX - rect.left, e.clientY - rect.top]
      .map((value) => Math.round((value / rect.width) * 240))
      .join(' ')
  }
  return (
    <div className="example handwriting">
      <p>
        {zh
          ? '用手指或滑鼠寫「木」，亦可以逐筆播放示範。'
          : 'Trace 木 with your finger or mouse, or reveal it one stroke at a time.'}
      </p>
      <svg
        viewBox="0 0 240 240"
        aria-label={zh ? '手寫練習格' : 'Writing square'}
        role="img"
        onPointerDown={(e) => {
          if (e.button !== 0 || !e.isPrimary || ink.length >= 32) return
          e.currentTarget.setPointerCapture(e.pointerId)
          setDrawing(e.pointerId)
          setInk([...ink, 'M' + point(e)])
        }}
        onPointerMove={(e) => {
          if (drawing !== e.pointerId) return
          const end = point(e)
          setInk((lines) => [...lines.slice(0, -1), lines[lines.length - 1] + ' L' + end])
        }}
        onLostPointerCapture={() => setDrawing(undefined)}
      >
        <path d="M0 120H240 M120 0V240" stroke="#b4b9b6" strokeDasharray="5 8" />
        {guide &&
          strokes.map((line) => (
            <path key={line} d={line} fill="none" stroke="#dce3da" strokeWidth={14} strokeLinecap="round" />
          ))}
        {ink.map((line, i) => (
          <path
            d={line}
            key={i}
            fill="none"
            strokeWidth={7}
            strokeLinecap="round"
            strokeLinejoin="round"
            stroke="#14524a"
          />
        ))}
      </svg>
      <div className="example-row tools">
        <button onClick={() => setGuide(!guide)}>
          {guide ? (zh ? '隱藏字帖' : 'Hide guide') : zh ? '顯示字帖' : 'Show guide'}
        </button>
        <button disabled={!ink.length} onClick={() => setInk(ink.slice(0, -1))}>
          <Undo2 size={15} />
          {zh ? '復原' : 'Undo'}
        </button>
        <button onClick={() => setInk([])}>{zh ? '清除' : 'Clear'}</button>
      </div>
      <button
        className="commit"
        onClick={() => {
          const whole = ink.every((line, i) => line === strokes[i])
          setInk(strokes.slice(0, whole && ink.length < strokes.length ? ink.length + 1 : 1))
        }}
      >
        {zh ? '示範下一筆' : 'Show next stroke'}
      </button>
    </div>
  )
}

export function TextSelection({ language }: Example) {
  const zh = language === 'zh'
  const lines = ['Meet me by the harbour.', 'Star Ferry Pier', 'Friday, 7:30 pm']
  const [selected, setSelected] = useState<number[]>([])
  const [active, arm] = useState(false)
  const sheet = useRef<HTMLDivElement>(null)
  const origin = useRef<{ x: number; y: number; id: number; previous: number[] }>()
  const [bounds, show] = useState<React.CSSProperties>()
  function start() {
    setSelected([])
    arm(true)
    sheet.current?.querySelector('button')?.focus({ preventScroll: true })
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.code === 'Digit2' && !e.repeat) {
        e.preventDefault()
        start()
      }
    }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [])
  function drag(event: React.PointerEvent<HTMLDivElement>) {
    const from = origin.current
    if (!from || event.pointerId !== from.id) return
    const area = event.currentTarget.getBoundingClientRect()
    const x = Math.max(area.left, Math.min(event.clientX, area.right))
    const y = Math.max(area.top, Math.min(event.clientY, area.bottom))
    const left = Math.min(from.x, x),
      top = Math.min(from.y, y)
    const right = Math.max(from.x, x),
      bottom = Math.max(from.y, y)
    show({ left: left - area.left, top: top - area.top, width: right - left, height: bottom - top })
    const rows = Array.from(event.currentTarget.querySelectorAll('button'))
    setSelected(
      rows.flatMap((row, i) => {
        const rect = row.getBoundingClientRect()
        return left < rect.right && right >= rect.left && top < rect.bottom && bottom >= rect.top ? [i] : []
      }),
    )
  }
  const [join, setJoin] = useState(false)
  const [note, setNote] = useState('')
  const text = lines.filter((_, i) => selected.includes(i)).join(join ? ' ' : '\n')
  return (
    <div className="example">
      <p>
        {zh
          ? '呢度只用示例圖片。撳快捷鍵，拖框圈住文字，放手後就可以貼入筆記。'
          : 'Try the shortcut, drag over text in the sample and release to paste it into a note. No screen access is needed.'}
      </p>
      <button className="capture-start" type="button" onClick={start} aria-pressed={active}>
        <kbd>Control + Shift + 2</kbd>{' '}
        {active ? (zh ? '拖框或揀文字' : 'Drag or tap text') : zh ? '框選取字' : 'Select an area'}
      </button>
      <div
        className="capture-sheet"
        ref={sheet}
        data-active={active}
        onPointerDown={(event) => {
          if (!active || !event.isPrimary || event.button !== 0) return
          event.currentTarget.setPointerCapture(event.pointerId)
          origin.current = { id: event.pointerId, x: event.clientX, y: event.clientY, previous: selected }
          drag(event)
        }}
        onPointerMove={drag}
        onPointerUp={(event) => {
          if (origin.current?.id !== event.pointerId) return
          drag(event)
          origin.current = undefined
          arm(false)
          show(undefined)
        }}
        onLostPointerCapture={(event) => {
          if (origin.current?.id !== event.pointerId) return
          setSelected(origin.current.previous)
          origin.current = undefined
          show(undefined)
        }}
      >
        {lines.map((line, i) => (
          <button
            key={line}
            aria-pressed={selected.includes(i)}
            onClick={() => {
              arm(false)
              setSelected(selected.includes(i) ? selected.filter((n) => n !== i) : [...selected, i])
            }}
          >
            {line}
          </button>
        ))}
        {bounds && <i aria-hidden="true" style={bounds} />}
      </div>
      <p className="capture-output" role="status">
        {text || (zh ? '未有文字，亦可以直接撳一行。' : 'No text yet. You can also tap a line.')}
      </p>
      <label className="check-line">
        <input type="checkbox" checked={join} onChange={() => setJoin(!join)} />
        {zh ? '合併成一行' : 'Join lines'}
      </label>
      <button className="commit" disabled={!text} onClick={() => setNote(text)}>
        {zh ? '貼入筆記' : 'Paste into Notes'}
      </button>
      <label>
        {zh ? '筆記' : 'Notes'}
        <textarea maxLength={200} rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
    </div>
  )
}

const cueLength = 3
const cueTime = (seconds: number) => new Date(seconds * 1000).toISOString().slice(11, 23).replace('.', ',')

export function Captions({ language }: Example) {
  const zh = language === 'zh'
  const [lines, setLines] = useState(() =>
    (zh
      ? ['夜幕降臨。', '尖沙咀嘅燈亮起。', '一艘渡輪駛過維港。', '下一站，中環。']
      : [
          'Dusk falls.',
          'The lights come on in Tsim Sha Tsui.',
          'A ferry crosses the harbour.',
          'Next stop, Central.',
        ]
    ).map((text, i) => ({ text, start: i * cueLength + 0.5, end: (i + 1) * cueLength })),
  )
  const [count, reveal] = useState(0)
  const [selected, select] = useState(0)
  const [position, setPosition] = useState(0.5)
  const [playing, setPlaying] = useState(false)
  const duration = lines.length * cueLength
  const ready = count === lines.length
  const current = lines[selected]
  const visible = lines.find((cue) => position >= cue.start && position < cue.end)
  useEffect(() => {
    if (count === 0 || ready) return
    const next = window.setTimeout(() => reveal(count + 1), 430)
    return () => clearTimeout(next)
  }, [count, ready])
  useEffect(() => {
    if (!playing) return
    const interval = setInterval(
      () => setPosition((p) => Math.min(duration, Math.round((p + 0.1) * 10) / 10)),
      100,
    )
    return () => clearInterval(interval)
  }, [playing, duration])
  useEffect(() => {
    if (position >= duration) setPlaying(false)
  }, [position, duration])
  function edit(changes: Partial<typeof current>) {
    setLines((all) => all.map((line, i) => (i === selected ? { ...line, ...changes } : line)))
    setPlaying(false)
    setPosition(changes.start ?? current.start)
  }

  const plain = lines.map((cue) => cue.text.trim().replace(/[<>\r\n]/g, ''))
  const srt = lines
    .map(
      (cue, i) => i + 1 + '\n' + cueTime(cue.start) + ' --> ' + cueTime(cue.end) + '\n' + plain[i] + '\n\n',
    )
    .join('')
  return (
    <div className="example editor">
      <div className="caption-frame">
        <div>{ready && visible?.text && <span>{visible.text}</span>}</div>
      </div>
      {!ready ? (
        <>
          <div className="example-row">
            <span>Harbour.mp4</span>
            <b>00:12</b>
          </div>
          <p>
            {zh
              ? 'Mac 版用本機 Whisper 將人聲轉成字幕。呢度會逐句載入預設樣本，俾你試校對同匯出。'
              : 'Whisper transcribes speech locally in the Mac app. This demo loads prepared lines for you to edit and export.'}
          </p>
          <button
            type="button"
            className="commit"
            disabled={count > 0}
            onClick={() => reveal(document.documentElement.dataset.motion === 'off' ? lines.length : 1)}
          >
            {count > 0
              ? (zh ? '載入中' : 'Loading') + ' · ' + count + ' / ' + lines.length
              : zh
                ? '載入示例字幕'
                : 'Load sample transcript'}
          </button>
        </>
      ) : (
        <div className="example-row">
          <button
            type="button"
            aria-label={playing ? (zh ? '暫停預覽' : 'Pause preview') : zh ? '播放預覽' : 'Play preview'}
            onClick={() => {
              if (position >= duration) setPosition(0)
              setPlaying(!playing)
            }}
          >
            {playing ? <Pause size={17} /> : <Play size={17} />}
          </button>
          <input
            aria-label={zh ? '預覽位置' : 'Preview position'}
            type="range"
            min="0"
            max={duration}
            step=".1"
            value={position}
            onChange={(e) => setPosition(e.target.valueAsNumber)}
          />
          <span>{position.toFixed(1)}s</span>
        </div>
      )}
      {count > 0 && (
        <div className="cue-lines" aria-label={zh ? '揀一句校對' : 'Select a line to edit'} role="group">
          {lines.slice(0, count).map((cue, i) => (
            <button
              key={i}
              disabled={!ready}
              type="button"
              aria-pressed={selected === i}
              onClick={() => {
                setPlaying(false)
                select(i)
                setPosition(cue.start)
              }}
            >
              <span>{cue.start.toFixed(1)}s</span>
              {cue.text || (zh ? '輸入字幕' : 'Enter text')}
            </button>
          ))}
        </div>
      )}
      {ready && (
        <>
          <label>
            {zh ? '字幕' : 'Caption'} · {selected + 1}
            <input value={current.text} maxLength={60} onChange={(e) => edit({ text: e.target.value })} />
          </label>
          <label>
            {zh ? '入點' : 'Start time'} · {current.start.toFixed(1)}s
            <input
              type="range"
              min={selected * cueLength}
              max={current.end - 0.5}
              step={0.1}
              value={current.start}
              onChange={(e) => edit({ start: e.target.valueAsNumber })}
            />
          </label>
          {plain.every(Boolean) ? (
            <a
              className="commit"
              download="Harbour.srt"
              href={'data:text/plain;charset=utf-8,' + encodeURIComponent(srt)}
            >
              {zh ? '匯出字幕' : 'Export subtitles'}　·　SRT
            </a>
          ) : (
            <p role="status">
              {zh ? '請填好每句字幕再匯出。' : 'Enter text for every line before exporting.'}
            </p>
          )}
        </>
      )}
    </div>
  )
}
