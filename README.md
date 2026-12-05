# Stride

Stride is a cross-platform fitness app built with Expo and React Native. It includes login and registration, Supabase authentication, and a starter activity page. More fitness features are still in development.

## Run the app

```sh
npm install
npm start
```

Use the Expo Go app to open the project on an Android or iOS device. The Android and iOS scripts are also available with `npm run android` and `npm run ios`.

## Current milestone

- [x] Login and registration page
- [x] Supabase authentication and protected app routes
- [x] Basic activity page and step entry
- [ ] Fitness screens, remote data, and CRUD flows
- [ ] Native fitness feature and final functional guide
- [ ] Android APK and release checks

The final functional guide and APK link will be added when those milestones are complete.

### Included in the login and registration page

- Login and registration form modes
- Required-field, email, password-strength, and password-match validation
- Password visibility toggle and haptic feedback
- Keyboard-aware layout, drag-to-dismiss scrolling, and a keyboard dismiss action

Authentication uses Supabase. Add your Supabase URL and public key as shown in `.env.example`.

## Supabase authentication

- Supabase sign-up, login, and logout now work. Login sessions are saved securely, and logout does not delete the account.
- Logged-in users see an activity page with animated, haptic-enabled metric cards. The steps page records step counts by day, week, or month in a year calendar and estimates calories burned at 40 kcal per 1,000 steps. These entries are kept in app memory for now and reset when the app restarts.
- Eating and workout calorie cards remain unchanged placeholders; total calories burned is based on saved step entries.
- `.env.example` shows how to add the Supabase URL and public key. Email confirmation is off.
- Login errors were improved. The Android export and phone preview were checked.
- Real tracking, saved activity data, a phone fitness feature, the guide, and an APK are still to do.

## New activity features

- The activity page has four boxes: Steps walked, Eating calories, Workout calories, and Total calories burned.
- Opening any box plays a short animation and gives haptic feedback. Each box opens its own page.
- The Total calories burned box is wide and sits below the other boxes.
- On the Steps page, choose a year, month, day, or week in the calendar and enter the number of steps walked for that period.
- The app estimates calories burned at about 40 kcal for every 1,000 steps. Total calories burned is calculated from the step entries.
- Step entries are kept in app memory for now, so they reset when the app restarts.
- Eating and workout calories are still placeholders and have not been changed.
