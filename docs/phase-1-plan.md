# Phase 1: agreed plan (approved 28 December 2026)

**Goal:** the "brain" of the site, working and tested, with fake sample places.
A bare home page only. The question screens come in Phase 2.

**Why:** help people in Accra, or travelling there, find somewhere fun and
somewhere to stay that really fits what they need.

## What gets built
1. Next.js + TypeScript project. No accounts or keys.
2. One settings file: cedi ranges, areas, distance limits (all placeholders).
3. `data/places.csv`: 20 fake activities and 9 fake stays.
4. A CSV checker that explains problems in plain words.
5. Tests first, then the selection rules.
6. README.

## Agreed decisions
- Budget is per person per activity, and per room per night for stays.
  "Medium" includes low-priced places too.
- "Today" means open now for people in Accra, and open now or later today for
  travellers. For other dates: open at some point on at least one chosen day.
- Distance limit: 5 km for people in Accra, 15 km for travellers, straight line.
- An activity must match at least one chosen mood.
- Activities with no opening hours are left out. Stays are not removed because
  of reception hours.
- Travellers: pick activities near their area, then rank stays by distance to
  those activities. Stays are shown first. "Help me choose" picks the area with
  the best matches. Things to do only means no stays.
- Sample phone numbers stay blank. Samples expire after 6 months like any place.

## Approaches considered
- **Plain rules in ordinary code, reading a CSV through one loader file (chosen):**
  easy to test, and only the loader changes when Supabase arrives in Phase 4.
- Supabase from the start: needs an account before anything can run.
- Rules written as database queries: harder to test and tied to one database.
