import { useEffect, useRef } from 'react';

const isTyping = (target) => target.closest?.('input, textarea, select, [contenteditable="true"]');

/** Global single-key shortcuts, ignored while the user is typing in a form field. */
export function useKeyboardShortcuts(bindings) {
  const ref = useRef(bindings);
  ref.current = bindings;

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey || isTyping(event.target)) return;
      const handler = ref.current[event.key.toLowerCase()];
      if (handler) {
        event.preventDefault();
        handler();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}
