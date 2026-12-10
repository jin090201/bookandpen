# 05. 실행·배포 가이드

> 이 문서는 요약입니다. 자세한 기준은 [deployment.md](deployment.md)입니다. 명령은 Windows cmd 기준이며 한 줄씩 실행합니다.

## 1. 준비
- Node.js와 npm이 필요합니다. 환경 변수와 비밀 값은 없습니다.

## 2. 설치와 개발 실행
```
npm install
npm run dev
```
- PC에서 http://127.0.0.1:5173/ 으로 엽니다. 같은 Wi-Fi의 폰에서는 터미널의 `Network` 주소로 접속합니다.
- 카메라 촬영은 https에서 가장 안정적이라, 폰 촬영은 배포 뒤에 확인합니다.
- 개발 서버에는 CSP와 서비스 워커가 적용되지 않습니다.

## 3. 빌드와 미리보기
```
npm run build
npm run preview
```
- `build`는 `dist/`를 만들고, `preview`는 `dist/`를 http://localhost:4173/ 에서 보여 줍니다. 배포본과 같은 CSP·서비스 워커는 `preview`로 확인합니다.
- `dist/`는 커밋하지 않습니다.

## 4. 배포 (GitHub Pages)
1. `npm run build`가 통과하는지 확인합니다.
2. `git status`로 올라갈 파일을 확인합니다(5절).
3. 커밋하고 `main`에 push합니다.
4. GitHub Actions(`.github/workflows/deploy.yml`)가 빌드해 https://jin090201.github.io/bookandpen/ 에 올립니다.
5. 저장소의 Actions 탭에서 성공 여부를 보고, 배포 주소에서 확인합니다.

저장소 Settings → Pages → Source는 **GitHub Actions**로 설정돼 있어야 합니다. 직전 변경이 문제라면 `git revert`로 되돌리는 커밋을 만들어 push합니다.

> 용어: **CSP**(콘텐츠 보안 정책)는 앱이 불러올 수 있는 외부 주소를 제한하는 보안 장치입니다. 배포 빌드에만 적용되며, 외부 주소를 새로 쓰면 `vite.config.js`의 CSP에도 넣어야 합니다.

## 5. 올리기 전 점검 (공개 저장소)
- 커밋하지 않는 것: 비밀 값, 개인 정보, png·jpg(단 `public/` 폴더는 예외), 백업 json, `docs/test-spec.md`, `node_modules`, `dist`, `CLAUDE.local.md`.
- 시험에 쓴 사진과 실제 책 문장을 길게 넣은 샘플 데이터는 올리지 않습니다(저작권).
- 커밋 이메일은 GitHub noreply 주소를 씁니다.

## 6. 배포 후 확인
배포 주소가 열리는지, 새 버전 띠가 뜨면 새로고침하는지, 폰에서 OCR·글꼴이 되는지, 콘솔에 `Refused to ...` 오류가 없는지, 기록이 그대로인지 봅니다. 전체 목록은 [deployment.md 8장](deployment.md)입니다.
