# Put the site online

Nothing is public until step 4 of part 3. You can stop at any point before that.

This guide uses Vercel, the company that makes Next.js. It works with this project
without extra setup, and you publish straight from your computer.

## Costs

| | Free | Paid |
|---|---|---|
| Vercel (runs the site) | Hobby: personal, non-commercial use only | Pro: from $20 a month |
| Supabase (holds the places) | Pauses after a week with no activity. No automatic backups | Pro: from $25 a month |
| Your own web address | Not needed: you get one ending in `.vercel.app` | Optional, paid yearly |

If anyone will earn money from the site, Vercel's rules require a paid plan. Prices
were checked in December 2026. Look at vercel.com/pricing and supabase.com/pricing
before you choose.

## Part 1: get the site ready

1. Connect Supabase, following "Set up Supabase" in the README.
2. Check the 35 places, which were researched online. Phone each one, correct its
   details on the private page, http://localhost:3000/admin, and add more places. Don't copy them from
   Google Maps. Only add a photo if you have permission to use it.
3. Hide the samples: `npm run hide-samples`
4. Open `src/config/settings.ts` in a text editor:
   - Check every PLACEHOLDER: cedi ranges, distances and areas.
   - Change `SETTINGS_CONFIRMED` from `false` to `true`.
   - Put an email address in `CONTACT_EMAIL` if you want visitors to be able to
     report mistakes. Everyone can see it, so don't use a private one.
5. Read the privacy page, http://localhost:3000/privacy, and check you agree with it.
   If you're unsure what Ghana's Data Protection Act asks of you, check with the
   Data Protection Commission.
6. Run `npm run ready`. Fix everything under MUST DO, then run it again until it says
   "Ready to publish".
7. Make a backup: `npm run backup-places`

## Part 2: create a Vercel account

1. Sign up at https://vercel.com and choose a plan.
2. Turn on two-step sign-in in your account settings. Do the same for Supabase.

## Part 3: publish

Run these in PowerShell, from the project folder.

1. Sign in. It opens your browser. If it asks to install `vercel`, answer `y`.

   `npx vercel login`

2. Create the project on Vercel. This does not publish anything.

   `npx vercel link`

   - Set up this folder? **Yes**
   - Link to an existing project? **No**
   - Name: this usually becomes the web address, such as `accra-guide.vercel.app`
   - Change the detected settings? **No**
   - If it offers to download or overwrite `.env.local`, answer **No**. That file
     holds your own settings.

3. Add your private settings **before** you publish:
   - On vercel.com, open the project, then **Settings > Environment Variables**.
   - Choose **Import .env** and pick `.env.local` from the project folder.
   - You should see four: `SUPABASE_URL`, `SUPABASE_SECRET_KEY`,
     `ADMIN_PASSWORD_HASH` and `SESSION_SECRET`.
   - Choose the type **Secret** and the environment **Production**, then save.

4. **This step makes the site public.** Even Vercel's first upload without `--prod`
   goes to the public address.

   `npx vercel --prod`

## Part 4: check it on your phone

Use mobile data, not Wi-Fi, and open the address Vercel shows you.

- [ ] There is no black "Sample data" banner.
- [ ] You can get from the first question to a list in under 2 minutes.
- [ ] "Use my location" asks permission, and the distances look right.
- [ ] Directions, Call and WhatsApp open the right place or person.
- [ ] "Share this list" opens the share menu, and the link works on another phone.
- [ ] `/admin` at the end of the address asks for the password, and signing in works.
- [ ] A change on the private page shows on the site.

## After it is online

- **Places:** use `/admin` on any device. Changes show straight away.
- **Settings or code:** change them on your computer, run `npm test`, then
  `npx vercel --prod` again.
- **Password or Supabase key:** run `npm run setup`, copy the new values from
  `.env.local` into Vercel's Environment Variables, then run `npx vercel --prod`.
- **Every month:** look at "Needs attention" on the private page, look at
  `empty_searches` in Supabase, and run `npm run backup-places`.

## Undo or take it offline

- **Go back to the version before:** in the Vercel project, open **Deployments**, find
  the earlier one and choose the option to roll back or promote it.
- **Take it offline:** **Settings > General > Pause Project**. **Resume Project** in the
  same place brings it back.

## If something goes wrong

- **"Something went wrong" on every page:** a private setting is missing, or the
  Supabase project is paused. Check the four settings, then open Supabase. After
  changing a setting, run `npx vercel --prod` again.
- **It feels slow:** the site runs in London (`lhr1` in `vercel.json`). It is fastest
  when the Supabase project is in "West Europe (London)" too.
