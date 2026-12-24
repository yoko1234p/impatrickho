import { useState } from 'react'
import { Bold, FileText, ImagePlus, ListChecks, Radio, Inbox } from 'lucide-react'
import { Focus, type Example } from './Personal'

// All interactions stay in this component. Do not accept real file drops or open a share sheet.
export function NotchWorkspace({ language }: Example) {
  const zh = language === 'zh'
  const [timer, setTimer] = useState(false)
  const [step, setStep] = useState<'desktop' | 'shelf' | 'share'>('desktop')
  const onShelf = step === 'shelf'
  const add = () => setStep('shelf')
  const share = () => setStep('share')
  const next = onShelf ? share : add
  return (
    <>
      <div className="example workspace">
        <div className="segment">
          <button aria-pressed={!timer} onClick={() => setTimer(false)}>
            {zh ? '暫存架' : 'File shelf'}
          </button>
          <button aria-pressed={timer} onClick={() => setTimer(true)}>
            {zh ? '專注計時' : 'Focus timer'}
          </button>
        </div>
        {!timer && (
          <>
            <p>
              {zh
                ? '將示例文件拖入暫存架，再拖去 AirDrop。亦可以逐步點按，試完唔會傳送檔案。'
                : 'Drag the sample to the shelf, then to AirDrop. You can also tap through each step. No files are sent.'}
            </p>
            <div
              className="shelf-scene"
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => event.preventDefault()}
            >
              <div className="shelf-targets">
                <button
                  type="button"
                  disabled={!onShelf}
                  onClick={share}
                  onDrop={(event) => {
                    if (onShelf && event.dataTransfer.getData('application/x-portfolio-demo') === 'shelf')
                      share()
                  }}
                >
                  <Radio /> AirDrop
                </button>
                {onShelf ? null : (
                  <button
                    type="button"
                    disabled={step !== 'desktop'}
                    onClick={add}
                    onDrop={(event) => {
                      if (
                        step === 'desktop' &&
                        event.dataTransfer.getData('application/x-portfolio-demo') === 'desktop'
                      )
                        add()
                    }}
                  >
                    <Inbox /> {zh ? '放入暫存架' : 'Add to shelf'}
                  </button>
                )}
              </div>
              {step !== 'share' && (
                <button
                  type="button"
                  draggable
                  className={'brief-file ' + step}
                  onClick={next}
                  onDragStart={(event) => event.dataTransfer.setData('application/x-portfolio-demo', step)}
                >
                  <FileText />
                  Brief.pdf
                </button>
              )}
              <div role="status">
                {step === 'share' ? (
                  <div className="shelf-shared">
                    <Radio />
                    <strong>Brief.pdf · AirDrop</strong>
                    {zh ? '已準備好選擇收件人' : 'Ready to choose a recipient'}
                  </div>
                ) : onShelf ? (
                  zh ? (
                    '已暫存 1 份文件'
                  ) : (
                    '1 file on the shelf'
                  )
                ) : null}
              </div>
            </div>
          </>
        )}
      </div>
      <div hidden={!timer}>
        <Focus language={language} />
      </div>
    </>
  )
}

const lists = [
  ['QA  review@example.test', 'QA  review@example.test', 'UX  studio@example.test'],
  [
    'Studio  team@example.test',
    'Shop  shop@example.test',
    'Studio  team@example.test',
    'Design  art@example.test',
  ],
]

export function Workbench({ language }: Example) {
  const zh = language === 'zh'
  const [source, setSource] = useState(0)
  const [unique, setUnique] = useState(true)
  const [mask, setMask] = useState(true)
  const list = lists[source]
  const cleaned = unique ? [...new Set(list)] : list
  const result = cleaned.map((line) => (mask ? line.replace(/\S+@\S+/, '[REDACTED]') : line))
  return (
    <div className="example workbench-demo">
      <p>
        {zh
          ? '揀好處理步驟，再切換清單，試吓重用同一套流程。'
          : 'Choose the steps, then switch lists to reuse the same workflow.'}
      </p>
      <div className="segment">
        {lists.map((_, i) => (
          <button type="button" key={i} aria-pressed={source === i} onClick={() => setSource(i)}>
            {i === 0 ? (zh ? '評審名單' : 'Reviewers') : zh ? '部門通訊錄' : 'Team contacts'}
          </button>
        ))}
      </div>
      <pre>{list.join('\n')}</pre>
      <label className="check-line">
        <input type="checkbox" checked={unique} onChange={(e) => setUnique(e.target.checked)} />
        {zh ? '逐行去重' : 'Remove duplicate lines'}
      </label>
      <label className="check-line">
        <input type="checkbox" checked={mask} onChange={(e) => setMask(e.target.checked)} />
        {zh ? '遮蔽電郵地址' : 'Mask email addresses'}
      </label>
      <div role="status">
        <div className="example-row result">
          {zh ? '結果' : 'Output'}
          <b>
            {list.length} → {result.length}
          </b>
        </div>
        <pre>{result.join('\n')}</pre>
      </div>
    </div>
  )
}

export function SideNotes({ language }: Example) {
  const zh = language === 'zh'
  const [bold, setBold] = useState(false)
  const [checklist, setChecklist] = useState(false)
  const [photo, setPhoto] = useState(false)
  const [done, setDone] = useState(false)
  const [copies, setCopies] = useState(4)
  const label = zh ? '沖印維港夜景' : 'Print the harbour photograph'
  return (
    <div className="example notes-demo">
      <p>
        {zh
          ? '改相片數量，筆記入面即時有小計。試吓加粗標題、整清單，或者插入示例相片。'
          : 'Change the print quantity to update the calculation. Format the title, make a checklist or insert the sample photo.'}
      </p>
      <div className="segment">
        <button aria-pressed={bold} onClick={() => setBold(!bold)}>
          <Bold size={16} />
          {zh ? '加粗' : 'Bold'}
        </button>
        <button aria-pressed={checklist} onClick={() => setChecklist(!checklist)}>
          <ListChecks size={17} />
          {zh ? '清單' : 'List'}
        </button>
        <button aria-pressed={photo} onClick={() => setPhoto(!photo)}>
          <ImagePlus size={17} />
          {zh ? '貼圖' : 'Image'}
        </button>
      </div>
      <div className="sample-note">
        <label className="check-line" style={{ fontWeight: bold ? 760 : 440 }}>
          {checklist && <input type="checkbox" checked={done} onChange={(e) => setDone(e.target.checked)} />}
          <span style={{ textDecoration: checklist && done ? 'line-through' : undefined }}>{label}</span>
        </label>
        {photo && <img src="/media/harbour.webp" alt={zh ? '維港夜景' : 'Victoria Harbour at night'} />}
        <output>
          {copies} × $24.50 <b>= ${(copies * 24.5).toFixed(2)}</b>
        </output>
      </div>
      <label>
        {zh ? '相片數量' : 'Number of prints'}
        <input
          type="range"
          min={1}
          max={20}
          value={copies}
          onChange={(event) => setCopies(event.target.valueAsNumber)}
        />
      </label>
    </div>
  )
}
