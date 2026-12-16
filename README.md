# Comms toolkit

Communication tools for councils and local groups, for people with no design or technical background.

The main page (`/`) lists the tools.

**Wrapped** (`/wrapped/`): someone types in what they achieved this year, adds photos if they have them, picks colours, and gets a scroll-through year in review beside the form. They ask for changes in their own words, then share it.

**Event invites** (`/invites/`): someone describes their event in one box, adds pictures or asks for a graphic, and gets a designed poster or post. The AI works out the date, time and place from what they wrote. "Use my exact wording" puts their words on the invite as typed, and points out anything the AI added or missed. Once it's made, they can drag, resize, retype and restyle each part on the preview without the AI. Sharing gives them a web page with an add-to-calendar button, and a picture to print.

## Run it on your computer

```bash
npm install
cp .dev.vars.example .dev.vars    # then fill in both values
npm run dev
```

- `APP_PASSWORD`: anyone using the tool needs it (any username). Finished pages are public and don't.
- `OPENROUTER_API_KEY`: from [openrouter.ai/keys](https://openrouter.ai/keys). The model is set in `wrangler.toml`.

`npm test` checks the rules that stop a bad AI answer reaching a page.

## Put it online (Cloudflare)

```bash
npm run deploy                              # creates the storage the first time
npx wrangler secret put APP_PASSWORD
npx wrangler secret put OPENROUTER_API_KEY
```

Set one domain for the whole tool in `wrangler.toml`. Do this before people print posters, because the address is in the QR code. Each group's page gets its own readable address under it automatically, so nobody else ever sets up a domain.

## How it works

The AI never writes web pages. It fills in a small set of data (a "spec"), and our own code draws it.

| File | What it does |
| --- | --- |
| `src/spec.js` | The scene library, the AI's instructions, and checks on its answers |
| `src/worker.js` | Password, photos, calling the AI, share links |
| `public/engine/` | Draws a spec. Scene artwork and motion started in the Barnet Labour Wrapped |
| `public/wrapped/` | The form, preview, change box and sharing |
| `src/invite.js` | Invites: the AI's instructions, checks on dates and prices, the web page and calendar file |
| `public/invites/` | The invite form and the drawing code (`render.js`) |
| `public/shared/` | What both tools use: style, photos, colour schemes |

- **Custom pictures:** the AI can draw SVGs. They are only shown as images, where browsers run no scripts.
- **Visual tweaks:** for anything without a setting ("make the name bigger"), the AI adds styles to that one Wrapped. The page's security policy stops styles loading anything from elsewhere.
- **Made-up numbers:** any figure on the page that the person didn't type is flagged to them.
- **Colours** are adjusted so text stays readable, whatever is picked.

To add a scene: describe it in `TYPES` in `src/spec.js`, and draw it in `SCENES` in `public/engine/wrapped.js`.
The **imprint** box on each tool is small print for the bottom of everything made here. It is kept in the browser and added by `public/shared/ui.js`, never by the AI. A new tool must show it on everything it produces.

To add a tool: give it a folder in `public/`, and a card in `public/index.html`.

## Known limits

- Drafts are saved in the browser they were made in, one at a time. Only that browser can update or take down its page.
- Everyone shares one password.
- Taking a page down removes the page, but not its photos: someone who saved a photo's direct address could still open it.
- Photos and text are sent to OpenRouter and the AI model's provider. Councils may need to check this with whoever handles data protection.
