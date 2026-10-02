import { useQuery } from '@tanstack/react-query'
import { Circle, Group, Image, Line, Rect, Text } from 'react-konva'
import type { CanvasObject } from '../../../packages/shared/canvas'
import { videoTitleQuery } from '../workspaces/api'
import { useImage } from './use-image'

type VideoObject = Extract<CanvasObject, { type: 'youtube' }>

export function VideoPreview({
  object,
  fontFamily,
  onPlay,
  isPlaying,
}: {
  object: VideoObject
  fontFamily: string
  onPlay: () => void
  isPlaying: boolean
}) {
  const { width, height } = object
  const { videoId } = object.data
  const title = useQuery(videoTitleQuery(videoId)).data ?? 'YouTube video'
  const image = useImage('https://i.ytimg.com/vi/' + videoId + '/hqdefault.jpg')
  const captionHeight = Math.min(25, height / 4)
  const previewHeight = height - captionHeight
  const x = width / 2
  const y = previewHeight / 2
  const radius = Math.min(17, x / 2, y / 2)
  const playSize = radius / 3

  return (
    <Group>
      <Rect width={width} height={height} fill="#1b2635" cornerRadius={3} />
      {image && <Image image={image} width={width} height={previewHeight} cornerRadius={[3, 3, 0, 0]} />}
      {!isPlaying && (
        <Group x={x} y={y} name="video-play" onClick={onPlay} onTap={onPlay}>
          <Circle radius={radius} fill="#192434" opacity={0.85} />
          <Line
            points={[-playSize / 2, -playSize, playSize, 0, -playSize / 2, playSize]}
            closed
            fill="white"
            listening={false}
          />
        </Group>
      )}
      <Text
        x={Math.min(9, width / 8)}
        y={previewHeight + captionHeight / 3}
        width={width * 0.9}
        height={captionHeight}
        text={title}
        fontSize={Math.min(10, captionHeight / 2)}
        fontFamily={fontFamily}
        fill="#f3f6fa"
        wrap="none"
        ellipsis
        listening={false}
      />
    </Group>
  )
}
