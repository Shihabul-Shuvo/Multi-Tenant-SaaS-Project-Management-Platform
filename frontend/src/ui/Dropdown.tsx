import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react'

interface DropdownProps {
  label: string
  trigger: ReactNode
  triggerClassName?: string
  panelClassName?: string
  children: (close: () => void) => ReactNode
}

export function Dropdown({
  label,
  trigger,
  triggerClassName = '',
  panelClassName = '',
  children,
}: DropdownProps) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const triggerId = useId()

  const close = useCallback(() => {
    setIsOpen(false)
    document.getElementById(triggerId)?.focus()
  }, [triggerId])

  useEffect(() => {
    if (!isOpen) return

    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setIsOpen(false)
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') close()
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, close])

  return (
    <div ref={containerRef} className="relative">
      <button
        id={triggerId}
        type="button"
        aria-label={label}
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        className={triggerClassName}
      >
        {trigger}
      </button>
      {isOpen && (
        <div
          className={`absolute top-full z-20 mt-1.5 rounded-md border border-line bg-surface shadow-lg ${panelClassName}`}
        >
          {children(close)}
        </div>
      )}
    </div>
  )
}
