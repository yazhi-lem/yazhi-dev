# Console form

- **yc-input / yc-select / yc-textarea**: 52px, panel colour, a 2px control edge (3:1+), 20px radius; focus is Thiṇai's 3px cobalt ring. `--mono` for emails, keys and endpoints.
- Labels are bold and always visible; placeholders are examples. Errors set `aria-invalid`, ring the field in stop red and say what to do (`yc-error`).
- On/off settings are Thiṇai switches (`yz-switch`, `role="switch"`), with the state in words: "ஆம் · On".
- **yc-range**: the native range in the landscape's deep ink, its value in an `<output>`.
- **yc-otp**: six labelled digit fields; paste fills all six.
- Enter never submits while a Tamil input method is composing.
