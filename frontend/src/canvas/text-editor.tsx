import { useLayoutEffect, useRef } from 'react'
import type { TextObject, Viewport } from '../../../packages/shared/canvas'
import { stageOffset, type Size } from './geometry'
import { LINE_HEIGHT, textScale } from './text-layout'

function fitTextarea(element: HTMLTextAreaElement, minimumHeight: number): void {
  element.style.height = '0'
  element.style.height = Math.max(minimumHeight, element.scrollHeight) + 'px'
}

export function TextEditor({
  object,
  fontFamily,
  viewport,
  size,
  onCommit,
}: {
  object: TextObject
  fontFamily: string
  viewport: Viewport
  size: Size
  onCommit: (text: string) => void
}) {
  const field = useRef<HTMLTextAreaElement>(null)
  const offset = stageOffset(viewport, size)
  const scale = textScale(object)
  const minimumHeight = object.height / scale.y
  const transform =
    'rotate(' +
    object.rotation +
    'deg) scale(' +
    viewport.zoom * scale.x +
    ',' +
    viewport.zoom * scale.y +
    ')'

  useLayoutEffect(() => {
    const element = field.current
    if (!element) return
    element.focus({ preventScroll: true })
    element.setSelectionRange(element.value.length, element.value.length)
  }, [])

  useLayoutEffect(() => {
    if (field.current) fitTextarea(field.current, minimumHeight)
  }, [fontFamily, minimumHeight])

  function finishEditing(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.nativeEvent.isComposing) return
    if (event.key === 'Escape' || (event.key === 'Enter' && (event.ctrlKey || event.metaKey))) {
      event.preventDefault()
      event.stopPropagation()
      event.currentTarget.blur()
    }
  }

  return (
    <textarea
      ref={field}
      className="canvas-text-editor"
      aria-label="Edit canvas text"
      maxLength={20_000}
      defaultValue={object.data.text}
      placeholder="Type here…"
      spellCheck
      onChange={(event) => fitTextarea(event.currentTarget, minimumHeight)}
      style={{
        left: offset.x + object.x * viewport.zoom,
        top: offset.y + object.y * viewport.zoom,
        width: object.width / scale.x,
        minHeight: minimumHeight,
        color: object.data.color,
        fontSize: object.data.fontSize,
        lineHeight: LINE_HEIGHT,
        fontFamily,
        transform,
      }}
      onBlur={(event) => onCommit(event.currentTarget.value)}
      onKeyDown={finishEditing}
    />
  )
}
