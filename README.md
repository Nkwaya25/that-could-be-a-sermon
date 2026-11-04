# That Could be a Sermon

A faith party game. Pull a random prompt, prep for 1 minute, preach for 2. Works for any group size, with no accounts, no server and no tracking.

## Files

| File | What it does |
|---|---|
| `index.html` | The page structure and the About text |
| `styles.css` | Colours, fonts and layout |
| `app.js` | Timer, prompt deck, share and suggest links. Settings are in `CONFIG` at the top |
| `prompts.js` | **The prompt list. This is the file you edit most** |
| `favicon.svg` | Browser tab icon |

Plain HTML, CSS and JavaScript. No build step, no frameworks, nothing to install.

## Run it locally

Double-click `index.html`. That's it.

## Add prompts

1. Open `prompts.js` (on github.com: open the file, click the pencil icon).
2. Paste new lines into `phrases`, `words` or `topics`, one per line, in quotes, ending with a comma:
   ```js
   "Waiting on the runway",
   ```
3. Commit. If the site is connected to Cloudflare Pages, it updates in under a minute.

Duplicates are skipped automatically.

## First-time settings (in `app.js`)

```js
siteUrl: "https://yourdomain.com/",      // so shared links point to your domain
suggestEmail: "hello@yourdomain.com",    // where "Suggest a prompt" emails go
```

Until `suggestEmail` is set, the link shows "Suggestions open soon".

Free option for the email: Cloudflare Email Routing can forward `hello@yourdomain.com` to your personal inbox.

## Put it online

1. **GitHub:** create a repo and upload these files (or push from Claude Code).
2. **Cloudflare Pages:** Workers & Pages → Create → Pages → Connect to Git → pick the repo.
   - Framework preset: None
   - Build command: leave empty
   - Build output directory: `/`
3. **Domain (Namecheap):** in Cloudflare, add your domain as a site (free plan). Cloudflare gives you two nameservers. In Namecheap → Domain List → Manage → Nameservers → Custom DNS, paste them in. Then in your Pages project → Custom domains → add the domain.
4. Set `siteUrl` in `app.js` to the new domain and commit.

Namecheap is only needed for the domain. Their hosting is not needed.

Note: Cloudflare can be slow or blocked in mainland China without a VPN. Test the live site from there before relying on it.

## Share links

`yourdomain.com/#p-waiting-on-the-runway` opens the game on that prompt. The slug is the prompt in lowercase with spaces as hyphens.
