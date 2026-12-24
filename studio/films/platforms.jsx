import React from 'react'
import { gift, launch, posts, interactionCount } from '../../content/launch'
import { Img } from 'remotion'
import { rabbit, at, Button, line, center, ease, type, appear, Pointer, shadow } from './graphics'

// Sample records only. The two screens share an invented toy launch.
const ink = '#14233c'
const accent = '#2459e2'
const surface = { position: 'absolute', inset: 0, background: '#f0f3f9', color: ink }
const panel = { background: 'white', borderRadius: 24, boxShadow: '0 2px 4px #17284908' }
const label = {
  fontSize: 17,
  fontWeight: 600,
  letterSpacing: 1.7,
  color: '#61718b',
  textTransform: 'uppercase',
}
const tab = {
  background: '#dff6ec',
  color: '#127153',
  padding: '9px 16px',
  fontSize: 19,
  fontWeight: 650,
  borderRadius: 21,
}
const products = [gift.title, 'Gold crown', 'Pearl ribbon']

function Header({ title, group }) {
  return (
    <div style={{ ...line, height: 95, padding: '0 50px', background: ink, color: 'white' }}>
      <div style={{ ...line, gap: 22 }}>
        <b
          style={{ ...center, width: 38, height: 38, background: '#819fff', borderRadius: 11, fontSize: 30 }}
        >
          ✳
        </b>
        <strong style={{ fontSize: 26 }}>{title}</strong>
        <span style={{ color: '#8c9bb8' }}>/</span>
        <span style={{ color: '#c1cbde' }}>{group}</span>
      </div>
      <span style={{ letterSpacing: '2px', fontSize: 17 }}>STUDIO　 /　 01</span>
    </div>
  )
}

function Figure({ width, style, index = 0 }) {
  return (
    <Img
      src={rabbit}
      style={{
        width,
        objectFit: 'contain',
        filter: 'hue-rotate(' + [0, 322, 230][index] + 'deg) drop-shadow(0 16px 14px #52071420)',
        ...style,
      }}
    />
  )
}

function ProductList({ t }) {
  const open = ease(t, 1.34, 0.45)
  const select = ease(t, 4.62, 0.38)
  return (
    <div style={surface}>
      <Header title="Products" group={launch} />
      <div style={{ ...at(54, 136), fontSize: 43, fontWeight: 670 }}>Collection</div>
      <div style={{ ...at(57, 216), width: 447 }}>
        {products.map((p, i) => (
          <div
            key={p}
            style={{
              ...line,
              ...panel,
              marginBottom: 14,
              padding: 14,
              height: 120,
              boxSizing: 'border-box',
              border: '3px solid ' + (!i && open ? '#2459e2' : 'white'),
            }}
          >
            <Figure width={82} index={i} />
            <div style={{ width: 240 }}>
              <span style={label}>WNT-00{i + 1}</span>
              <div style={{ fontSize: 27, fontWeight: 650, marginTop: 7 }}>{p}</div>
            </div>
            <span style={{ fontSize: 39, paddingRight: 22, color: accent }}>›</span>
          </div>
        ))}
      </div>
      <div style={{ ...at(535, 146), width: 688, height: 549, ...panel, ...center, color: '#57657d' }}>
        Select a product to view its assets
      </div>
      <div style={{ ...at(535, 146), width: 688, height: 549, ...panel, ...appear(t, 1.34, 0.38) }}>
        <div style={{ ...at(33, 31), fontSize: 39, fontWeight: 660 }}>{products[0]}</div>
        <div style={{ ...at(34, 90), fontSize: 21, color: '#667088' }}>Product　/　WNT-001</div>
        <div style={{ ...at(34, 149) }}>
          <span style={label}>Units sold</span>
          <div style={{ fontSize: 50, fontWeight: 650 }}>{Math.round(gift.sold * ease(t, 1.42, 0.9))}</div>
        </div>
        <div style={{ ...at(278, 158), height: 69, display: 'flex', alignItems: 'end', gap: 13 }}>
          {[17, 60, 31, 66, 84, 49, 86, 100, 65, 90].map((h, i) => (
            <div
              key={i}
              style={{
                height: h * ease(t, 1.5 + i * 0.06, 0.54) + '%',
                borderRadius: 5,
                width: 24,
                background: i === 9 ? accent : '#a8bff9',
              }}
            />
          ))}
        </div>
        <div style={{ ...at(34, 265), fontSize: 25, fontWeight: 640 }}>Campaign images</div>
        {['Portrait', 'Detail', 'Packaging'].map((s, i) => (
          <div
            key={s}
            style={{
              ...at(34 + 210 * i, 316),
              ...center,
              width: 192,
              height: 149,
              background: ['#ffede7', '#f3e4f1', '#eff3fc'][i],
              borderRadius: 16,
              overflow: 'hidden',
              boxShadow: !i && select ? '0 0 0 4px #2459e2' : 'none',
              ...appear(t, 1.84 + i * 0.1, 0.48),
            }}
          >
            <Figure width={[142, 294, 108][i]} style={{ marginTop: i === 1 ? -37 : 0 }} />
          </div>
        ))}
        <span style={{ ...at(34, 483), ...tab }}>✓　Approved</span>
        <span style={{ ...at(253, 491), color: '#a06d17', fontSize: 21 }}>In review</span>
        <span style={{ ...at(469, 491), color: '#778299', fontSize: 21 }}>Draft</span>
      </div>
    </div>
  )
}

function Story({ t }) {
  const reader = ease(t, 7.91, 0.37)
  const read = ease(t, 10.12, 0.46)
  return (
    <div style={{ ...surface, ...appear(t, 4.71, 0.45) }}>
      <Header title={reader ? 'Collector view' : 'Brand story'} group={products[0]} />
      <div
        style={{
          ...at(60, 142),
          width: 1160,
          height: 565,
          ...line,
          borderRadius: 25,
          overflow: 'hidden',
          color: '#5b191d',
          background: '#fffaf2',
          boxShadow: shadow,
        }}
      >
        <div
          style={{
            ...center,
            height: '100%',
            width: 514,
            background: 'radial-gradient(ellipse at 70% 15%,#ffe1bf,#f6c9c2, #c0807c)',
          }}
        >
          <Figure width={459} style={{ transform: 'scale(' + (1 + 0.025 * (t - 5)) + ')' }} />
        </div>
        <div style={{ width: 531, marginRight: 60 }}>
          <div style={{ ...label, color: '#924447' }}>{launch}　 /　 01</div>
          {t < 8 ? (
            <div style={{ ...appear(t, 5.1) }}>
              <div style={{ fontFamily: 'Georgia', fontSize: 82, marginTop: 34, lineHeight: 1.1 }}>
                Tied with a<br />
                velvet bow.
              </div>
              <div style={{ lineHeight: 1.5, margin: '23px 0 43px' }}>
                A tiny rabbit carrying a winter wish. Each one comes with a personal note.
              </div>
              <Button bg="#691a2a" style={{ width: 290, borderRadius: 50 }}>
                Preview message　→
              </Button>
            </div>
          ) : t < 10.14 ? (
            <div style={{ ...appear(t, 8, 0.3) }}>
              <div style={{ fontFamily: 'Georgia', fontSize: 62, marginTop: 40 }}>A note for you</div>
              <p>Enter the code on your figure</p>
              <div
                style={{
                  background: 'white',
                  border: '2px solid #b58080',
                  padding: 15,
                  borderRadius: 14,
                  letterSpacing: 8,
                  fontWeight: 650,
                  fontSize: 34,
                  height: 45,
                }}
              >
                {type(gift.code, t, 8.4, 0.99)}
                <span style={{ color: '#971639' }}>|</span>
              </div>
              <Button bg="#691a2a" style={{ marginTop: 23, borderRadius: 50 }}>
                Read message
              </Button>
            </div>
          ) : (
            <div style={{ ...appear(t, 10.12, 0.43), fontFamily: 'Georgia' }}>
              <div style={{ fontSize: 65, marginTop: 44, lineHeight: 1.22 }}>{gift.note.en}</div>
              <div style={{ fontSize: 32, opacity: read, marginTop: 30, fontStyle: 'italic' }}>
                With love, Amy
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
export function Operations({ t }) {
  return (
    <>
      {t < 5.24 && <ProductList t={t} />}
      {t >= 4.7 && <Story t={t} />}
      <Pointer
        t={t}
        taps={[
          [1.34, 359, 276],
          [4.62, 665, 529],
          [7.9, 906, 602],
          [8.48, 791, 493],
          [10.12, 890, 599],
        ]}
      />
    </>
  )
}

const total = interactionCount(posts)
const sheetTotal = interactionCount(posts.filter((p) => p.sheet))
const best = Math.max(...posts.map((post) => post.count))
export function Campaigns({ t }) {
  const imported = ease(t, 1.53, 0.78)
  const report = ease(t, 4.48, 0.42)
  const done = ease(t, 9.68, 0.46)
  return (
    <div style={surface}>
      <Header title="Social analytics" group="Campaigns" />
      <div style={{ ...at(60, 144), width: 1160, ...line }}>
        <b style={{ fontSize: 43 }}>{report ? launch : 'Campaign performance'}</b>
        <Button
          bg={done ? '#167454' : accent}
          style={{ opacity: 1 - 0.45 * imported * (1 - report), minWidth: 207, fontSize: 21 }}
        >
          {report
            ? done
              ? '✓　Exported'
              : '↓　Export report'
            : imported
              ? '✓　Connected'
              : '+　Import sheet'}
        </Button>
      </div>
      {report < 1 ? (
        <div style={{ opacity: 1 - report }}>
          <div style={{ ...at(58, 247), ...line, width: 1164 }}>
            {posts.map(({ channel, count, color, sheet }) => (
              <div
                key={channel}
                style={{ ...panel, width: 310, padding: 32, opacity: sheet ? 0.38 + 0.62 * imported : 1 }}
              >
                <div style={{ ...line, fontSize: 27, fontWeight: 620 }}>
                  <span>{channel}</span>
                  <span style={{ color }}>●</span>
                </div>
                <div style={{ margin: '30px 0 16px', fontSize: 45, fontWeight: 700 }}>
                  {sheet && !imported
                    ? '—'
                    : Math.round(count * (sheet ? imported : 1)).toLocaleString('en-US')}
                </div>
                <span
                  style={{
                    ...tab,
                    background: sheet ? '#ecf2fc' : tab.background,
                    color: sheet ? accent : tab.color,
                  }}
                >
                  {sheet ? (imported ? 'Posts.xlsx' : 'No file') : '✓　Connected'}
                </span>
              </div>
            ))}
          </div>
          <div style={{ ...at(58, 517), ...panel, width: 1164 }}>
            <div style={{ ...label, ...line, padding: '19px 34px', borderBottom: '1px solid #dde2ed' }}>
              <span>Campaign</span>
              <span style={{ marginLeft: 150 }}>Posts</span>
              <span>Interactions</span>
              <span>Report</span>
            </div>
            <div style={{ ...line, padding: '25px 34px', fontWeight: 650, fontSize: 29 }}>
              <span>{launch}</span>
              <span style={{ marginLeft: 54 }}>{imported ? 3 : 2}</span>
              <span>{Math.round(total - (1 - imported) * sheetTotal).toLocaleString('en-US')}</span>
              <span style={{ color: accent }}>Open　→</span>
            </div>
          </div>
        </div>
      ) : null}
      {report > 0 && (
        <div
          style={{
            ...at(60, 246),
            ...panel,
            boxSizing: 'border-box',
            width: 1160,
            padding: '32px 42px',
            ...appear(t, 4.48, 0.42),
          }}
        >
          <div style={{ ...line, fontWeight: 630, fontSize: 27 }}>
            Post performance{' '}
            <span style={{ fontSize: 21, color: '#607089' }}>
              {total.toLocaleString('en-US')} interactions
            </span>
          </div>
          {posts.map(({ channel: name, title: { en: post }, count, color }, i) => (
            <div key={post} style={{ ...line, marginTop: 27, ...appear(t, 4.73 + i * 0.14) }}>
              <div style={{ width: 266 }}>
                <b>{post}</b>
                <div style={{ fontSize: 19, color: '#687694', marginTop: 5 }}>{name}</div>
              </div>
              <div style={{ width: 606, background: '#f1f3fa', borderRadius: 9 }}>
                <div
                  style={{
                    width: 100 * (count / best) * ease(t, 4.99 + i * 0.1, 0.88) + '%',
                    height: 43,
                    borderRadius: 9,
                    background: color,
                  }}
                />
              </div>
              <strong style={{ fontSize: 27, minWidth: 93, textAlign: 'right' }}>
                {count.toLocaleString('en-US')}
              </strong>
            </div>
          ))}
          <div style={{ ...line, marginTop: 36, borderTop: '1px solid #dde2ed', paddingTop: 24 }}>
            <span style={{ color: accent, fontWeight: 650, ...appear(t, 6.13) }}>
              Top post　/　{posts.find((p) => p.count === best).title.en}
            </span>
            <span style={{ ...tab, ...appear(t, 6.4) }}>
              {Math.round((100 * best) / total)}% of all interactions
            </span>
          </div>
        </div>
      )}
      {done > 0 && (
        <div
          style={{
            ...at(365, 660),
            ...line,
            ...appear(t, 9.68),
            padding: '20px 30px',
            gap: 50,
            background: ink,
            color: 'white',
            borderRadius: 16,
            boxShadow: shadow,
          }}
        >
          <span>↓　Winter-gift-series.csv</span>
          <span style={{ color: '#89f3cc' }}>3 posts　✓</span>
        </div>
      )}
      <Pointer
        t={t}
        taps={[
          [1.48, 1096, 179],
          [4.45, 1113, 623],
          [6.05, 273, 348],
          [9.64, 1108, 169],
        ]}
      />
    </div>
  )
}
