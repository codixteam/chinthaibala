import { motion, useReducedMotion, useSpring } from 'motion/react'
import { type PointerEvent, type ReactNode, useRef } from 'react'

interface MagneticWrapProps {
  children: ReactNode
  className?: string
  strength?: number
}

/**
 * Subtle magnetic pull on fine-pointer desktop devices only.
 * Runs exclusively on transform via spring motion.
 */
export function MagneticWrap({ children, className = '', strength = 0.16 }: MagneticWrapProps) {
  const ref = useRef<HTMLDivElement>(null)
  const reduceMotion = useReducedMotion()
  const x = useSpring(0, { stiffness: 320, damping: 24 })
  const y = useSpring(0, { stiffness: 320, damping: 24 })

  const handleMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduceMotion || e.pointerType !== 'mouse' || !ref.current) return
    const rect = ref.current.getBoundingClientRect()
    const dx = e.clientX - (rect.left + rect.width / 2)
    const dy = e.clientY - (rect.top + rect.height / 2)
    x.set(dx * strength)
    y.set(dy * strength)
  }

  const handleLeave = () => {
    x.set(0)
    y.set(0)
  }

  return (
    <motion.div
      ref={ref}
      style={reduceMotion ? undefined : { x, y }}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={`inline-block ${className}`}
    >
      {children}
    </motion.div>
  )
}
