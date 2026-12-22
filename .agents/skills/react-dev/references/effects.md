# Effects: anti-patterns and alternatives

The naming list is in `SKILL.md`. Standard cases follow [You Might Not Need an Effect](https://react.dev/learn/you-might-not-need-an-effect). This file holds the FMC rules and examples.

## 1. Derived values

Calculate during render. Never mirror props or state into state with an effect. Add `useMemo` only when profiling shows a need (the Compiler is on).

## 2. Reset state on prop change

```tsx
<Profile userId={userId} key={userId} /> // new key = fresh state
```

## 3. Event-specific logic

Put the result of a click or submit (notification, analytics, navigation) in the event handler. An effect on the resulting state also fires on refresh and remount.

Persist or sync in the gesture's handler, not in an effect that watches `isOpen`, `isExpanded` or a transition flag. That effect also runs on mount, on a close driven by props and on remount. If animation timing matters, use the library's close-complete callback.

```tsx
function handleDismiss() {
  saveSettings(draft)
  onClose()
}
```

## 4. Passing data up to a parent

The parent fetches (loader or React Query) and passes the data down. A child never calls `onFetched` from an effect.

## 5. Data fetching

Use route loaders + React Query (skill `tanstack-router-conventions`), never `useEffect`.

## 6. App initialization

Strict Mode runs effects twice in dev. Guard one-time init with a module-level flag:

```tsx
let didInit = false

function App() {
  useEffect(function initializeAppOnce() {
    if (didInit) return
    didInit = true
    loadDataFromLocalStorage()
    checkAuthToken() // a second call may invalidate the token
  }, [])
}
```

## 7. `useEffectEvent` for non-reactive effect logic

`theme` is read at its latest value without reconnecting:

```tsx
import { useEffect, useEffectEvent } from 'react'

function ChatRoom({ roomId, theme }) {
  const onConnected = useEffectEvent(() => {
    showNotification('Connected!', theme)
  })

  useEffect(
    function connectToChatRoom() {
      const connection = createConnection(roomId)
      connection.on('connected', onConnected)
      connection.connect()
      return function disconnectFromChatRoom() {
        connection.disconnect()
      }
    },
    [roomId], // theme is read via onConnected
  )
}
```

Docs: [Separating Events from Effects](https://react.dev/learn/separating-events-from-effects) · [`useEffectEvent`](https://react.dev/reference/react/useEffectEvent)
