# RIVOX

**Your Voice, Beyond Borders.**

RIVOX is an Android-first internet communication app built with Expo React Native, Supabase, and LiveKit.

## Implemented

- Email/password signup and login; phone signup/login is supported when Supabase phone authentication and an SMS provider are configured.
- Searchable international country-code picker.
- Persistent Supabase sessions and profile creation.
- RIVOX ID and user directory search.
- One-to-one conversations with realtime text messages.
- LiveKit audio/video call screens, mute/camera controls, call signaling, and authenticated short-lived room tokens.
- In-app incoming-call accept/reject controls and foreground ringing-call recovery.
- Expo push-token registration, private per-user token storage, notification tap handling, and server-side incoming-call push dispatch.
- Android release APK build and automated TypeScript, dependency-audit, and Expo configuration checks on the development branch.
- Expo Updates configuration for compatible JavaScript/UI updates.

## Android preview build

The development branch build workflow produces an installable Android APK as a GitHub Actions artifact. Open the [RIVOX development workflow](https://github.com/ranaahmmed7262/Rivox/actions/workflows/rivox-dev-checks.yml), open a successful run, then download the `rivox-preview-apk` artifact.

Install the APK on an Android phone. Android may ask you to allow installation from the browser or file manager. Keep in mind that a successful CI build is not the same as a completed real-device acceptance test.

## Push notification setup

The app registers Expo push tokens after sign-in. Android remote push delivery also requires valid Firebase Cloud Messaging (FCM) V1 credentials to be configured for the linked Expo project in the Expo/EAS dashboard. The server-side Supabase Edge Function uses the Supabase service-role key from the Edge Function environment; never place that key in the app or commit it to Git.

After installing the APK, sign in on at least two Android devices with separate accounts and grant notification permission. Confirm that both devices register tokens in `device_push_tokens`, then test calls with the receiving app foregrounded, backgrounded, and force-closed. Current production project has no registered push devices yet, so closed-app notification delivery has not been verified.

## Supabase and LiveKit

The mobile app must contain only the Supabase publishable key. Never place a Supabase service-role key or LiveKit API secret in the Android bundle.

Configure server-only secrets in Supabase Dashboard → Project Settings → Edge Functions → Secrets:

- `LIVEKIT_URL`
- `LIVEKIT_API_KEY`
- `LIVEKIT_API_SECRET`

The `livekit-token` Edge Function validates the signed-in user and call-session participation before issuing a short-lived LiveKit room token.

The `send-call-notification` Edge Function validates the caller and call state, sends high-priority Expo push messages, and removes invalid device tokens. Keep JWT verification enabled.

## Build profiles

Use the EAS preview profile for an installable APK:

```bash
npx eas-cli@latest build --platform android --profile preview
```

The production profile creates an Android App Bundle for Google Play. Production publishing and deployment are separate from the development branch.

## Not yet release-complete

These features require further implementation and testing before RIVOX can be described as a complete WhatsApp replacement:

- Real-device verification of registration, messaging, audio/video calls, network changes, and push notifications on two or more phones.
- Firebase FCM V1 credential setup and verification for Android remote push.
- Native full-screen incoming-call integration (Android Telecom/ConnectionService); current push tap opens the app and displays in-app accept/reject controls.
- Image, document, and audio/voice-note attachments.
- Group conversations and group voice/video calls.
- Read receipts, typing/presence, contact sync, blocking/reporting, and moderation tools.
- Privacy policy, data retention/deletion flows, backup/recovery review, and a production security/privacy review.
- Operational monitoring, rate limits/abuse protection, and a tested release/rollback process.

Internet calls and messages use the user's Wi-Fi or mobile-data connection. They do not convert mobile-data allowances into cash or provide free carrier minutes. LiveKit, TURN relay bandwidth, Supabase, and Expo services have free-tier limits and may incur charges at scale; no paid plan should be enabled without the owner's approval.

## Development safety

Work is being kept on `feature/international-calling-free-wallet`. Do not merge to `main`, change production settings, or modify production data without explicit owner approval.
