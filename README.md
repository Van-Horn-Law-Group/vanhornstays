# vanhornstays.com

Everything the site serves lives in `site/`, exactly as it is published. Edit a file there and push to `main`; the
"Deploy site" workflow copies `site/` to GitHub Pages in about a minute. Check the live page before calling a change done.

- `site/index.html`, `site/stays/*/`, `site/fort-lauderdale/`, `site/pittsburgh/`, `site/contact/`: public pages
- `site/family/`: password-gated family booking pages (`assets/family.js`)
- `site/assets/main.js`: menu, gallery, the availability calendars and the book-direct form
- `site/img/`: photos

The calendars and the contact form talk to the "Van Horn Stays Sync" Apps Script web app (cvhlaw@gmail.com).
Its code is not kept here on purpose: this repository is public, and the script holds property addresses, entry
instructions and the family-page key. Its history lives in the Apps Script project's versions.

## Direct rates and stay rules (`site/rates.json`)

- **Colee Hammock Canal Home is priced night by night**: `nightly` holds the direct price for every night, 10% under
  Airbnb's own price and never below $160. Refresh it from the Airbnb host calendar: save each month's prices to a text
  file (format at the top of `tools/direct_rates.py`), run `python3 -I tools/direct_rates.py prices.txt YYYY-MM-DD`,
  commit and push. Do not go back to a flat season price from one sample stay: on 12/21/2026 that had late January at
  $170 a night while Airbnb was asking $385. `rate` is only the fallback for a night with no `nightly` price.
- The three Evolve homes keep season rates in `rate`.
- `stay` applies to all four homes on public direct stays: two-night minimum, 10% off 7+ nights, 15% off 28+ nights.
  Family quotes do not use it.
- Cancellation for direct stays: full refund 14+ days before check-in, half 7 to 13 days, none inside 7 days. The wording
  is on each home's page (`#policy`), the contact page and in the instant-quote email (Apps Script).
- City registration VR-22060075 covers both Fort Lauderdale homes (expires 2027).
