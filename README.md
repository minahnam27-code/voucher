# 화성상공회의소 사전 기업 분석 (코리요 수출준비 진단소)

중소기업의 **수출 준비 상태**를 단계별로 점검하고, AI·무역 통계·정부 지원사업 데이터를 바탕으로 **진단 결과·맞춤 지원사업 추천·보고서**를 제공하는 웹 애플리케이션입니다.  
마스코트 **코리요**와 함께 픽셀 모험형 UI로 설문·진행 상황을 안내합니다.

---

## 주요 기능

| 단계 | 내용 |
|------|------|
| **기업정보** | 기업명, 홈페이지, 주력 제품, HS Code(6자리), 희망 진출국, 제품 설명 입력 |
| **제품자료** | 브로셔·소개 자료 파일 업로드(선택) |
| **무역동향** | UN Comtrade 기반 수출 통계·차트(HS Code + 진출국) |
| **부족역량** | 게임형 설문(픽셀 수출 여정)으로 역량·준비도 점검 |
| **정부지원** | `data/government-programs.csv` + 매칭 API로 지원사업 추천 |
| **보고서** | 종합 진단·코리요 코멘트·다음 액션 정리 |

### 부가 기능

- **진행 저장**: `localStorage`에 입력·진단 결과 유지 (`koriyo-export-readiness-mvp`)
- **진행 바 네비게이션**: 완료한 단계는 클릭해 돌아가 수정 가능
- **API 미연결 시**: 예시(mock) 데이터로 UI 동작 유지
- **브랜딩 변경**: `index.html` 내 `APP_BRAND` 객체로 제목·로고·CSV 경로 설정

---

## 기술 구성

- **프론트엔드**: 단일 페이지 `index.html` + CSS(`css/`) + 설문 모듈(`js/survey/`)
- **차트**: [Chart.js](https://www.chartjs.org/) (CDN)
- **백엔드**: Vercel Serverless Functions 호환 `api/*.js`
- **로컬 개발**: Node.js 정적 서버 + API 프록시 (`scripts/local-dev-server.js`)
- **외부 API**
  - OpenAI Chat Completions — 기업 분석, 지원사업 문구 보강
  - [UN Comtrade API](https://comtradeplus.un.org/) — HS Code 무역 통계

---

## 프로젝트 구조

```
voucher/
├── index.html              # 메인 UI·상태·렌더링 로직
├── api/
│   ├── analyze-company.js  # POST 기업·제품 AI 분석
│   ├── comtrade.js         # POST 무역 통계 조회
│   ├── match-programs.js   # POST 지원사업 매칭
│   ├── _util.js            # 공통 유틸·API 키 로드
│   └── lib/                # 정부사업 CSV·온라인 보강 로직
├── css/                    # 테마·픽셀 모험·게임 콘솔·설문 스타일
├── js/survey/              # 설문 게임·캐릭터·보고서 입력 빌더
├── data/
│   └── government-programs.csv   # 지원사업 마스터 데이터
├── characters/             # 코리요 이미지 (koriyo.png, koriyo-suit.png)
├── assets/                 # 화성상공회의소 로고 등
├── scripts/                # 로컬 서버, 검증, 패치·유지보수 스크립트
├── test/fixtures/          # match-programs API 테스트 픽스처
├── vercel.json             # Vercel 정적 배포 설정
└── package.json
```

워크스페이스 상위 폴더(`../`)에서 `npm run dev`를 실행하면 이 `voucher/` 앱이 기동됩니다.

---

## 시작하기

### 요구 사항

- [Node.js](https://nodejs.org/) 18 이상 권장
- OpenAI API 키
- UN Comtrade API 구독 키 ([comtradeapi.un.org](https://comtradeapi.un.org/)에서 발급)

### 1. 의존성 설치

```bash
cd voucher
npm install
```

(`dotenv`만 devDependency로 사용합니다.)

### 2. 환경 변수 (.env)

`voucher/` 폴더에 `.env` 파일을 만들고 아래 형식으로 설정합니다.  
**`= 뒤에 공백 없이** 작성하세요.

```env
OPENAI_API_KEY=sk-...
UN_COMTRADE_API_KEY=your-comtrade-subscription-key
```

| 변수 | 용도 |
|------|------|
| `OPENAI_API_KEY` | 기업 분석, 지원사업 추천 문구 생성 |
| `UN_COMTRADE_API_KEY` | HS Code 무역 통계 (구 이름 `COMTRADE_API_KEY`도 자동 인식) |

선택:

```env
PORT=3000
VERIFY_BASE_URL=http://localhost:3000
```

> API 키는 **서버 환경변수**로만 사용합니다. 브라우저·요청 body에 키를 넣지 않습니다.

### 3. 로컬 실행

```bash
npm run dev
```

브라우저에서 [http://localhost:3000](http://localhost:3000) 을 엽니다.

### 4. 환경·API 검증

```bash
npm run verify
```

- `.env` 키 존재 여부
- OpenAI / Comtrade API 직접 호출
- `/api/*` 핸들러 단위 테스트

개발 서버를 켠 뒤 다시 `verify`하면 HTTP 경유 검증도 수행됩니다.

### 5. 지원사업 매칭 테스트

```bash
npm run test:match
```

`test/fixtures/match-programs/` JSON으로 `/api/match-programs` 동작을 검증합니다.

---

## API 엔드포인트

모두 `POST`, `Content-Type: application/json` 입니다.

### `POST /api/analyze-company`

기업·제품 정보를 바탕으로 산업·차별점·수출 준비 신호 등을 JSON으로 반환합니다.

**요청 예시**

```json
{
  "companyName": "㈜예시",
  "mainProduct": "전력변환장치",
  "productDescription": "해외 규격 대응 제품"
}
```

### `POST /api/comtrade`

HS Code(6자리)와 희망 진출국으로 UN Comtrade 수출 통계를 조회합니다.

**요청 예시**

```json
{
  "hscode": "850440",
  "targetCountry": "베트남"
}
```

### `POST /api/match-programs`

부족 역량·기업 프로필·진단 점수·시장 분석·정부사업 목록을 입력받아 `fitScore` 기준 추천 목록을 반환합니다.  
OpenAI는 **추천 순위·점수는 변경하지 않고** 설명 문장만 선택적으로 다듬습니다.

---

## Vercel 배포

1. 이 `voucher/` 폴더를 Vercel 프로젝트 루트로 연결합니다.
2. `vercel.json`에 따라 정적 파일(`index.html` 등)과 `api/` 함수가 함께 배포됩니다.
3. Vercel 대시보드 **Environment Variables**에 `OPENAI_API_KEY`, `UN_COMTRADE_API_KEY`를 등록합니다.

로컬과 동일하게 API는 서버에서만 호출되며, 프론트는 `/api/*` 경로로 요청합니다.

---

## 커스터마이징

### 사이트 이름·로고·CSV 경로

`index.html` 상단 주석 및 `APP_BRAND` 객체를 수정합니다.

```javascript
const APP_BRAND = {
  siteTitle: "화성상공회의소 사전 기업 분석",
  siteBadge: "코리요와 함께하는 수출 준비 픽셀 모험",
  koriyoImage: "/characters/koriyo.png?v=3",
  koriyoSuitImage: "/characters/koriyo-suit.png",
  cciLogo: "/assets/hscci.png",
  programsCsvPath: "/data/government-programs.csv",
};
```

### 정부 지원사업 데이터

`data/government-programs.csv`를 편집하거나 교체합니다.  
컬럼 구조는 파일 첫 행 헤더를 따릅니다 (`program_id`, `program_name`, `matching_keywords` 등).

### 캐릭터·에셋

- `characters/koriyo.png` — 기본 코리요
- `characters/koriyo-suit.png` — 결과 화면·설문 완료 시 (없으면 기본 이미지로 대체)
- `assets/hscci.png` — 상단 로고

---

## npm 스크립트

| 명령 | 설명 |
|------|------|
| `npm run dev` | 로컬 서버 (정적 파일 + `/api/*`) |
| `npm run verify` | `.env` 및 API·핸들러 검증 |
| `npm run test:match` | 지원사업 매칭 API 픽스처 테스트 |

---

## 보안·운영 참고

- `.env`는 `.gitignore`에 포함되어 있습니다. **저장소에 API 키를 커밋하지 마세요.**
- Comtrade 분석은 **HS Code 6자리·대한민국 수출→희망 진출국** 기준이며, 현지 조사와 병행해 해석해야 합니다.
- AI·통계 API 장애 시 UI는 예시 데이터로 계속 표시될 수 있습니다. 운영 시 `npm run verify`로 주기적 점검을 권장합니다.

---

## 라이선스

내부·기관용 프로젝트입니다. 외부 배포 시 OpenAI·UN Comtrade 이용 약관 및 데이터 출처 표기를 준수하세요.
