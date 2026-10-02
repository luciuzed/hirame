import Konva from 'konva'
import { useEffect, useState } from 'react'
import type { TextObject } from '../../../packages/shared/canvas'

const textFont = 'DINish, Arial, sans-serif'
const fallbackFont = 'Arial, sans-serif'
const fontRequest = '400 24px DINish'
export const LINE_HEIGHT = 1.3

function availableFont(): string {
  return document.fonts.check(fontRequest) ? textFont : fallbackFont
}

export function useCanvasFont(): string {
  const [fontFamily, setFontFamily] = useState(availableFont)
  useEffect(() => {
    let active = true
    void document.fonts.load(fontRequest).then(
      () => {
        if (active) setFontFamily(availableFont())
      },
      () => {
        if (active) setFontFamily(fallbackFont)
      },
    )
    return () => {
      active = false
    }
  }, [])
  return fontFamily
}

export function textScale(object: TextObject): { x: number; y: number } {
  return { x: object.data.stretchX ?? 1, y: object.data.stretchY ?? 1 }
}

export function fitText(object: TextObject): TextObject {
  const { fontSize, text } = object.data
  const scale = textScale(object)
  const layout = new Konva.Text({
    text,
    width: object.width / scale.x,
    fontSize,
    lineHeight: LINE_HEIGHT,
    fontFamily: availableFont(),
  })
  const height = Math.max(fontSize * LINE_HEIGHT, layout.height()) * scale.y
  layout.destroy()
  return { ...object, height }
}
