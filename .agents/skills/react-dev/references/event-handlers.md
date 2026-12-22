# Event handler TypeScript

Docs: [Using TypeScript — DOM events](https://react.dev/learn/typescript.md#typing-dom-events)

Type events with the specific element so `currentTarget` is typed. Read `currentTarget`, not `target`, for the element that owns the handler.

```typescript
function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
  e.preventDefault()
  const data = new FormData(e.currentTarget)
}
```

## Forwarding a handler prop

Use the `*EventHandler<T>` types:

```typescript
type ToolbarButtonProps = {
  onSelect?: React.MouseEventHandler<HTMLButtonElement>
} & React.ComponentPropsWithoutRef<'button'>
```
