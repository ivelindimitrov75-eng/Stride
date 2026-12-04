# Stride

Stride is a cross-platform fitness app built with Expo and React Native. This first milestone contains the login and registration experience; Supabase authentication and the rest of the app will be added in later steps.

## Run the app

```sh
npm install
npm start
```

Use the Expo Go app to open the project on an Android or iOS device. The Android and iOS scripts are also available with `npm run android` and `npm run ios`.

## Current milestone

- [x] Login and registration page
- [ ] Supabase authentication and protected app routes
- [ ] Fitness screens, remote data, and CRUD flows
- [ ] Native fitness feature and final functional guide
- [ ] Android APK and release checks

The final functional guide and APK link will be added when those milestones are complete.

### Included in the login and registration page

- Login and registration form modes
- Required-field, email, password-strength, and password-match validation
- Password visibility toggle and haptic feedback
- Keyboard-aware layout, drag-to-dismiss scrolling, and a keyboard dismiss action

Authentication is not connected yet. Supabase setup is planned for a later milestone.

## Supabase authentication

- Supabase sign-up, login, and logout now work. Login sessions are saved securely, and logout does not delete the account.
- Logged-in users see an activity page with cards for steps and calories. The cards show zero because tracking is not built yet.
- `.env.example` shows how to add the Supabase URL and public key. Email confirmation is off.
- Login errors were improved. The Android export and phone preview were checked.
- Real tracking, saved activity data, a phone fitness feature, the guide, and an APK are still to do.
