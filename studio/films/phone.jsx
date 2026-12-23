import React from 'react'
import { Status, Pointer, at, line, appear, center, ease } from './graphics'

export function Booking({ t }) {
  const messages = [
    [0, 0, 'Hi! How many seats do you need tonight?'],
    [1.45, 1, 'A table for two'],
    [2.28, 0, 'Where would you like to sit?'],
    [3.35, 1, 'Window, please'],
    [4.15, 0, 'Here’s what’s available at the window.'],
    [6.2, 1, '7:30 pm'],
    [7.08, 0, 'Tonight, 7:30 pm • Window for 2. Shall I hold the table?'],
    [8.54, 1, 'Yes, book it'],
    [9.54, 0, '✓  Booked for two\n7:30 pm · Window\nReference  DEMO-018'],
  ]
  const choice = t < 2 ? '2 guests' : t < 4 ? 'Window' : t < 7 ? '7:30 pm' : 'Confirm'
  return (
    <div style={{ height: '100%', background: 'white' }}>
      <Status />
      <div style={{ ...line, padding: '4px 24px 16px', borderBottom: '1px solid #dedee6' }}>
        <div
          style={{
            ...center,
            width: 47,
            height: 47,
            borderRadius: 24,
            background: 'linear-gradient(130deg,#ee644d,#6834db)',
            color: 'white',
          }}
        >
          R
        </div>
        <div style={{ flex: 1, marginLeft: 13 }}>
          <b>Reservations</b>
          <div style={{ fontSize: 13, color: '#61687c', marginTop: 3 }}>Direct messages</div>
        </div>
        •••
      </div>
      <div style={{ height: 547, overflow: 'hidden', position: 'relative' }}>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 11,
            padding: '18px 15px',
            transform: 'translateY(' + (-108 * ease(t, 6.5) - 190 * ease(t, 9)) + 'px)',
          }}
        >
          {messages.map(
            ([start, self, body], i) =>
              t >= start && (
                <div
                  key={i}
                  style={{
                    ...appear(t, start, 0.35),
                    whiteSpace: 'pre-line',
                    maxWidth: 258,
                    lineHeight: 1.34,
                    padding: '13px 17px',
                    borderRadius: 22,
                    alignSelf: self ? 'flex-end' : 'flex-start',
                    background: self
                      ? 'linear-gradient(120deg,#a527e2,#5844ec)'
                      : i === 8
                        ? '#daf6e9'
                        : '#f1f1f5',
                    color: self ? 'white' : '#151722',
                  }}
                >
                  {body}
                </div>
              ),
          )}
        </div>
      </div>
      {t < 9 && (
        <div style={{ ...line, justifyContent: 'center', gap: 16, ...at(0, 683), width: '100%' }}>
          {[choice, 'Other options'].map((s) => (
            <div
              key={s}
              style={{
                padding: '10px 19px',
                color: '#6047ed',
                border: '1px solid #cac9ef',
                borderRadius: 28,
                fontWeight: 600,
              }}
            >
              {s}
            </div>
          ))}
        </div>
      )}
      <div
        style={{
          ...at(18, 746),
          width: 354,
          borderRadius: 40,
          padding: '13px 21px',
          background: '#f3f3f6',
          color: '#74798c',
        }}
      >
        Message…
      </div>
      <Pointer t={t} touch taps={[1.39, 3.28, 6.11, 8.45].map((start) => [start, 108, 702])} />
    </div>
  )
}
