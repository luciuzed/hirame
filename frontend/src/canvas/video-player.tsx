import type { CanvasObject, Viewport } from '../../../packages/shared/canvas'
import { IconButton } from '../ui/icon-button'
import { stageOffset, type Size } from './geometry'

export function VideoPlayer({
  object,
  viewport,
  size,
  onClose,
}: {
  object: Extract<CanvasObject, { type: 'youtube' }>
  viewport: Viewport
  size: Size
  onClose: () => void
}) {
  const offset = stageOffset(viewport, size)
  return (
    <div
      className="video-player"
      style={{
        left: offset.x + object.x * viewport.zoom,
        top: offset.y + object.y * viewport.zoom,
        width: object.width * viewport.zoom,
        height: object.height * viewport.zoom,
        transform: 'rotate(' + object.rotation + 'deg)',
      }}
    >
      <iframe
        title="YouTube video player"
        src={'https://www.youtube-nocookie.com/embed/' + object.data.videoId + '?autoplay=1'}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
      />
      <IconButton icon="x" label="Close video player" onClick={onClose} />
    </div>
  )
}
