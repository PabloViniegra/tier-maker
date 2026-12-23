import '@testing-library/jest-dom/vitest'
import React from 'react'

process.env.GOOGLE_CLIENT_ID = 'test-google-client-id'
process.env.GOOGLE_CLIENT_SECRET = 'test-google-client-secret'

// ViewTransition is a React canary feature not yet in the stable runtime.
// Provide a passthrough shim so components using it render correctly in tests.
if (!('ViewTransition' in React)) {
  Object.defineProperty(React, 'ViewTransition', {
    value: ({ children }: { children: React.ReactNode }) => children,
  })
}

// jsdom has no matchMedia. Tests run as the narrow layout unless they override it.
if ('window' in globalThis) {
  window.matchMedia ??= (query) =>
    Object.assign(new EventTarget(), {
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
    })
}
