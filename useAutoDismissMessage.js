import { useEffect, useRef } from 'react'

export default function useAutoDismissMessage(message, onDismiss, delay = 5000) {
  const onDismissRef = useRef(onDismiss)

  useEffect(() => {
    onDismissRef.current = onDismiss
  }, [onDismiss])

  useEffect(() => {
    if (!message) return undefined

    const timeoutId = setTimeout(() => onDismissRef.current(), delay)
    return () => clearTimeout(timeoutId)
  }, [message, delay])
}
