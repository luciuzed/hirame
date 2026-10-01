import type { ButtonHTMLAttributes } from 'react'
import { Icon, type IconName } from './icon'

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: IconName
  label: string
  size?: number
}

export function IconButton({
  icon,
  label,
  size,
  title = label,
  className = '',
  ...props
}: IconButtonProps) {
  return (
    <button
      type="button"
      {...props}
      className={'icon-button ' + className}
      aria-label={label}
      title={title}
    >
      <Icon name={icon} size={size} />
    </button>
  )
}
