import 'whatwg-fetch'
import ResizeObserverPolyfill from 'resize-observer-polyfill'

if (typeof window !== 'undefined') {
  const win = window as unknown as Record<string, unknown>

  if (typeof win.globalThis === 'undefined') {
    win.globalThis = window
  }

  if (typeof win.ResizeObserver === 'undefined') {
    win.ResizeObserver = ResizeObserverPolyfill
  }

  if (!window.crypto) {
    ;(win as { crypto: Partial<Crypto> }).crypto = {}
  }

  if (typeof window.crypto.randomUUID !== 'function') {
    ;(window.crypto as unknown as { randomUUID: () => string }).randomUUID = () => {
      return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0
        const v = c === 'x' ? r : (r & 0x3) | 0x8
        return v.toString(16)
      })
    }
  }

  if (!Element.prototype.matches) {
    const proto = Element.prototype as unknown as {
      matches?: (selectors: string) => boolean
      webkitMatchesSelector?: (selectors: string) => boolean
      msMatchesSelector?: (selectors: string) => boolean
    }
    proto.matches =
      proto.webkitMatchesSelector ||
      proto.msMatchesSelector ||
      function (this: Element, s: string) {
        const matches = (this.ownerDocument || document).querySelectorAll(s)
        let i = matches.length
        while (--i >= 0 && matches.item(i) !== this) {}
        return i > -1
      }
  }

  if (!Element.prototype.closest) {
    Element.prototype.closest = function (this: Element, s: string): Element | null {
      let el: Element | null = this
      do {
        if (el.matches(s)) return el
        el = el.parentElement || (el.parentNode as Element | null)
      } while (el !== null && el.nodeType === 1)
      return null
    }
  }
}
