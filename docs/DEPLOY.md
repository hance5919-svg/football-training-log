# 배포: 사내 테스트 서버 → 클라우드(Vercel 등)

## 1. 사내 테스트 서버 (Docker)

```bash
npm ci
npm run build          # 앱 → dist/
npm run build:server   # 공유 API → dist-server/node.js (의존성 포함 파일 1개)
cp -r dist deploy/dist # 기존 방식대로 app 이미지에 dist 포함
cd deploy && docker compose up -d --build
```

- `app`(nginx)이 화면을 내보내고 `/api/` 요청은 `api` 컨테이너로 넘깁니다. `api`는 외부 포트를 열지 않습니다.
- 데이터는 `ftl-share-data` 볼륨에 팀마다 JSON 파일 하나로 저장됩니다. 들어가는 것은 익명 코드, 연령대·포지션 그룹, 주간 숫자 요약, 코치 키의 해시뿐입니다.
- Docker 없이 바로 띄우려면: `PORT=8787 DATA_DIR=./server-data node dist-server/node.js`
- 앱과 API 주소가 다르면 API에 `ALLOW_ORIGIN=https://앱주소` 를 주고, 앱의 설정 → 팀 공유 서버 → 서버 주소에 API 주소를 넣습니다.

### 테스트 순서
1. 코치 기기: 설정 → 사용자 유형 ‘감독·코치’ → 저장 → 팀 공유 서버 → **새 팀 만들기** → 팀 코드(T-XXXXXX)를 선수들에게 공유
2. 선수 기기: 설정 → 팀 코드 입력 → 저장 → 비교 → **서버와 주고받기**
3. 코치: 코치 → **서버에서 불러오기** → 팀 계획 저장 → **팀 정보 올리기** (선수 3명 이상)
4. 선수: 비교 → 서버와 주고받기 → 홈에 팀 포커스, 비교에 팀 내 위치 표시

## 2. 앱 설치·오프라인 (PWA) 주의

서비스 워커는 **HTTPS**(또는 localhost)에서만 동작합니다. http 주소로 접속하면 기록·공유는 되지만 ‘홈 화면에 앱 설치’와 오프라인 실행은 켜지지 않습니다.

## 3. 클라우드로 옮길 때 (Vercel 예시)

- 화면(dist/)은 정적 사이트로 그대로 올리면 됩니다. SPA 라우팅을 위해 모든 경로를 `/index.html` 로 rewrite.
- API는 `server/handler.ts` 의 `handle(request, { store })` 가 웹 표준 Request/Response 라 Vercel 함수에서 그대로 부를 수 있습니다. 바꿀 것은 저장소뿐입니다: `server/store.ts` 의 `Store` 인터페이스(get/put)를 Vercel KV, Upstash Redis, Postgres 등으로 구현하세요. 서버리스 환경에서는 파일 저장(FileStore)이 유지되지 않습니다.
- 미성년자 데이터가 외부 업체에 저장되므로, 이전 전에 보호자 동의 안내와 데이터 보관 기간(예: 시즌 종료 후 삭제)을 정해 두는 것을 권장합니다.
