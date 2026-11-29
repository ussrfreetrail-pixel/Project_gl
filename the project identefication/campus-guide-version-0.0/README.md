# Campus Guide (HTML, CSS and Bootstrap only)

No JavaScript. Every page has its own stylesheet next to it (`login.html` + `login.css`).

## Run it
Unzip, then open `index.html` in an up-to-date browser. The Bootstrap 5.3.2 stylesheet
loads from the jsDelivr CDN, so an internet connection is needed.

## Pages
index (welcome), login, register, home, schedule, map, resources, attendance, points,
notifications, profile, edit-profile, settings, mark-absence

## Editing styles
Each CSS file is complete for its own page. Shared rules (colors, buttons, menu) are
repeated, so a change to the design, such as `--cg-navy`, must be made in every file that has it.

## How it works without JavaScript
- Menu and pop-up forms: the HTML `popover` attribute
- Week switch, filters, votes, switches, session cards: radio buttons / checkboxes and CSS `:has()`
- Map building selection and the Points tabs: links and CSS `:target`
- Form checks: built-in HTML validation (`required`, `pattern`)

These need a recent browser (roughly 2024 or newer).

## What does not work without JavaScript or a server
- Nothing is saved: choices reset when the page is reloaded or left.
- Adding an attendance entry or a resource does not add it to the list.
- Votes change the number shown but do not re-sort the list.
- The map has no typed search (a pick list replaces it) and no mouse dragging
  (use 1x / 2x / 3x, then scroll or swipe).
- Copy opens the code so it can be selected and copied by hand.
- Absence dates do not filter the sessions, and the end date is not compared with the start date.
- The attendance date is not pre-filled with today.
- "Hide me from the board" does not change the Points page.
- The language switch does not translate text. The notification empty state shows only
  when the list in `notifications.html` is empty.

## Sample content to replace
Placeholders ([Name], [team email], ...), the map drawing, rooms for buildings other than 3,
the Week B timetable, TD/TP groups and the second specialty.
Login accepts any valid-looking email with any password. Form fields have no `name`
attributes, so typed data never appears in the address bar. A server will need those names
added and forms switched to `method="post"`.
