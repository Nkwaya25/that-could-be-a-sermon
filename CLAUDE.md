# Notes for Claude Code

- Static site: plain HTML, CSS, vanilla JS. No build step, no frameworks, no npm. Keep it that way unless the owner asks.
- `prompts.js` sets `window.PROMPTS = { phrases, words, topics }`. It is loaded with a script tag (not fetch) so the page also works when opened from disk.
- Settings (timer lengths, `siteUrl`, `suggestEmail`) live in `CONFIG` at the top of `app.js`.
- Design: dark, minimal, friendly. Colour tokens are in `:root` in `styles.css`. Phase colours: neutral (idle), navy (prep), amber (preach/done), driven by `body[data-phase]`.
- Game flow: idle (reroll allowed) → prep (counts up, 60s) → preach (counts down, 120s) → done (soft chime, "Next prompt"). The prompt stays on screen throughout.
- The owner wants a simple, uncluttered page. Do not add features that weren't asked for. Ask before adding anything new to the main screen.
- When adding prompts: keep the style (mostly everyday lines like "Got the charger but didn't plug the phone"), avoid duplicates, one per line.
- Writing style for any UI text: short, warm, no em dashes.
- To check changes: open `index.html` in a browser.
