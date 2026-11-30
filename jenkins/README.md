# Jenkins CI/CD Setup Guide (`Only Dev`)

This folder contains the multi-environment Jenkins pipelines for **Only Dev** (`dev`, `uat`, `prod`):

| Pipeline File | Target | Required Agent Label |
| :--- | :--- | :--- |
| [Jenkinsfile](../Jenkinsfile) | Monorepo CI (API + Flutter) | `linux-docker`, `linux-flutter` |
| [Jenkinsfile.backend](Jenkinsfile.backend) | NestJS API (`only_dev_api`) Docker build & deploy | `linux-docker` |
| [Jenkinsfile.web](Jenkinsfile.web) | Flutter Web (`only_dev_app`) static bundle | `linux-flutter` |
| [Jenkinsfile.android](Jenkinsfile.android) | Android APK / AAB (`com.onlydev.app`) | `linux-android` |
| [Jenkinsfile.ios](Jenkinsfile.ios) | iOS IPA (`com.onlydev.app`) | `macos-xcode` |

---

## Required Jenkins Credentials

Configure the following Credential IDs in **Manage Jenkins → Credentials**:

1. **`docker-registry-credentials`** (*Username with password*)
   - Used by `Jenkinsfile.backend` to push `only_dev_api` images to `DOCKER_REGISTRY`.
2. **`web-deploy-credentials`** (*Secret text / AWS / Cloudflare credentials*)
   - Used by `Jenkinsfile.web` to deploy `only_dev_app/build/web` to S3/CloudFront, Cloudflare Pages, or Nginx.
3. **`android-release-keystore`** (*Secret file*: `upload-keystore.jks`) & **`android-key-properties`** (*Secret file*: `key.properties`)
   - Used by `Jenkinsfile.android` for release signing.
4. **`app-store-connect-api-key`** (*Secret file*: `AuthKey_XXXXXX.p8`)
   - Used by `Jenkinsfile.ios` for TestFlight / App Store uploads via Fastlane.
5. **`firebase-service-account`** (*Secret file* or *Secret text* for `FIREBASE_SERVICE_ACCOUNT_JSON`)
   - Used by `only_dev_api` runtime for live FCM push notifications.
