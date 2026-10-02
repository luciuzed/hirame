import { Modal } from '../ui/modal'

const shortcuts = [
  ['Select', 'V'],
  ['Add text', 'T'],
  ['Toggle brush', 'B'],
  ['Pan', 'Space + drag'],
  ['Zoom', 'Wheel or Ctrl / ⌘ + ±'],
  ['Fit entire canvas', '0'],
  ['Select all', 'Ctrl / ⌘ + A'],
  ['Copy / paste', 'Ctrl / ⌘ + C / V'],
  ['Duplicate', 'Ctrl / ⌘ + D'],
  ['Undo / redo', 'Ctrl / ⌘ + Z / ⇧ Z'],
  ['Delete selection', 'Delete'],
  ['Add to selection', 'Shift + click'],
  ['Crop image', 'C'],
  ['Flip image', 'H / ⇧ H'],
  ['Finish editing or clear selection', 'Esc'],
]

export function Shortcuts({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="Keyboard shortcuts" onClose={onClose}>
      <dl className="shortcuts-list">
        {shortcuts.map(([name, keys]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>
              <kbd>{keys}</kbd>
            </dd>
          </div>
        ))}
      </dl>
    </Modal>
  )
}
