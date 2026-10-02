import { useState, type PointerEvent } from 'react'
import { DEFAULT_COLOR, PRIMARY_COLOR } from '../config'
import { Icon } from '../ui/icon'
import { clamp } from './geometry'

const palette = [DEFAULT_COLOR, PRIMARY_COLOR, '#7c9ab9', '#328063', '#f7aa55', '#ed5b36']

interface BrushColor {
  hue: number
  saturation: number
  value: number
}

function hsvHex({ hue, saturation, value }: BrushColor): string {
  const channel = (offset: number) => {
    const step = (offset + hue / 60) % 6
    const light = value - value * saturation * Math.max(0, Math.min(step, 4 - step, 1))
    return Math.round(light * 255)
      .toString(16)
      .padStart(2, '0')
  }
  return '#' + channel(5) + channel(3) + channel(1)
}

function readHex(color: string): BrushColor {
  const red = Number.parseInt(color.slice(1, 3), 16) / 255
  const green = Number.parseInt(color.slice(3, 5), 16) / 255
  const blue = Number.parseInt(color.slice(5, 7), 16) / 255
  const value = Math.max(red, green, blue)
  const delta = value - Math.min(red, green, blue)
  if (!delta) return { hue: 0, saturation: 0, value }

  let sector: number
  if (value === red) sector = (green - blue) / delta
  else if (value === green) sector = (blue - red) / delta + 2
  else sector = (red - green) / delta + 4
  return { hue: (sector * 60 + 360) % 360, saturation: delta / value, value }
}

export function BrushPanel({
  brush,
  onChange,
}: {
  brush: { color: string; thickness: number }
  onChange: (change: { color?: string; thickness?: number }) => void
}) {
  const [expanded, setExpanded] = useState(true)
  const [draft, setDraft] = useState<string>()
  const [picker, setPicker] = useState(() => readHex(brush.color))
  const radians = (picker.hue * Math.PI) / 180
  const radius = picker.saturation * 50

  function selectHex(color: string) {
    setPicker(readHex(color))
    onChange({ color: color.toLowerCase() })
  }

  function updatePicker(color: BrushColor) {
    setPicker(color)
    onChange({ color: hsvHex(color) })
  }

  function pick(event: PointerEvent<HTMLDivElement>) {
    const { width, height, left, top } = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - left - width / 2) / (width / 2)
    const y = (event.clientY - top - height / 2) / (height / 2)
    const hue = ((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360
    updatePicker({ ...picker, hue, saturation: clamp(Math.hypot(x, y), 0, 1) })
  }

  function editHex(event: React.ChangeEvent<HTMLInputElement>) {
    const value = event.currentTarget.value
    setDraft(value)
    if (/^#[\da-f]{6}$/i.test(value)) selectHex(value)
  }

  function startPicking(event: React.PointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId)
    pick(event)
  }

  return (
    <section className="floating-panel inspector brush-panel" aria-label="Brush settings">
      <button
        type="button"
        className="brush-heading"
        aria-label={expanded ? 'Collapse brush settings' : 'Expand brush settings'}
        aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}
      >
        Brush
        <svg width="118" height="36" viewBox="0 0 118 36" aria-hidden="true">
          <path
            d="M14 23 Q39 6 61 18 T104 13"
            fill="none"
            stroke={brush.color}
            strokeWidth={Math.max(1, brush.thickness / 3)}
            strokeLinecap="round"
          />
        </svg>
        <Icon name="chevronDown" size={15} />
      </button>
      <div className="palette">
        {palette.map((color) => (
          <button
            type="button"
            key={color}
            style={{ background: color }}
            title={color}
            aria-label={'Brush color ' + color}
            aria-pressed={brush.color === color}
            onClick={() => selectHex(color)}
          />
        ))}
      </div>
      <div className="brush-color-settings">
        <div
          className="color-wheel"
          style={{ filter: 'brightness(' + picker.value + ')' }}
          onPointerDown={startPicking}
          onPointerMove={(event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) pick(event)
          }}
        >
          <span
            style={{
              left: 50 + Math.sin(radians) * radius + '%',
              top: 50 - Math.cos(radians) * radius + '%',
            }}
          />
        </div>
        <label className="range-field">
          Brightness
          <input
            type="range"
            min="0"
            max="100"
            value={Math.round(picker.value * 100)}
            onChange={(event) =>
              updatePicker({ ...picker, value: Number(event.currentTarget.value) / 100 })
            }
          />
        </label>
      </div>
      <div className="brush-color-fields">
        <label className="field inspector-field">
          Color
          <input
            type="color"
            value={brush.color}
            aria-label="Brush color picker"
            onChange={(event) => selectHex(event.currentTarget.value)}
          />
        </label>
        <label className="field inspector-field">
          Hex
          <input
            value={draft ?? brush.color}
            aria-label="Brush hex color"
            maxLength={7}
            onChange={editHex}
            onBlur={() => setDraft(undefined)}
          />
        </label>
      </div>
      <label className="range-field">
        Thickness <span>{brush.thickness} px</span>
        <input
          type="range"
          min="1"
          max="64"
          value={brush.thickness}
          onChange={(event) => onChange({ thickness: Number(event.currentTarget.value) })}
        />
      </label>
    </section>
  )
}
