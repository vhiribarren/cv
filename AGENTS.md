# CV: instructions for agents

Static CV in English and French, published from `docs/`. It must work as a web
page, on paper and as a PDF.

## Keep it simple

- Plain HTML, CSS and JavaScript: no framework, build step or dependency.
- Everything must stay easy to read and edit by hand. Prefer the smallest change.
- CSS classes follow BEM: `block__element--modifier` (`timeline__sub-item`,
  `content-card--merge-down`). Prefixes: `is-` for states, `u-` for utilities,
  `js-` for JavaScript hooks.
- CSS variables are named by role (`--space-between-cards`), not by size
  (`--space-md`). Two roles keep two variables, even with the same value.

## Content

- Make every content change in both `docs/en/` and `docs/fr/`.
- Never invent facts, figures or skills: ask.
- Never write the email or phone number in clear: use `scripts/obfuscate.py`.

## Layout

- The CV is exactly 4 A4 pages of fixed height. Text that is too long runs over
  the footer without any error.
- After any change to text or CSS, check that each page still ends above its
  footer, in both languages. If it does not fit, shorten the text; do not shrink
  the font or spacing.
- On mobile (900px and below), blocks become separate cards. Check that the gaps
  between cards and titles are the same everywhere, including between sections
  and between former pages, and that nothing scrolls sideways. The only
  exception is a card split over two pages (`content-card--merge-down` / `-up`).
- Use the existing spacing variables (`--space-between-cards`) instead of new
  fixed values.
- "Details" panels are not printed: key facts must be on the page itself.

## Check before finishing

- Chrome, Firefox and Safari: on screen, and printed or saved as PDF.
- Mobile width, dark mode, and embedded in an iframe (see README).
- Say which browsers were really tested, and which were not.
