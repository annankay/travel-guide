# Accra Guide

A phone-friendly website that suggests fun places in Accra, and somewhere to
stay. It asks six questions, then shows a short list. Visitors can swap a place
for another match, and share their list with a link.

## Run the site

You need Node.js 22.12 or newer. Open PowerShell and run these one at a time.

1. Go to the project folder:
   `cd C:\Users\Ayensu\accra-guide`
2. Only the first time, or after moving to another computer:
   `npm install`
3. Start the site:
   `npm run dev`
4. Open http://localhost:3000 in your browser.
5. To stop it, click the PowerShell window and press Ctrl + C.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Runs the site on your computer |
| `npm test` | Checks that the selection rules still work |
| `npm run check-places` | Checks `data/places.csv` and explains any mistakes |
| `npm run setup` | Connects Supabase and sets the private page's password |
| `npm run import-places` | Copies places from `data/places.csv` into Supabase |
| `npm run backup-places` | Saves a copy of every place in the `backups` folder |
| `npm run hide-samples` | Hides every sample place in Supabase |
| `npm run ready` | Lists what is left to do before the site goes online |
| `npm run typecheck` | Looks for coding mistakes |

## Set up Supabase

Until you do this, the site reads `data/places.csv` and the private page is off.

1. Create a free account and a new project at https://supabase.com. Choose
   the region **West Europe (London)**, where the site itself will run.
2. In the project, open **SQL Editor**, start a new query, paste in everything from
   `supabase/setup.sql`, and choose **Run**.
3. In **Settings > API Keys**, find the **secret key**, which starts with
   `sb_secret_`. Create one if there isn't one. The **Project URL** is in the
   project's **Connect** window.
4. Run `npm run setup` and paste in the URL and the key. Then choose a password of at
   least 12 characters for the private page.
5. Run `npm run import-places`.
6. Stop the site if it is running, and start it again with `npm run dev`.

The secret key can read and change everything in the project. Never send it to
anyone or put it in the code. It is kept in `.env.local`, a private file. If it ever
leaks, create a new one in Supabase, delete the old one and run `npm run setup`.

**Forgot the password?** Run `npm run new-password` and type a new one twice. Restart
the site afterwards.

**To go back to the CSV file,** delete the two `SUPABASE_` lines from `.env.local`.

### The free plan

- Supabase pauses a free project after a week with no activity. Open it in the
  Supabase dashboard to start it again.
- It has no automatic backups. Run `npm run backup-places` after making changes,
  and keep a copy of the file somewhere else too.

## Put the site online

Follow [docs/go-online.md](docs/go-online.md). It covers costs, publishing, checking the
site on your phone and taking it offline.

## Manage places on the private page

Open http://localhost:3000/admin and enter your password. You can:

- **Add** or **edit** a place. Mistakes are explained before anything is saved.
- **Hide** a place without losing it, and show it again later.
- Tap **Checked today** after confirming a place's details are still right.

Places that need attention are at the top, including those within 30 days of
being 6 months old. Changes show on the site straight away. Changes made in the
Supabase dashboard itself can take about 5 minutes. You stay signed in for 12 hours.

To delete a place for good, use the Supabase dashboard: **Table Editor > places**.

## Update places in the CSV file

Once Supabase is set up, the site no longer reads this file. Use it to add many
places at once: edit it, then run `npm run import-places`. That only adds new ids. It
never changes places that are already in Supabase.

1. Open `data/places.csv` in Excel or a text editor.
2. Add or change a row.
3. Save it as CSV. In Excel, choose **CSV UTF-8 (Comma delimited)**.
4. Run `npm run check-places` and fix anything under MUST FIX.

Excel can change phone numbers and dates when it opens a CSV. Set the phone,
whatsapp and date_checked columns to **Text** before typing in them. The checker
tells you if they came out wrong.

| Column | What to write |
|---|---|
| id | A short code used only once, such as `a21`. Letters, numbers and hyphens only |
| name | The place's name |
| kind | `activity` or `stay` |
| type | Such as `restaurant` or `hotel`. Used to mix the list |
| area | An area listed in `src/config/settings.ts` |
| latitude, longitude | Numbers such as `5.556` and `-0.182` |
| moods | One or more, with a bar between: `food\|art`. Stays can leave it empty |
| suits | Any of `alone\|couple\|friends\|family` |
| budget_level | `low`, `medium` or `high` |
| price_range | Text shown to visitors, such as `GHS 50-100` |
| opening_hours | See below. Stays can leave it empty |
| phone, whatsapp | `+233` and 9 digits, or `0` and 9 digits |
| photo | A web link starting `https://`, or `/photos/name.jpg` |
| photo_permission | `yes` only if you may use the photo. Otherwise `no` |
| date_checked | The day you last checked it, such as `2026-12-28` |
| photo_credit | Who took the photo, and its licence if it has one |
| source | The web page the details came from, starting with `https://`. Leave it empty once you have checked the place yourself |

A place stops being shown 6 months after `date_checked`. Check its details again,
then update the date.

A place counts as a sample if its id starts with `sample-` or its name starts
with `Sample `. A black banner shows while any sample is in use. The old samples are
in `data/sample-places.csv`, which the site does not use.

### Where the first places came from

The 35 places were researched online on 28 December 2026, not checked in person. Map
positions come from OpenStreetMap, photos from Wikimedia Commons (copies are in `public/photos`, and
`src/lib/photo-notes.ts` lists where each came from), and each place links
to a page its price or hours came from. Hotel prices are "from" prices for 26 December,
a busy time. Phone each place before you rely on its details.

Do not copy place details from Google Maps.

### Opening hours

| Write this | Meaning |
|---|---|
| `Daily 09:00-17:00` | Every day |
| `Mon-Fri 09:00-17:00; Sat 10:00-14:00` | Closed on Sunday, because it isn't listed |
| `Fri-Sat 18:00-02:00` | Closes at 2am the next morning |
| `Mon 09:00-12:00; Mon 14:00-18:00` | Closed for lunch |
| `Daily 00:00-24:00` | Always open |

## Change budgets, areas and distances

They are all in `src/config/settings.ts`. Items marked PLACEHOLDER are guesses
for you to confirm.

## Visitors' location

If someone taps "Use my location", it is used on their own phone to work out
distances. It is never sent to the site, saved or written to a log. Browsers
only allow this on `http://localhost` or on a secure `https://` address.

## Shared links

A link holds the places on the list and the visitor's answers. It never holds
their exact location. The list comes after a `#` in the link, a part browsers do
not send to the website.

Don't change a place's id after you publish it, or old links will lose it.
Until the site is online, links only work on the computer running it.

## Searches that find nothing

When a search finds nothing, its type is saved, so you can see which kinds of places
to add. With Supabase, look in **Table Editor > empty_searches**. Without it, open
`data/empty-searches.csv`, which appears after the first such search.

It saves the date, what was missing, the chosen area, and the group, budget,
moods and type of dates. It does not save names, a phone's location or exact
trip dates. If someone used their location, the area says `used location`. To
stop misuse, Supabase saves about 1,000 a day at most, and the file stops at about
1 MB.

## Where things are

| File | What it holds |
|---|---|
| `data/places.csv` | The places |
| `data/sample-places.csv` | Made-up places, kept for testing |
| `src/config/settings.ts` | Numbers and lists you may want to change |
| `src/app/questions.tsx` | The question screens |
| `src/app/results.tsx` | The results page and its cards |
| `src/app/globals.css` | Colours, sizes and spacing |
| `src/lib/choose.ts` | The selection rules |
| `src/app/list/` | The page that opens a shared link |
| `src/lib/share.ts` | What goes into a shared link |
| `src/app/admin/` | The private page |
| `src/app/privacy/page.tsx` | The privacy page |
| `src/lib/load-places.ts` | Chooses Supabase or the CSV file |
| `src/lib/database.ts` | Everything that talks to Supabase |
| `supabase/setup.sql` | Creates and locks the Supabase tables |
| `.env.local` | Your private settings. Never share it |
| `tests/` | The tests |
# travel-guide
