import bringToFront from 'lucide-static/icons/bring-to-front.svg'
import copy from 'lucide-static/icons/copy.svg'
import crop from 'lucide-static/icons/crop.svg'
import flipHorizontal from 'lucide-static/icons/flip-horizontal-2.svg'
import flipVertical from 'lucide-static/icons/flip-vertical-2.svg'
import gripHorizontal from 'lucide-static/icons/grip-horizontal.svg'
import pencil from 'lucide-static/icons/pencil.svg'
import trash from 'lucide-static/icons/trash-2.svg'
import x from 'lucide-static/icons/x.svg'
import brush from '../assets/icons/brush.svg'
import chevronDown from '../assets/icons/chevron-down.svg'
import circleHelp from '../assets/icons/circle-help.svg'
import clipboard from '../assets/icons/clipboard.svg'
import hand from '../assets/icons/hand.svg'
import image from '../assets/icons/image.svg'
import layers from '../assets/icons/layers.svg'
import layersActive from '../assets/icons/layers-active.svg'
import maximize from '../assets/icons/maximize.svg'
import minus from '../assets/icons/minus.svg'
import mousePointer from '../assets/icons/mouse-pointer.svg'
import newWorkspace from '../assets/icons/new-workspace.svg'
import note from '../assets/icons/note.svg'
import panelLeft from '../assets/icons/panel-left.svg'
import plus from '../assets/icons/plus.svg'
import redo from '../assets/icons/redo.svg'
import type from '../assets/icons/type.svg'
import undo from '../assets/icons/undo.svg'
import userRound from '../assets/icons/user-round.svg'
import youtube from '../assets/icons/youtube.svg'

const icons = {
  bringToFront,
  brush,
  chevronDown,
  circleHelp,
  clipboard,
  copy,
  crop,
  flipHorizontal,
  flipVertical,
  gripHorizontal,
  hand,
  image,
  layers,
  layersActive,
  maximize,
  minus,
  mousePointer,
  newWorkspace,
  note,
  panelLeft,
  pencil,
  plus,
  redo,
  trash,
  type,
  undo,
  userRound,
  x,
  youtube,
}
export type IconName = keyof typeof icons

export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <span
      aria-hidden="true"
      className="icon"
      data-icon={name}
      style={{ width: size, height: size, maskImage: `var(--icon-source, url("${icons[name]}"))` }}
    />
  )
}
