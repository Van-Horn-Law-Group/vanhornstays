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
