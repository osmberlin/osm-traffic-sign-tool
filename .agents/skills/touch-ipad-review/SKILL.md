---
name: touch-ipad-review
description: >-
  Review React + Tailwind apps for iPad and touch: touch targets, hover failures, Safari quirks,
  app-like feel. Use for touch, iPad, tablet or mobile-app reviews, or when building a mobile version that should feel like an app.
user-invocable: true
---

# Touch & iPad review

Audit React + Tailwind apps for finger-first use on iPad and touch screens. Report only non-obvious gaps, not generic advice.

- Checklist: [tailwind-touch-checklist.md](references/tailwind-touch-checklist.md)
- Phone app feel: [ios-app-feel.md](references/ios-app-feel.md). Read it when building a mobile version, or when a review asks why an app feels like a website.

## FMC defaults (check on every review)

- `cursor-pointer` on every `<a>`, `<button>` and tappable custom control.
- `select-none` on buttons, icon buttons, tabs and chips, so iOS does not flash a text selection.
- Essential UI never depends on bare `hover:`. Limit hover to fine pointers: `[@media(hover:hover)_and_(pointer:fine)]:hover:…` or the project's variant.
- Menu and list rows show touch-over with `data-focus:` / `focus` (Headless UI) or `data-[highlighted]:` (Radix), not `hover:` alone.

## Workflow

1. Scan interactive UI: buttons, links, icon buttons, tabs, map controls, menus and listboxes, inline selectable sidebar rows, drag handles, form controls, `onClick` on non-buttons.
2. Walk the checklist. Sort lists into Bucket A (Headless UI / Radix) and Bucket B (custom `<button>` rows).
3. Think through iPad use: Split View widths, sticky hover, press-drag-release in menus and lists, double-tap zoom, keyboard over inputs, thumb reach.
4. Write the report below. Every finding has a location, the issue and a concrete Tailwind or React fix.

Group duplicates into one finding with sample files (e.g. "12 icon buttons below 44 px"). Do not list passing generic practices.

```bash
rg 'hover:' --glob '*.{tsx,jsx}'                                   # hover without fine-pointer guard
rg '<(button|a)[^>]*(size-[0-9]|h-[0-9]|w-[0-9])' --glob '*.tsx'   # small tap targets
rg 'onClick' --glob '*.tsx' | rg -v '<button|<a '                  # click handlers on non-buttons
rg '<(button|a) ' --glob '*.tsx' | rg -v 'cursor-pointer'          # missing cursor (heuristic)
rg 'MenuItem|ListboxOption|menuItemClasses' --glob '*.tsx'         # Bucket A rows
rg 'hover:bg' --glob '*Menu*.tsx' --glob '*Listbox*.tsx' --glob '*Dropdown*.tsx'
rg "hover:bg.*onClick|onClick.*hover:bg" --glob '*.tsx'            # Bucket B rows
```

## Severity

- Critical: broken on touch, a tap that cannot reach the control, hidden functionality, mis-tap risk in primary flows.
- Warning: usable but weak: sticky hover, targets slightly small, missing press feedback.
- Nice to have: consistency, thumb-zone polish.

## Report template

```markdown
# Touch / iPad review: [app or scope]

## Summary

[2–3 sentences: overall risk, top themes]

## Findings

### Critical

1. `path:line`: [issue]. Fix: [Tailwind classes or code change]

### Warning

### Nice to have

## FMC defaults

- [ ] `cursor-pointer` on links, buttons and tappable controls
- [ ] `select-none` on controls
- [ ] Hover limited to fine pointers
- [ ] Menu rows use the library's touch-over state
- [ ] Hover-only inline pickers (Bucket B) flagged

## Passed (non-obvious)

[Only items you checked and found correct. Keep it short.]
```

## External references

- [Apple HIG: Accessibility (44×44 pt targets)](https://developer.apple.com/design/human-interface-guidelines/accessibility)
- [Apple HIG: Designing for iPadOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-ipados)
- [WCAG 2.2: Target Size (2.5.8)](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)
