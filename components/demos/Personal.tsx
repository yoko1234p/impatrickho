import { useEffect, useState } from 'react'
import { Check, Pause, Play, RotateCcw, Undo2 } from 'lucide-react'
import type { Language } from '../../content/projects'

export interface Example {
  language: Language
}

export function Receipt({ language }: Example) {
  const zh = language === 'zh'
  const [amount, setAmount] = useState('48.00')
  const [expense, setExpense] = useState(true)
  const [submitted, setSubmitted] = useState(false)
  const valid = /^(?:0|[1-9]\d{0,4})(?:\.\d{1,2})?$/.test(amount) && Number(amount) > 0
  const cents = valid ? Math.round(Number(amount) * 100) : 0
  const label = expense ? (zh ? '本月支出' : 'June expenses') : zh ? '本月收入' : 'June income'
  const base = expense ? 281400 : 840000
  const money = (value: number) =>
    (value / 100).toLocaleString('en-HK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  return (
    <div className="example receipt">
      <div className="example-row">
        <strong>Harbour Café</strong>
        <span>14 Jun</span>
      </div>
      <p>
        {zh
          ? '核對掃描金額，試吓修改類別或銀碼，再加入帳簿。'
          : 'Check the scanned total, change the amount or switch the entry type.'}
      </p>
      <div className="segment">
        {[true, false].map((value) => (
          <button
            key={String(value)}
            disabled={submitted}
            aria-pressed={expense === value}
            onClick={() => setExpense(value)}
          >
            {value ? (zh ? '支出' : 'Expense') : zh ? '收入' : 'Income'}
          </button>
        ))}
      </div>
      <label>
        {zh ? '金額（港元）' : 'Amount (HKD)'}
        <input
          inputMode="decimal"
          maxLength={8}
          disabled={submitted}
          value={amount}
          aria-invalid={!valid}
          onChange={(e) => setAmount(e.target.value.trim())}
        />
      </label>
      {!valid && (
        <p role="alert">
          {zh
            ? '輸入 0.01 至 99,999.99，最多兩位小數。'
            : 'Enter 0.01 to 99,999.99 with up to two decimal places.'}
        </p>
      )}
      <div className="example-row result" role="status">
        <span>{label}</span>
        <b>HK&#36;{money(base + (submitted ? cents : 0))}</b>
      </div>
      <button className="commit" disabled={!valid} onClick={() => setSubmitted(!submitted)}>
        {submitted ? (
          <>
            <Undo2 size={17} />
            {zh ? '撤銷記錄' : 'Undo entry'}
          </>
        ) : (
          <>{zh ? '加入帳簿' : 'Add entry'}</>
        )}
      </button>
    </div>
  )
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
  const [selected, setSelected] = useState([0])
  const [join, setJoin] = useState(false)
  const [note, setNote] = useState('')
  const text = lines.filter((_, i) => selected.includes(i)).join(join ? ' ' : '\n')
  return (
    <div className="example">
      <p>
        {zh
          ? '模擬文字擷取。點選要保留嘅行，再貼入下方筆記。'
          : 'Try a simulated capture. Select the lines you want to paste into Notes.'}
      </p>
      <div className="capture-sheet">
        {lines.map((line, i) => (
          <button
            key={line}
            aria-pressed={selected.includes(i)}
            onClick={() =>
              setSelected(selected.includes(i) ? selected.filter((n) => n !== i) : [...selected, i])
            }
          >
            {line}
          </button>
        ))}
      </div>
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

export function Meal({ language }: Example) {
  const zh = language === 'zh'
  const options = zh ? ['燕麥粥', '燕麥奶', '燕麥餅乾'] : ['Oatmeal', 'Oat milk', 'Oat crackers']
  const [choice, setChoice] = useState(0)
  const [portion, setPortion] = useState(1.5)
  const [saved, setSaved] = useState(false)
  const kcal = Math.round([190, 120, 90][choice] * portion)
  return (
    <div className="example meal">
      <p>
        {zh
          ? '揀一款早餐，調整份量，睇吓日誌總數點變。'
          : 'Choose a breakfast, adjust the portion and see your journal update.'}
      </p>
      <div className="segment">
        {options.map((option, i) => (
          <button
            key={option}
            aria-pressed={choice === i}
            onClick={() => {
              setChoice(i)
              setSaved(false)
            }}
          >
            {option}
          </button>
        ))}
      </div>
      <div className="meal-total">
        <b>{kcal} kcal</b>
        <label>
          {portion}
          {zh ? ' 份' : portion === 1 ? ' serving' : ' servings'}
          <input
            type="range"
            min={0.5}
            max={3}
            step={0.5}
            value={portion}
            onChange={(e) => {
              setPortion(e.target.valueAsNumber)
              setSaved(false)
            }}
          />
        </label>
      </div>
      <div className="example-row result" role="status">
        <span>{zh ? '今日總數' : 'Daily total'}</span>
        <b>{(740 + (saved ? kcal : 0)).toLocaleString('en-US')} kcal</b>
      </div>
      <button className="commit" onClick={() => setSaved(!saved)}>
        {saved ? (
          <>
            <Check size={19} />
            {zh ? '已記錄，按此撤銷' : 'Logged · Undo'}
          </>
        ) : zh ? (
          '記錄早餐'
        ) : (
          'Log breakfast'
        )}
      </button>
    </div>
  )
}

export function Captions({ language }: Example) {
  const zh = language === 'zh'
  const [caption, setCaption] = useState('A ferry crosses Victoria Harbour.')
  const [position, setPosition] = useState(1.5)
  const [begin, setBegin] = useState(1)
  const [playing, setPlaying] = useState(false)
  useEffect(() => {
    if (!playing) return
    const interval = setInterval(() => setPosition((p) => Math.min(6, Math.round((p + 0.1) * 10) / 10)), 100)
    return () => clearInterval(interval)
  }, [playing])
  useEffect(() => {
    if (position >= 6) setPlaying(false)
  }, [position])
  return (
    <div className="example editor">
      <p>
        {zh
          ? '編輯字幕，調整入點，然後預覽三秒字幕。'
          : 'Edit the caption and its start time, then preview the three-second cue.'}
      </p>
      <div className="caption-frame">
        <div>{position >= begin && position < begin + 3 && caption && <span>{caption}</span>}</div>
      </div>
      <div className="example-row">
        <button
          aria-label={playing ? (zh ? '暫停預覽' : 'Pause preview') : zh ? '播放預覽' : 'Play preview'}
          onClick={() => {
            if (position >= 6) setPosition(0)
            setPlaying(!playing)
          }}
        >
          {playing ? <Pause size={17} /> : <Play size={17} />}
        </button>
        <input
          aria-label={zh ? '預覽位置' : 'Preview position'}
          type="range"
          min="0"
          max="6"
          step=".1"
          value={position}
          onChange={(e) => setPosition(e.target.valueAsNumber)}
        />
        <span>{position.toFixed(1)}s</span>
      </div>
      <label>
        {zh ? '字幕' : 'Caption'}
        <input value={caption} maxLength={50} onChange={(e) => setCaption(e.target.value)} />
      </label>
      <label>
        {zh ? '入點' : 'Start time'} · {begin.toFixed(1)}s
        <input
          type="range"
          min={0}
          max={3}
          step={0.1}
          value={begin}
          onChange={(e) => {
            setPlaying(false)
            setBegin(e.target.valueAsNumber)
            setPosition(e.target.valueAsNumber)
          }}
        />
      </label>
    </div>
  )
}
