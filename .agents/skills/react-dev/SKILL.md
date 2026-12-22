---
name: react-dev
description: >-
  React 19 + TypeScript in FMC apps: typed components and events, Compiler memoization, useEffect and
  useEffectEvent discipline. Use for typing components, reviewing useEffect or derived state, oxlint
  React Compiler rules. Not for routing or server code.
user-invocable: true
---

**LLM reference:** [react.dev/llms.txt](https://react.dev/llms.txt) · [You Might Not Need an Effect](https://react.dev/learn/you-might-not-need-an-effect)

# React + TypeScript (FMC)

## FMC stack

- **React 19**: `ref` is a normal prop. No new `forwardRef`, `useFormState` or `useActionState`. Forms use TanStack Form.
- **React Compiler**: On in every app build. It memoizes for you.
- **Memoization**: Add `useMemo`, `useCallback` or `memo` only when profiling or a lint rule asks for it.
- **Lint**: Oxlint `react` plugin with its native Compiler rules (`react/set-state-in-effect`, `react/immutability`, …), plus `'react/unsupported-syntax': 'error'`. No `eslint-plugin-react-hooks`.
- **Data fetching**: Route loaders + React Query, never a `useEffect` fetch (skill `tanstack-router-conventions`).
- **Server I/O**: Skill `tanstack-start-conventions`. This skill covers components only.

Docs: [React Compiler](https://react.dev/learn/react-compiler.md) · [Oxc React Compiler Support](https://oxc.rs/blog/2026-08-18-react-compiler-support)

## Related skills

- Routes, loaders, URL state: `tanstack-router-conventions`
- SSR, server functions, folder layout: `tanstack-start-conventions`
- Client stores (not context + reducer): `zustand-state-management`
- Semantic HTML instead of `div`/`span`: skill `unslop-code` → `references/semantic-html.md`

## Typing

- Extend native elements with `React.ComponentPropsWithoutRef<'button'>`.
- Type `children` as `React.ReactNode`, not `JSX.Element`.
- Model variant props as a discriminated union and narrow on the discriminant.
- Type events with the specific element, e.g. `React.ChangeEvent<HTMLInputElement>`. Never `any`.
- In route components use `Route.useParams()` / `Route.useSearch()` ([tanstack-router.md](references/tanstack-router.md)).

## useEffect

Use an Effect only to sync with an external system: browser APIs, map SDKs, non-React widgets, subscriptions, analytics.

### Name every effect

Pass a named function expression, never an anonymous arrow. This applies to new and edited code and to effects inside custom hooks. Name non-trivial cleanups too.

```tsx
useEffect(
  function pollServerForUpdates() {
    const intervalId = setInterval(poll, 5000)
    return function stopPollingServer() {
      clearInterval(intervalId)
    }
  },
  [serverId],
)
```

### What the name tells you

The name is a design review. If the honest name sounds like React bookkeeping, the code belongs in render or in an event handler. Details: [effects.md](references/effects.md).

- Needs "and" or "also": two concerns in one effect. Split it, one effect per name.
- `syncDerivedValue`, `updateStateFromState`, `setXBasedOnY`: derived state. Calculate it during render.
- `notifyParentOfChange`, `reportStateToParent`: the child drives parent state. Call the parent in the event handler, lift state up or make the component controlled.
- `resetFormOnSubmitFlag`: user intent routed through state. Handle it in the event handler.
- `persistOnClose`, `syncWhenClosed`, `saveDraftOnDismiss`: a side effect on an `isOpen` change. Do it in the dismiss handler ([effects.md §3](references/effects.md#3-event-specific-logic)).
- `connectTo…`, `subscribeTo…`, `initialize…`, `synchronize…`: an external system, so a real Effect. Keep it, with cleanup.

Other replacements: reset state on prop change with `key`; read an external store with `useSyncExternalStore`.

Strict Mode runs setup twice in dev. Guard one-time init with a module-level flag ([effects.md §6](references/effects.md#6-app-initialization)).

The Compiler can change when an effect re-runs. Fix the effect (deps, split, `useEffectEvent`); do not disable the Compiler.

### `useEffectEvent`

Use it when an effect must stay subscribed but reads the latest props or state. Example: [effects.md §7](references/effects.md#7-useeffectevent-for-non-reactive-effect-logic).

- Name it like an event: `onConnected`, `onTick`. Not `onMount` or `onUpdate`.
- Call it only from Effects or other Effect Events. Never call it during render or in event handlers, and never pass it as a prop.
- Leave it out of the dependency array. Never use it to hide a dependency that should re-run the Effect.

## `use()`

Pass the promise to `use()` without awaiting it first, so the child can stream with Suspense.

## References

- [effects.md](references/effects.md): read when writing or reviewing a `useEffect`.
- [event-handlers.md](references/event-handlers.md): read when a component forwards event handler props.
- [react-19-patterns.md](references/react-19-patterns.md): read when typing `ref` as a prop or migrating a codebase to React 19.
- [generic-components.md](examples/generic-components.md): read when writing generic components.
- [tanstack-router.md](references/tanstack-router.md): read when typing route hooks.
