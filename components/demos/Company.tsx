import { useState } from 'react'
import { Download, Check, Minus, Plus, ShoppingBag } from 'lucide-react'
import { gift, interactionCount, launch, posts } from '../../content/launch'
import { copy } from '../../content/projects'
import type { Example } from './Personal'

const examples = [
  {
    name: copy('Resolve customer issues faster', '加快處理客戶查詢'),
    measures: [
      copy('Response time · 2 days to 1', '回覆時間由兩日減至一日'),
      copy('Issues resolved · 74% to 90%', '解決率由 74% 增至 90%'),
      copy('Rating · 4.1 to 4.6', '評分由 4.1 升至 4.6'),
    ],
  },
  {
    name: copy('Prepare a product launch', '籌備新品發佈'),
    measures: [
      copy('Approve 12 product shots', '審批 12 張商品照'),
      copy('Publish 3 collection pages', '發佈 3 個系列頁面'),
      copy('Prepare 2 store displays', '完成 2 組店內陳列'),
    ],
  },
]
export function Goals({ language }: Example) {
  const zh = language === 'zh'
  const [draft, setDraft] = useState(0)
  const [progress, setProgress] = useState([68, 82, 55])
  const goal = examples[draft]
  return (
    <div className="example">
      <p>
        {zh
          ? '揀一份預設目標草稿，拖動指標更新團隊進度。'
          : 'Choose a sample goal, then adjust each result to update the team’s progress.'}
      </p>
      <label>
        {zh ? '目標草稿' : 'Sample objective'}
        <select
          value={draft}
          onChange={(e) => {
            const next = Number(e.target.value)
            setDraft(next)
            setProgress(next ? [25, 33, 50] : [68, 82, 55])
          }}
        >
          {examples.map((item, i) => (
            <option key={i} value={i}>
              {item.name[language]}
            </option>
          ))}
        </select>
      </label>
      {goal.measures.map((measure, i) => (
        <label key={measure.en}>
          <span className="example-row">
            <span>{measure[language]}</span>
            <b>{progress[i]}%</b>
          </span>
          <input
            type="range"
            min={0}
            max={100}
            value={progress[i]}
            onChange={(e) => setProgress(progress.map((v, j) => (j === i ? e.target.valueAsNumber : v)))}
          />
        </label>
      ))}
      <div className="example-row result" role="status">
        <span>{zh ? '平均進度' : 'Average progress'}</span>
        <b>{Math.round(progress.reduce((a, b) => a + b, 0) / progress.length)}%</b>
      </div>
    </div>
  )
}

export function Store({ language }: Example) {
  const zh = language === 'zh'
  const [count, setCount] = useState(0)
  return (
    <div className="example">
      <div className="shop-item">
        <div
          className="ribbon-figure"
          role="img"
          aria-label={zh ? '戴酒紅蝴蝶結嘅兔仔公仔' : 'Rabbit figure wearing a burgundy bow'}
        />
        <div>
          <span className="kicker">Studio No. 01</span>
          <h3>Ribbon</h3>
          <b>HK$480</b>
          <p>
            {zh ? '門市自取，取貨時請出示訂單電郵。' : 'Store pickup · Show your order email to collect.'}
          </p>
        </div>
      </div>
      <button className="commit" disabled={count >= 4} onClick={() => setCount(count + 1)}>
        <ShoppingBag size={18} />
        {count >= 4 ? (zh ? '已達上限' : 'Limit reached') : zh ? '加入購物袋' : 'Add to bag'}
      </button>
      <div className="example-row bag">
        <span>{zh ? '購物袋' : 'Your bag'}</span>
        <div className="example-row">
          <button
            aria-label={zh ? '移除一件' : 'Remove one'}
            onClick={() => setCount(count - 1)}
            disabled={!count}
          >
            <Minus size={17} />
          </button>
          <b>{count}</b>
          <button
            aria-label={zh ? '加一件' : 'Add one'}
            onClick={() => setCount(count + 1)}
            disabled={count >= 4}
          >
            <Plus size={17} />
          </button>
        </div>
      </div>
      <div className="example-row result" role="status">
        <span>{zh ? '小計' : 'Subtotal'}</span>
        <b>HK&#36;{(count * 480).toLocaleString('en-HK')}</b>
      </div>
      <small>
        {zh ? '示範購物袋，每人限四件，唔會落單。' : 'Sample bag, up to four items. No order will be placed.'}
      </small>
    </div>
  )
}

export function Finish({ language }: Example) {
  const zh = language === 'zh'
  const [finish, setFinish] = useState(1)
  const [angle, setAngle] = useState(8)
  const labels = zh ? ['啞面', '金箔', '幻彩'] : ['Matte', 'Gold foil', 'Iridescent']
  return (
    <div className="example finishes">
      <p>
        {zh
          ? '揀一款表面效果，左右拖動卡牌比較反光。'
          : 'Choose a finish and drag across the card to compare reflections.'}
      </p>
      <div className="segment">
        {labels.map((label, i) => (
          <button key={label} aria-pressed={finish === i} onClick={() => setFinish(i)}>
            {label}
          </button>
        ))}
      </div>
      <div
        className="tilt-field"
        onPointerDown={(e) => {
          if (e.isPrimary) e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
          const bounds = e.currentTarget.getBoundingClientRect()
          setAngle(
            Math.max(-35, Math.min(35, Math.round(((e.clientX - bounds.left) / bounds.width - 0.5) * 85))),
          )
        }}
      >
        <div
          className={'sample-card finish-' + finish}
          style={{ transform: 'perspective(730px) rotateY(' + angle + 'deg) rotateX(5deg)' }}
        >
          <div>
            <small>PH　/　01</small>
            <div className="ribbon-figure" />
            <b>Ribbon</b>
            <i style={{ backgroundPosition: 50 + angle * 1.4 + '% 50%' }} />
          </div>
        </div>
      </div>
      <label>
        {zh ? '旋轉角度' : 'Card angle'} · {angle}°
        <input
          type="range"
          min={-35}
          max={35}
          value={angle}
          onChange={(e) => setAngle(e.target.valueAsNumber)}
        />
      </label>
    </div>
  )
}

export function Booking({ language }: Example) {
  const zh = language === 'zh'
  const [seat, setSeat] = useState<number>()
  const [time, setTime] = useState<string>()
  const [confirmed, setConfirmed] = useState(false)
  const seats = zh ? ['窗邊', '吧枱'] : ['Window', 'Counter']
  const slots = seat === 0 ? ['6:00 pm', '7:30 pm'] : ['6:30 pm', '8:00 pm']
  return (
    <div className="example booking">
      <p>
        {zh
          ? '試吓喺對話入面留兩個位。呢度唔會真正訂座。'
          : 'Try booking a table for two in a conversation. No real table will be reserved.'}
      </p>
      <div className="bubble">{zh ? '想坐邊度？' : 'Where would you like to sit?'}</div>
      <div className="segment">
        {seats.map((label, i) => (
          <button
            key={i}
            disabled={confirmed}
            aria-pressed={seat === i}
            onClick={() => {
              setSeat(i)
              setTime(undefined)
            }}
          >
            {label}
          </button>
        ))}
      </div>
      {seat !== undefined && (
        <>
          <div className="bubble">
            {zh ? '今晚仲有以下時段。' : 'Here are the available times for tonight.'}
          </div>
          <div className="segment">
            {slots.map((slot) => (
              <button
                key={slot}
                disabled={confirmed}
                aria-pressed={time === slot}
                onClick={() => setTime(slot)}
              >
                {slot}
              </button>
            ))}
          </div>
          {time && (
            <div className="bubble">
              {seats[seat]}　·　{time}　·　{zh ? '兩位' : '2 guests'}
            </div>
          )}
          {time && !confirmed && (
            <button className="commit" onClick={() => setConfirmed(true)}>
              {zh ? '確認模擬訂座' : 'Confirm sample booking'}
            </button>
          )}
          {confirmed && (
            <div className="example-row result" role="status">
              <Check size={18} />
              {zh ? '模擬編號' : 'Sample reference'} <b>DEMO-018</b>
            </div>
          )}
        </>
      )}
    </div>
  )
}

export function Operations({ language }: Example) {
  const zh = language === 'zh'
  const [preview, setPreview] = useState(false)
  const [code, setCode] = useState('')
  const [checked, check] = useState(false)
  const found = code.trim().toUpperCase() === gift.code
  return (
    <div className="example">
      <div className="shop-item">
        <div
          className="ribbon-figure"
          role="img"
          aria-label={zh ? '冬日系列兔仔示例' : 'Sample winter rabbit'}
        />
        <div>
          <span className="kicker">{preview ? (zh ? '品牌故事' : 'Brand story') : launch}</span>
          <h3>{preview ? (zh ? '一份冬日心意' : 'A winter wish') : gift.title}</h3>
          {preview ? (
            <p>
              {zh
                ? '每隻兔仔都繫上絲絨蝴蝶結，帶住一段送俾收藏者嘅留言。'
                : 'Each little rabbit wears a velvet bow and carries a personal note.'}
            </p>
          ) : (
            <>
              <b>{zh ? '設計已定稿' : 'Design approved'}　·　WNT-001</b>
              <p>
                {zh
                  ? '預計生產需 ' + gift.leadDays + ' 日'
                  : 'Estimated production · ' + gift.leadDays + ' days'}
              </p>
              <p>{zh ? '已售出 ' + gift.sold + ' 件' : gift.sold + ' sold'}</p>
            </>
          )}
        </div>
      </div>
      {preview ? (
        <form
          className="gift-preview"
          onSubmit={(e) => {
            e.preventDefault()
            check(true)
          }}
        >
          <label>
            {zh ? '產品編碼' : 'Product code'}
            <input
              autoComplete="off"
              value={code}
              maxLength={24}
              placeholder={gift.code}
              onChange={(e) => {
                setCode(e.currentTarget.value)
                check(false)
              }}
            />
          </label>
          <button
            type="button"
            className="underlink"
            onClick={() => {
              setCode(gift.code)
              check(false)
            }}
          >
            {zh ? '填入示例編碼' : 'Use sample code'} · {gift.code}
          </button>
          <button className="commit" type="submit" disabled={!code.trim()}>
            {zh ? '打開留言' : 'Read message'}
          </button>
          {checked && (
            <div role="status" className="gift-message">
              {found ? (
                <>
                  <p>{gift.note[language]}</p>
                  <i>Amy</i>
                </>
              ) : zh ? (
                '示例編碼唔啱，請再試一次。'
              ) : (
                'That code doesn’t match this example. Please try again.'
              )}
            </div>
          )}
        </form>
      ) : (
        <>
          <p>
            {zh
              ? '由產品記錄揀已通過審批嘅素材，預覽品牌故事，再試吓用產品編碼睇留言。'
              : 'Use the approved campaign image in the story preview, then try a collector’s code.'}
          </p>
          <div className="example-row">
            <span>{zh ? '宣傳素材' : 'Campaign image'}</span>
            <span>✓　{zh ? '主圖已核准' : 'Portrait approved'}</span>
          </div>
          <button type="button" className="commit" onClick={() => setPreview(true)}>
            {zh ? '用主圖預覽品牌故事' : 'Preview story with portrait'}
          </button>
        </>
      )}
    </div>
  )
}

export function Campaigns({ language }: Example) {
  const zh = language === 'zh'
  const [imported, includeSheet] = useState(false)
  const [selected, select] = useState(posts[0])
  const entries = posts.filter((p) => imported || !p.sheet)
  const total = interactionCount(entries)
  const best = Math.max(...entries.map((p) => p.count))
  // Only fixed sample rows go into the export.
  const csv = [
    'Channel,Post,Interactions',
    ...entries.map((p) => [p.channel, p.title.en, p.count].join(',')),
  ].join('\r\n')
  return (
    <div className="example campaign">
      <p>
        {zh
          ? '匯入小紅書示例帖文，同已連接嘅 Instagram、Facebook 比較。撳平台可以睇返對應帖文。'
          : 'Add the sample Xiaohongshu post to Instagram and Facebook. Select a channel to inspect the original post.'}
      </p>
      <div className="example-row result">
        <span>{zh ? '冬日系列互動總數' : launch}</span>
        <b>{total.toLocaleString('en-US')}</b>
      </div>
      <div className="post-rank">
        {entries.map((post) => (
          <button
            type="button"
            key={post.channel}
            aria-pressed={selected === post}
            onClick={() => select(post)}
          >
            <span>{post.channel}</span>
            <span
              style={
                { '--share': (100 * post.count) / best + '%', '--tint': post.color } as React.CSSProperties
              }
            />
            <b>{post.count.toLocaleString('en-US')}</b>
          </button>
        ))}
      </div>
      <p role="status">
        {selected.title[language]} · {selected.channel}　{zh ? '佔總互動' : 'Share'}{' '}
        {Math.round((100 * selected.count) / total)}%
      </p>
      {!imported ? (
        <button type="button" className="commit" onClick={() => includeSheet(true)}>
          {zh ? '匯入示例帖文' : 'Import sample posts'}　·　Posts.xlsx
        </button>
      ) : (
        <a
          className="commit"
          download="Winter-gift-series.csv"
          href={'data:text/csv;charset=utf-8,' + encodeURIComponent(csv)}
        >
          <Download size={17} />
          {zh ? '匯出示例報表' : 'Download sample report'}　·　CSV
        </a>
      )}
    </div>
  )
}
