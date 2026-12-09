# srabon-admin

The private admin panel for Studio Srabon, served at **admin.studiosrabon.com**. It's built with Vue 3 + Vite and talks only to `srabon-api`.

## Run it on the PC (works offline)

Quickest: double-click `websites\start-sites.bat`, tick **Admin panel** (the API comes with it) and press Start. Or by hand:

1. **Start the API:**
   ```
   cd "F:\My Codebase\whoami\websites\srabon-api"
   .venv\Scripts\python manage.py runserver
   ```
2. **Start the panel** in a second terminal:
   ```
   cd "F:\My Codebase\whoami\websites\srabon-admin"
   npm run dev            # http://localhost:5173
   ```
3. **Log in** as `shaon`, with the password from `DEV_STAFF_PASSWORD` in `srabon-api\.env`.
   - First time only: `python manage.py seed_dev` in srabon-api creates this login and some demo briefs.

Emails print in the API's terminal instead of being sent, because there's no `EMAIL_HOST` locally.

## Sections

- **Today:** new briefs, briefs waiting on the client, and this week's count; gallery entries to review, proposals and live auctions; store payments to check, orders to ship, orders awaiting payment
- **Briefs:** filter, search (press `/`), read, set status and notes
  - Reply with Accept, Ask or Decline: the template fills in, you edit it, then send.
  - Sending takes two clicks, or Ctrl + Enter twice.
- **Gallery:**
  - Exhibitions: details, dates, cover and music; approve proposals; review entries (accept, not selected, places, private notes); invite judges; the marks sheet; pick the top three; publish results (emails every entrant)
  - Auctions: prices (locked once people bid), times, approve proposals, add minutes, end now, cancel, the bid log with IPs
  - Artworks: upload (shown whole, never cropped), the collection and its order
  - Deleting a show or lot hides it and can be undone (Deleted tab)
- **Store:**
  - Orders: tabs for "Says paid" (check your account, then Mark paid), "To ship" (add tracking, Mark shipped), and the rest; cancel with a reason (stock goes back), mark refunded (ends download links)
  - Products: kind, prices in dollars and taka, stock, the work's details or the download file (kept out of public reach), add-ons, pictures (first = cover), publish
  - Store settings: taking orders on or off, shipping prices, days to pay, download link limits, ways to pay (instructions with `{total}` and `{number}`), categories
  - The nav badges count payments to check plus orders to ship, and products low or sold out
- **Content:** news posts, FAQ, and site settings (booking switch, banner, contact)
- **Email:** templates (with a preview) and a log of every sent email
- **System:** the audit log, and a link to Django admin

## Build and deploy (later)

`npm run build` writes `dist/` for GitHub Pages and copies `index.html` to `404.html`, so links like `/briefs/12` work. The production API address is in `.env.production`.
