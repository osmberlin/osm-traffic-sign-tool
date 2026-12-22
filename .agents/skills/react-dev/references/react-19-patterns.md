# React 19: TypeScript notes

## ref as prop

Use `ref` as a normal prop in new components, not `forwardRef`:

```typescript
type ButtonProps = {
  ref?: React.Ref<HTMLButtonElement>
} & React.ComponentPropsWithoutRef<'button'>

function Button({ ref, children, ...props }: ButtonProps) {
  return <button ref={ref} {...props}>{children}</button>
}
```

## use()

Pass the promise unawaited, so the child can stream with Suspense:

```typescript
function Profile({ userPromise }: { userPromise: Promise<User> }) {
  const user = use(userPromise)
  return <div>{user.name}</div>
}
```

## Migration checklist (legacy codebases)

- [ ] Replace `forwardRef` with the `ref` prop.
- [ ] Replace `useFormState` / `useActionState` with TanStack Form.
- [ ] Upgrade `@types/react` to 19.x.
- [ ] Enable React Compiler and the Oxlint native `react/*` Compiler rules.
