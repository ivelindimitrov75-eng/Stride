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
- [x] Fitness screens, saved activity history, and CRUD flows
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
- Logged-in users see an activity page with animated, haptic-enabled metric cards. Steps, meals, and workout entries are saved locally per account and remain available after restarting the app.
- Each tracker provides day, week, and month history. Step counts can be edited or deleted; calories burned from steps are estimated at 40 kcal per 1,000 steps.
- Meal and workout calorie entries can be added, edited, and deleted. The workout tracker includes common gym exercises and lets users customize its exercise list.
- Total calories burned is calculated from estimated step calories plus logged workout calories. Edit or delete the underlying steps and workout records to update the total.
- `.env.example` shows how to add the Supabase URL and public key. Email confirmation is off.
- Login errors were improved. The Android export and phone preview were checked.
- Real tracking, saved activity data, a phone fitness feature, the guide, and an APK are still to do.

## Activity tracking

- The activity page shows today's steps, eating calories, workout calories, and total calories burned.
- Open a tracker to add and review daily entries, or select a week or month to see totals and daily history.
- Step entries are saved once per day; food and workout trackers support multiple entries per day. Entries can be edited or deleted.
- The workout exercise list starts with common gym and cardio activities. Add custom exercises or remove options you do not use.
- Activity data and exercise-list changes persist on this device and are separated by signed-in account; they are not synced to a remote database.
- Total calories burned is calculated from the step estimate and workout logs, so it is updated by editing or deleting those source entries.
