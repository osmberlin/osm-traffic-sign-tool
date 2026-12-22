---
name: zustand-state-management
description: >-
  FMC conventions for Zustand: store files, custom-hook exports, atomic selectors, actions
  namespace. Use when adding or reviewing client global state or debugging re-renders and persist
  hydration. Not for server or URL state.
user-invocable: true
---

**LLM reference:** [llms.txt](https://zustand.docs.pmnd.rs/llms.txt) for the latest API. Fetch it for middleware (`persist`, `devtools`, `immer`), slices, reset, testing and SSR hydration.

**Model:** [Working with Zustand](https://tkdodo.eu/blog/working-with-zustand) (TkDodo). The rules below follow it.

## When to use Zustand

Use Zustand for small, synchronous client state shared across components: panels, map tools, wizard steps, client prefs that are not in the URL.

Use something else for:

- Server data: TanStack Query.
- Shareable state: router search params (Vite app without Router: skill `nuqs`). Never copy it into Zustand.
- Auth session: skill `tanstack-start-auth`.

Most app state is server or URL state. Add a store only for client-global state nothing else covers.

## Files and names

One store file per concern, next to the feature (e.g. `src/features/map/`). Use a shared `stores/` folder only for stores that are really shared.

```
map-filters-store.ts          # file: {domain}-store.ts
interface MapFiltersStore     # state type: {Domain}Store
const useMapFiltersStore      # create() hook: private, never exported
export useAppliedFilters      # one hook per slice: use{Slice}
export useMapFiltersActions   # actions hook: use{Domain}Actions
```

Never name the file `store.ts`, `state.ts`, `zustand.ts` or `useMapFiltersStore.ts`.

With `persist`, give each store a unique `name` that matches the file: `fmc-map-filters` for `map-filters-store.ts`. For `persist` under TanStack Start SSR, follow skill `tanstack-start-conventions` and the llms.txt section "SSR and Hydration".

## Store shape

```typescript
import { create } from 'zustand'

interface MapFiltersStore {
  applied: string[]
  actions: {
    addFilter: (filter: string) => void
    clearFilters: () => void
  }
}

// create<T>()(…) with double parentheses, also without middleware
const useMapFiltersStore = create<MapFiltersStore>()((set) => ({
  applied: [],
  actions: {
    addFilter: (filter) =>
      // return the previous state when nothing changes: no re-render
      set((state) =>
        state.applied.includes(filter) ? state : { applied: [...state.applied, filter] },
      ),
    clearFilters: () => set({ applied: [] }),
  },
}))

export const useAppliedFilters = () => useMapFiltersStore((state) => state.applied)

// actions never change, so destructuring is safe: const { addFilter } = useMapFiltersActions()
export const useMapFiltersActions = () => useMapFiltersStore((state) => state.actions)
```

## Rules

1. Export only custom hooks. Never call a store hook without a selector.
2. Each selector returns one primitive or stable reference. Prefer one atomic hook per slice over `useShallow`.
3. Keep `actions` in their own namespace, apart from state.
4. Name actions as events (`addFilter`, `closePanel`), not setters (`setApplied`). Business logic lives in the store.
5. Prefer many small stores to one app store. Combine them in a custom hook. Avoid the slices pattern.
6. Combine with Query in a custom hook: filters live in Zustand, the list lives in Query (`queryKey: ['todos', filters]`).

## Related skills

- App layout, SSR (Start): `tanstack-start-conventions`
- URL search (Router): `tanstack-router-conventions`
- URL query state without Router: `nuqs`
