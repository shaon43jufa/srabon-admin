# srabon-admin

The private admin panel for Studio Srabon, served at **admin.studiosrabon.com**. It's built with Vue 3 + Vite and talks only to `srabon-api`.

## Run it on the PC (works offline)

1. **Start the API:**
   ```
   cd "F:\My Codebase\whoami\srabon-api"
   .venv\Scripts\python manage.py runserver
   ```
2. **Start the panel** in a second terminal:
   ```
   cd "F:\My Codebase\whoami\srabon-admin"
   npm run dev            # http://localhost:5173
   ```
3. **Log in** as `shaon`, with the password from `DEV_STAFF_PASSWORD` in `srabon-api\.env`.
   - First time only: `python manage.py seed_dev` in srabon-api creates this login and some demo briefs.

Emails print in the API's terminal instead of being sent, because there's no `EMAIL_HOST` locally.

## Sections

- **Today:** new briefs, briefs waiting on the client, and this week's count; gallery entries to review, proposals and live auctions
- **Briefs:** filter, search (press `/`), read, set status and notes
  - Reply with Accept, Ask or Decline: the template fills in, you edit it, then send.
  - Sending takes two clicks, or Ctrl + Enter twice.
- **Gallery:**
  - Exhibitions: details, dates, cover and music; approve proposals; review entries (accept, not selected, places, private notes); invite judges; the marks sheet; pick the top three; publish results (emails every entrant)
  - Auctions: prices (locked once people bid), times, approve proposals, add minutes, end now, cancel, the bid log with IPs
  - Artworks: upload (shown whole, never cropped), the collection and its order
  - Deleting a show or lot hides it and can be undone (Deleted tab)
- **Content:** news posts, FAQ, and site settings (booking switch, banner, contact)
- **Email:** templates (with a preview) and a log of every sent email
- **System:** the audit log, and a link to Django admin

## Build and deploy (later)

`npm run build` writes `dist/` for GitHub Pages and copies `index.html` to `404.html`, so links like `/briefs/12` work. The production API address is in `.env.production`.
