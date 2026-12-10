# 04. 구조

> 이 문서는 요약입니다. 자세한 기준은 [architecture.md](architecture.md)입니다.

## 1. 폴더 구조
```
bookandpen/
├─ index.html, vite.config.js, tailwind.config.js
├─ public/            아이콘 3개, manifest.webmanifest (홈 화면 추가용), og-image.png (링크 미리보기용)
├─ src/
│  ├─ main.jsx, App.jsx     상태(data)·화면 전환·데이터 변경 함수
│  ├─ sw.js                 서비스 워커 원본(빌드 때 dist/sw.js로 생성)
│  ├─ components/           화면 조각
│  └─ lib/                  저장·날짜·OCR·후처리 등 계산 코드
├─ docs/              개발 문서
└─ .github/workflows/deploy.yml   GitHub Pages 배포
```

## 2. 컴포넌트 관계
```mermaid
flowchart TD
  App[App.jsx<br/>data · view · tab] --> BookList[BookList<br/>책장·즐겨찾기·설정]
  App --> BookDetail[BookDetail<br/>책 상세]
  App --> ScanEditor[ScanEditor<br/>필사 추가·수정]
  App --> Record[CalendarView · StatsView<br/>기록 탭]
  BookList --> SearchView
  BookList --> ReviewCard[ReviewCard<br/>다시 읽어 보기]
  Record --> GoalCard
  ScanEditor --> CropView[CropView<br/>인식할 부분 자르기]
  App --> UpdateBanner[UpdateBanner<br/>새 버전 알림]
  App --> CardMaker[CardMaker<br/>문장 카드 만들기]
  App --> storage[(lib/storage.js<br/>LocalStorage)]
```
공통 조각: Pager(목록 5개씩 나누기), Chip, Note(팁·주의 상자), EmptyState, ProgressBar.

## 3. 사진 → OCR → 후처리 → 저장 흐름
```mermaid
flowchart LR
  A[사진 선택<br/>촬영·불러오기] --> B[CropView<br/>인식할 부분 고르기]
  B --> C[prepareImage<br/>2800px 축소·흑백·대비]
  C --> D[Tesseract.js<br/>kor+eng 인식]
  D --> E[신뢰도 70 미만<br/>단어 확인 칩]
  D --> F[postprocess<br/>하이픈·줄바꿈·공백 정리]
  F --> G[사용자가 직접 수정]
  E --> G
  G --> H[(saveData<br/>LocalStorage)]
```
- 필사 사진은 저장하지 않고 글자만 저장합니다. 설정의 "카드 기본 사진" 1장만 줄여서 따로 저장합니다.
- 처음 한 번은 OCR 엔진과 언어 데이터를 인터넷에서 내려받고, 이후 서비스 워커가 저장해 둡니다.

> 용어: **서비스 워커**는 브라우저 안에서 따로 도는 작은 프로그램으로, 앱 파일을 저장해 인터넷이 없어도 앱이 열리게 합니다.

## 4. 저장소 키
`reading-notes:v1`(책·필사), `:settings:v1`, `:calendar:v1`, `:backup:v1`, `:remind:v1`, `:search:v1`, `:goal:v1`, `:photo:v1`, `:v1:corrupt`. 필드는 [database.md](database.md)를 봅니다.

## 5. 위험·한계
데이터 소실, 시간대, 용량, OCR 품질은 [architecture.md 5장](architecture.md)에 표로 정리돼 있습니다.
