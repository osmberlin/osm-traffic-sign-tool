# Tailwind touch & iPad checklist

Non-obvious checks for React + Tailwind reviews. Phone app shells: [ios-app-feel.md](ios-app-feel.md).

## 1. Hit area

- Tap targets are at least 44×44 CSS px (Apple HIG, WCAG 2.5.8): `min-h-11 min-w-11` or `size-11`.
- A small icon sits inside a full-size button: `inline-flex items-center justify-center min-h-11 min-w-11`. Do not shrink the `<button>` to the icon's `size-5`.
- To grow the hit area without moving layout: `-m-2 p-2` on icon-only controls.
- Leave 8–12 px between neighbouring targets (`gap-3`).

## 2. FMC interaction classes

```html
<!-- every link, button and custom tappable -->
<button
  class="active:bg-muted cursor-pointer touch-manipulation select-none [-webkit-tap-highlight-color:transparent]"
></button>
```

- `cursor-pointer`: desktop hand cursor on `<a>`, `<button>` and custom tappables.
- `select-none`: no iOS text-selection flash on buttons, tabs, segmented controls and map chrome.
- `touch-manipulation`: no double-tap zoom on controls, sliders and map overlays.
- `[-webkit-tap-highlight-color:transparent]`: optional; removes the grey tap flash.
- `active:` state: pressed feedback, because hover is unreliable on iPad.

## 3. Hover that breaks on iPad

iPad Safari keeps `:hover` until the user taps elsewhere. Never put essential UI behind hover alone.

- `hover:` reveals a menu, actions or toolbar: open it on tap (`aria-expanded`), or show it always on a coarse pointer.
- `group-hover:` shows edit or delete icons: use a visible row action button.
- `hover:bg-*` as the only press feedback: add `active:` and limit the hover to fine pointers.

Fine-pointer-only hover:

```html
<button class="active:bg-muted [@media(hover:hover)_and_(pointer:fine)]:hover:bg-muted/80"></button>
```

When used often, add a shared variant to `tailwind.css` and write `hover-fine:bg-muted`:

```css
@custom-variant hover-fine {
  @media (hover: hover) and (pointer: fine) {
    &:hover {
      @slot;
    }
  }
}
```

## 3b. Touch-over highlight (press, drag, release)

On iPad, users keep a finger down, slide across items and release to choose. CSS `:hover` does not follow the finger. Sort lists into two buckets:

- **Bucket A, library menus** (Headless UI `Menu` / `Listbox`, Radix `DropdownMenu` / `Select`): touch-over works if rows use the library's active-item state, not `hover:`.
- **Bucket B, custom inline rows** (sidebar `<button onClick>` lists, dataset pickers): CSS alone cannot do it. It needs a `Listbox`, a shared row with a pointer hook, or `pointermove` handling.

### Bucket A: Headless UI

Headless UI tracks the pointer while open but ignores `data-hover` on touch. Style the active row with `focus` or `data-focus:`:

```tsx
<MenuItem>
  {({ focus }) => <button className={clsx('select-none cursor-pointer', focus && 'bg-yellow-50')}>…</button>}
</MenuItem>

<MenuItem className="data-focus:bg-gray-100 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-gray-50">…</MenuItem>
```

### Bucket A: Radix / shadcn

Radix sets `data-highlighted` on the row under the finger:

```html
class="select-none cursor-pointer data-[highlighted]:bg-accent
data-[highlighted]:text-accent-foreground"
```

### Bucket B: custom inline rows

Rows like `selected ? 'bg-yellow-400' : 'hover:bg-yellow-50'` show no preview while dragging. Only the tapped row fires `onClick`. Use Headless UI or Radix for open menus. For inline rows, flag hover-only rows and suggest a shared row primitive or a pointer-move hook.

A custom menu without a library:

1. `pointerdown` on the list: remember the active index.
2. `pointermove`: `elementFromPoint(x, y)`, then update the highlight.
3. `pointerup` / `pointercancel`: `onSelect(highlighted row)`, close if needed.
4. Set `touch-action: none` on the panel (or use pointer capture) so the page does not scroll.

### Red flags

- `hover:bg-*` only on menu or list rows: no drag highlight, and the wrong row stays highlighted.
- Headless UI item with `data-hover:` but no `data-focus:` / `focus`.
- `onClick` per row with no pointer-move handling: tap works, sweep-select does not.
- `pointer-events-none` on row content: breaks hit-testing under the finger.
- Menu closes on `pointerdown`: the release never reaches the row.

## 4. iPad layout and Split View

- Do not treat a breakpoint as "iPad" (e.g. `lg:`). Split View and Slide Over change the width continuously. Use fluid `flex` / `grid` with `min-w-0` and `flex-1`.
- Test at 320–400 px width. The window can shrink to a phone-width column.
- Put primary actions within thumb reach: `fixed bottom-0 inset-x-0 pb-[env(safe-area-inset-bottom)]`. Side navigation is fine in iPad landscape.
- Use `min-h-dvh`, not `min-h-screen`, for sheets and full pages.
- Pad fixed footers and map chrome with `env(safe-area-inset-bottom)` (or the project's `pb-safe` plugin).

## 4b. Full-screen map pages (iOS viewport lock)

A full-page map with floating navigation and no page scroll needs four things together: the viewport meta, a measured height, a document that cannot scroll, and floating chrome that respects safe areas.

- **Gray strip below the map (iOS Safari).** `h-screen` / `100vh` is the large viewport, taller than the visible area. Lock to a measured height; use `100dvh` only as a fallback.
- **Map height never matches the viewport (Chrome and Firefox on iOS).** They lack the viewport-inset APIs that `svh`/`dvh` need ([WebKit bug 242758](https://bugs.webkit.org/show_bug.cgi?id=242758)). Measure `window.innerHeight` into `--app-height` and size to `var(--app-height,100dvh)`.
- **Floating header or URL bar scrolls away (Chrome iOS).** The document is taller than the viewport. Add `overflow-hidden overscroll-none` to `body` and the wrapper.
- **Buttons under the notch or home indicator.** Without `viewport-fit=cover`, every `env(safe-area-inset-*)` is `0`. Add it to the viewport meta and pad floating chrome with the insets.

Read `window.innerHeight`, not `visualViewport.height`. The latter shrinks when the keyboard opens, so the map would jump on input focus.

```tsx
// 1. viewport meta: unlocks env(safe-area-inset-*)
{ name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' }
```

```ts
// 2. hook, enabled only on full-bleed routes: publish the visible height
const update = () => root.style.setProperty('--app-height', `${window.innerHeight}px`)
window.addEventListener('resize', update)
window.addEventListener('orientationchange', update)
window.visualViewport?.addEventListener('resize', update) // trigger only; still read innerHeight
```

```tsx
// 3. lock body and wrapper to the measured height (100dvh = fallback before hydration)
<body className={twMerge('flex w-full …',
  isFullBleed ? 'h-(--app-height,100dvh) overflow-hidden overscroll-none' : 'min-h-dvh')}>
  <div className={isFullBleed ? 'h-(--app-height,100dvh)' : 'min-h-dvh'}>
// the map page itself: h-[var(--app-height,100dvh)] overflow-hidden overscroll-none
```

```tsx
// 4. floating chrome keeps clear of the insets.
//    Write calc() in arbitrary values without spaces; Tailwind adds the spaces around `+` and `-` itself.
<div className="… p-2 pt-[calc(env(safe-area-inset-top)+0.5rem)]">…top header…</div>
<div className="… fixed bottom-[calc(env(safe-area-inset-bottom)+1rem)]">…bottom controls…</div>
```

Audit: flag `h-screen`, `min-h-screen`, `100vh` or `h-dvh` on any full-page map route. Confirm all four steps above (meta, measured height, locked document, safe-area chrome), including that the document itself (not only an inner div) is height-locked.

## 5. Scroll, zoom, keyboard

- Inputs, selects and textareas use at least `text-base` (16 px). Smaller text makes iOS zoom on focus.
- Modal and drawer bodies use `overscroll-contain`. Use `overscroll-none` on `body` or the overlay when the page rubber-bands behind a panel.
- The keyboard can cover the focused field: use a scrollable form container and `scroll-mb-*`. Pad `fixed` footers that sit over inputs.
- The map container sets `touch-action` (`touch-manipulation` or `touch-none`) as the map library documents.

## 6. Custom tap targets

- `pointer-events-none` on a parent blocks taps on its children. Check overlays and wrappers that only look disabled.
- Checkbox and radio: tap the whole label. `flex items-center gap-3 min-h-11 cursor-pointer select-none` on the `<label>`.
- Drag handle: a separate handle with `min-h-11`, not a 2 px divider.
- `<div onClick>` without semantics: use `<button type="button">` or `<a href>`. Otherwise add `role="button"`, `tabIndex={0}` and `onKeyDown`.
- `disabled` controls: `disabled:pointer-events-none disabled:opacity-50`.

## 7. Maps and canvases

See skill `react-map-gl`. Additionally:

- Map controls: `min-h-11 min-w-11 touch-manipulation select-none cursor-pointer`.
- Popups and tooltips open on tap and close on an outside tap, not on `mouseenter` only.
- Avoid nested scroll areas over the map without `overscroll-contain`.

## 8. Accessibility on touch

- Icon-only buttons need an `aria-label` and still a `min-h-11 min-w-11` hit area.
- Keep `focus-visible:ring-*` for trackpad and keyboard users on iPad.
- Tap animations use `motion-reduce:transition-none`.

## Severity

- Critical: primary CTA under 44 px; a menu that opens only on hover.
- Warning: hover-only highlight in an open menu or a primary inline picker (filters, layer switcher, dataset sidebar); sticky hover that changes layout or hides actions; missing `select-none` / `cursor-pointer`; any 4b symptom on the primary map page.
- Nice to have: hover-only rows in rare or admin lists; thumb zone, `dvh` and safe-area polish elsewhere.
