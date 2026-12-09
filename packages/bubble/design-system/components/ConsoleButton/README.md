# Console button

Thiṇai's gadget buttons: pill, rounded 800 labels, a 5px ledge that presses down.

- **Green go** (`yz-btn--tn-go`): the one step the screen exists for: Run, Create API key, Sign in, Continue. One per view.
- **Red stop** (`yz-btn--tn-stop`): no, cancel, stop a streaming run. In a pair, stop is always on the left and go on the right (`yz-pair`).
- **Soft** (`yz-btn--soft`): every other action: Explore services, Copy, Check again.
- Console sizes: `--small` is 48px (toolbars, page actions); `--xs` is 40px with a 3px ledge (table rows, code Copy); the default 56px stays for sign in and the confirm pair. Icon-only buttons carry `aria-label`.
- Destructive steps (revoke, remove) never act from a row: the row's button opens the confirm gate, where the red and green pair decides.
- `yc-link`: ink text with a 2px underline in the landscape's deep ink, for "View all" moves.
