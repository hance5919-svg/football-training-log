# 90+ 훈련일지 (Football Training Log)

축구 선수를 위한 훈련·경기·전술·마인드셋 기록 웹앱 및 구형 안드로이드 태블릿(2014년 출시 갤럭시탭 등 Android 4.4 KitKat 이상) 호환 Android 앱 프로젝트입니다.

## 주요 호환성 대응 내역 (구형 안드로이드 태블릿용)

- **Android `minSdkVersion 19` (Android 4.4 KitKat 이상)** 지원 네이티브 WebView 래퍼 (`android/`)
- **ES5 레거시 번들링 (`@vitejs/plugin-legacy`)**: `chrome >= 30`, `android >= 4.4` 타깃으로 ES5 변환 및 `core-js` / `regenerator-runtime` / `whatwg-fetch` / `ResizeObserver` / `crypto.randomUUID` / `Element.closest` 폴리필 적용
- **CSS 다운레벨링 (`postcss.config.cjs`)**: Tailwind v4의 `@layer`, `oklch()`, `color-mix()`, CSS 커스텀 프로퍼티(`var(--...)`)를 구형 Chrome WebView에서도 렌더링되도록 변환 및 `-webkit-` 프리픽스 추가
- **HashRouter + 상대 경로(`base: './'`)**: `file:///android_asset/www/index.html` 환경에서 정상 라우팅 및 에셋 로드
- **전술 보드 터치 폴백 (`src/components/TacticBoard.tsx`)**: `PointerEvent` 미지원 기기(Android 4.4 / 5.x)를 위해 `TouchEvent` / `MouseEvent` 폴백 추가
- **백업 내보내기/불러오기 브리지 (`AndroidBridge`)**: Android WebView에서 JSON/CSV 백업 파일을 태블릿 `Downloads` 폴더로 직접 저장하고, KitKat(`openFileChooser`) 및 Lollipop+(`onShowFileChooser`) 파일 선택기로 백업 복원 지원

## 개발 및 빌드 명령어

```bash
# 의존성 설치
npm install

# 개발 서버 실행
npm run dev

# 테스트 및 린트
npm test
npm run lint

# 웹앱 빌드 (레거시 번들 포함)
npm run build

# Android 디버그 APK 빌드 (dist/ 생성 → assets/www 복사 → Gradle assembleDebug)
npm run build:android
```

빌드된 APK 파일 경로:
`android/app/build/outputs/apk/debug/app-debug.apk`

## 태블릿 설치 방법

1. 태블릿 **설정 → 보안**에서 **알 수 없는 출처(출처를 알 수 없는 앱)** 허용을 켭니다.
2. `app-debug.apk` 파일을 태블릿으로 복사한 뒤 파일 관리자에서 탭해 설치하거나, USB 디버깅(`adb`)으로 설치합니다:
   ```bash
   adb install -r android/app/build/outputs/apk/debug/app-debug.apk
   ```
