# KAMI poster store

This folder is your whole store. It has the pages, your poster pictures and the prices. It also has the code that will take payments and send orders to the printer once you go live.

## Open it in Claude Code

1. Unzip `kami-store.zip`. On a Mac, double-click it. On Windows, right-click it and choose **Extract All**. You'll get a folder called `kami-store`. Move it somewhere easy to find, like Documents.
2. Open the Claude desktop app and click the **Code** tab.
3. Under the message box, choose **Local**. Then click the folder button next to it and pick the `kami-store` folder.
4. Type **Show me the site** and press Enter. Claude starts a preview and opens the store in its browser panel.

To see the newest design, the black-and-white ink site, type **Show me the new site**.

The preview needs Python, which most Macs already have. If Claude says it's missing, ask Claude to help you install it.

## Ask for changes in your own words

For example:

- "Make the big headline say 'Train your mind'"
- "Add a new poster. The picture is stay-hungry.png in my Downloads, and the quote is …"
- "Swap the Feel It picture for my original file"
- "Write my About section from these notes: …"

Claude reads `CLAUDE.md` first, so it already knows how the store is built and what to leave alone.

## Good to know

- Nothing you do here puts the store online. It stays private until you decide to go live.
- Never paste your Stripe or Gelato secret keys into the chat or into a file. They go into Vercel's settings when you go live.
- Changes you make on your computer stay on your computer. To bring them back to the project, zip the folder and upload it there. You can also connect GitHub so both places share one copy.
- The Buy button won't take payments in the preview. That needs Stripe, which you'll set up when you go live.

## What's inside

| Folder or file | What it is |
| --- | --- |
| `public/` | The website itself: pages, pictures, styles, and `products.json`, which lists every poster with its title, quote and price |
| `api/` | The checkout with Stripe and the code that sends paid orders to Gelato. Runs on Vercel |
| `build_html.py` | Makes the pages from one template |
| `tools/` | Helpers for the preview, adding a poster, share pictures and automatic checks |
| `CLAUDE.md` | Notes for Claude about how everything fits together |
