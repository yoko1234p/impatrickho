import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { createPortal } from 'react-dom'
import { ArrowUpRight, Plus, RotateCcw, X } from 'lucide-react'
import { matchesProject, projects, type Language } from '../content/projects'
import { blankLabels, stickerArt, stickers, type Appearance, type Sticker } from '../content/stickers'

export type StickerBookProps = {
  language: Language
  labels: Appearance['labels']
  onChange: (labels: Appearance['labels']) => void
  browse: (label: Sticker) => void
}
const fan = ['Java', 'TypeScript', 'React'] as const

export function StickerBook({ language, labels, onChange, browse }: StickerBookProps) {
  const zh = language === 'zh'
  const book = useRef<HTMLDivElement>(null)
  const opener = useRef<HTMLButtonElement>(null)
  const ghost = useRef<HTMLImageElement>(null)
  const next = useRef(0)
  const drag = useRef<{ id: number; x: number; y: number; moved: boolean }>()
  const [open, setOpen] = useState(false)
  const [chosen, setChosen] = useState<Sticker>()
  const latest = chosen && labels.includes(chosen) ? chosen : labels.find((label) => label != null)
  const count = latest ? projects.filter((p) => matchesProject(p, latest)).length : 0

  function close() {
    setOpen(false)
    opener.current?.focus({ preventScroll: true })
  }
  useEffect(() => {
    if (!open) return
    book.current?.querySelector<HTMLButtonElement>('.close-sheet')?.focus({ preventScroll: true })
    const controller = new AbortController()
    const { signal } = controller
    document.addEventListener(
      'keydown',
      (event) => {
        if (event.key === 'Escape' && !document.querySelector('dialog[open]')) {
          event.preventDefault()
          close()
        }
      },
      { signal },
    )
    document.addEventListener(
      'pointerdown',
      (event) => {
        if (
          event.target instanceof Element &&
          !book.current?.contains(event.target) &&
          !event.target.closest('.hero .portrait')
        )
          setOpen(false)
      },
      { signal },
    )
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) setOpen(false)
    })
    observer.observe(book.current!)
    const stage = book.current!.closest('.hero-viewport')!
    const leaving = new MutationObserver(() => {
      if (stage.hasAttribute('data-departed')) setOpen(false)
    })
    leaving.observe(stage, { attributes: true, attributeFilter: ['data-departed'] })
    return () => {
      controller.abort()
      observer.disconnect()
      leaving.disconnect()
      drag.current = undefined
    }
  }, [open])

  function place(label: Sticker, target?: number) {
    const current = labels.indexOf(label)
    const result = labels.slice()
    if (current >= 0) result[current] = null
    if (target !== undefined || current === -1) {
      const available = result.indexOf(null)
      const slot = target ?? (available === -1 ? next.current : available)
      result[slot] = label
      next.current = (slot + 1) % result.length
      setChosen(label)
    }
    onChange(result)
  }

  function move(event: PointerEvent<HTMLButtonElement>) {
    const start = drag.current
    if (!start || event.pointerId !== start.id || !ghost.current) return
    if (!start.moved && Math.hypot(start.x - event.clientX, start.y - event.clientY) < 7) return
    start.moved = true
    ghost.current.hidden = false
    ghost.current.style.transform = 'translate3d(' + event.clientX + 'px,' + event.clientY + 'px,0)'
  }
  function drop(event: PointerEvent<HTMLButtonElement>, label?: Sticker) {
    const start = drag.current
    if (!start || event.pointerId !== start.id) return
    drag.current = undefined
    if (ghost.current) ghost.current.hidden = true
    if (!label) return
    if (!start.moved) {
      place(label)
      return
    }
    const face = book.current!.closest('.hero')!.querySelector('.portrait')!.getBoundingClientRect()
    const x = (event.clientX - face.left) / face.width
    const y = (event.clientY - face.top) / face.height
    if (x > 0.24 && x < 0.76 && y > 0.075 && y < 0.605) place(label, y < 0.299 ? 2 : x < 0.5 ? 0 : 1)
  }

  return (
    <div
      ref={book}
      className="sticker-book"
      data-open={open}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
    >
      <button
        type="button"
        className="book-toggle"
        ref={opener}
        aria-expanded={open}
        tabIndex={open ? -1 : 0}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="sticker-fan" aria-hidden="true">
          {fan.map((name, i) => (
            <img key={i} src={stickerArt[labels[i] ?? name]} alt="" draggable={false} />
          ))}
        </span>
        {zh ? '程式貼紙' : 'Code stickers'}
        <Plus size={15} />
      </button>
      {open && (
        <section className="sticker-sheet" aria-label={zh ? '程式語言貼紙' : 'Programming language stickers'}>
          <header>
            <span>{zh ? '撳一下，或者拖到塊面' : 'Tap or drag onto my face'}</span>
            <button
              className="close-sheet"
              aria-label={zh ? '收起貼紙' : 'Close stickers'}
              type="button"
              onClick={close}
            >
              <X size={17} />
            </button>
          </header>
          <div className="sticker-set">
            {stickers.map((label) => (
              <button
                key={label}
                type="button"
                title={label}
                aria-label={label}
                aria-pressed={labels.includes(label)}
                onPointerDown={(event) => {
                  if (!event.isPrimary || event.button !== 0 || drag.current) return
                  drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false }
                  event.currentTarget.setPointerCapture(event.pointerId)
                  ghost.current!.src = stickerArt[label]
                }}
                onPointerMove={move}
                onPointerUp={(event) => drop(event, label)}
                onPointerCancel={(event) => drop(event)}
                onLostPointerCapture={(event) => drop(event)}
                onClick={(event) => {
                  if (!event.detail) place(label)
                }}
              >
                <img draggable={false} src={stickerArt[label]} alt="" />
              </button>
            ))}
          </div>
          <div className="sticker-actions" aria-live="polite">
            {latest ? (
              <button
                type="button"
                className="by-skill"
                onClick={() => {
                  close()
                  browse(latest)
                }}
              >
                {count
                  ? (zh ? '睇 ' + latest + ' 作品' : latest + ' ' + (count === 1 ? 'project' : 'projects')) +
                    ' (' +
                    count +
                    ')'
                  : latest + (zh ? ' 開發經驗' : ' experience')}{' '}
                <ArrowUpRight size={16} />
              </button>
            ) : (
              <span>{zh ? '最多三張，撳多次可以撕走。' : 'Pick up to three. Tap again to peel.'}</span>
            )}
            {latest && (
              <button
                type="button"
                className="peel"
                aria-label={zh ? '撕走全部貼紙' : 'Peel off all stickers'}
                title={zh ? '撕走全部貼紙' : 'Peel off all stickers'}
                onClick={() => onChange(blankLabels)}
              >
                <RotateCcw size={16} />
              </button>
            )}
          </div>
          {createPortal(
            <img src={stickerArt.Swift} className="drag-label" ref={ghost} alt="" draggable={false} hidden />,
            document.body,
          )}
        </section>
      )}
    </div>
  )
}
