# Small change form · The player form asks for a numeric keypad and capitalises names

- **Date:** 2026-12-02
- **Branch:** `fix/player-form-keyboards`
- **Approved by:** Fernando, 2026-12-02 (chat)

## What

In the player form (new player, new player from a match, edit player):

- the shirt number field opens the numeric keypad instead of the full keyboard;
- the name field capitalises the first letter of every word, so after a space the next letter is already a capital («Juan Pérez» without touching Shift).

## Why

Found by Fernando on 2026-12-02 testing on an iPad: typing the number and a surname needs the coach to switch keyboards and press Shift by hand, which slows down creating a squad.

## How

- `src/ui/player-form.tsx`: the number `TextInput` gets `keyboardType="number-pad"` (the same value the score fields already use) and the name `TextInput` gets `autoCapitalize="words"`. Both props are native keyboard hints; nothing is computed in the code and nothing is rewritten in the text.
- `autoCapitalize="words"` is only a suggestion of the keyboard: the coach can still type a lower-case letter (for example «de la Torre») by pressing Shift, and what is saved is exactly what was typed. The number keypad still lets «00» be typed.
- Not touched: team and match name fields (not asked; can follow if wanted), `src/domain/`, `es.json`, dependencies, validation, the spec.

## Why it is small

It changes no specified behaviour (RF-016 keeps the same limits and validation; the number still goes through the same check) and does not touch `src/domain/`. Only two keyboard hints in one component.

## Tests

In `tests/app/new-player.form.test.tsx`: the number field has `keyboardType` `"number-pad"` and the name field has `autoCapitalize` `"words"` (both fail before the change). One more check that a number typed through the keypad, such as "00", is still saved as before (the existing E-021 test covers it). Jest cannot show the real keyboard, so the real proof is on the iPad: the keypad appears on the number field and each word of the name starts with a capital. **Not covered:** Android keyboards (Gboard honours both hints, but I will not claim it without a check).
