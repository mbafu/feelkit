# error-shake

The field that is wrong gets a push and swings home.

**Use it for:** a wrong password, code or field, after the person has sent it.

| When | What moves | Values | Haptic |
|---|---|---|---|
| Trigger changes | Pushed sideways, swings home | `kick.shake`, `spring.shake` | `error` |
| Triggered again part way | Starts again from where it is | Same | `error` |

## SwiftUI

```swift
TextField("Email", text: $email)
    .errorShake(trigger: failures)
if failures > 0 { Text("That email has no ending") }
```

## React Native

```tsx
<ErrorShake trigger={failures}>
  <TextInput value={email} onChangeText={setEmail} />
</ErrorShake>
{failures > 0 && <Text>That email has no ending</Text>}
```

## Reduce Motion

Nothing shakes. The field dips in opacity once. The haptic stays, and your words do the explaining.

## Do not

- Shake without saying what is wrong in words.
- Shake while someone is still typing.
- Shake the whole screen.
