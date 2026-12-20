# INNER SPACE — 뷰티 & 콘텐츠 디자인 포트폴리오 (V2.0)

Google Forms로 작품을 등록하면 Google Sheets·Drive에 저장되고, Apps Script가 **공개 작품만** GitHub에 발행해서 GitHub Pages 사이트에 자동으로 나타나는 포트폴리오입니다.

```
Google Forms → Sheets(정보) + Drive(이미지) + Vimeo(영상 주소) → Apps Script → GitHub → GitHub Pages
```

- 기술: HTML5, CSS3, Vanilla JavaScript, JSON (프레임워크 없음). 3D 배경만 three.js를 한 파일(`js/scene3d.js`)로 묶어서 씀.
- 모든 경로는 상대 경로라서 GitHub Pages 하위 주소(`https://아이디.github.io/portfolio/`)에서도 그대로 동작합니다.

---

## 1. 폴더 구조

```
portfolio/
├── index.html            첫 화면(3D 무중력 → 정렬) + 작품 목록 + 카테고리 필터 + 작품 보기 + 소개
├── project.html          작품 상세 페이지 (project.html?id=작품ID)
├── about.html            소개·연락처 페이지
├── css/style.css         디자인 (색·서체·여백은 맨 위 :root 변수)
├── js/main.js            화면 동작 전체
├── js/cursor.js          마우스 빛·별가루 효과
├── js/scene3d.js         3D 배경 (원본: js/src/scene3d.js)
├── data/projects.json    사이트가 읽는 작품 목록 ← Apps Script가 자동으로 만듦
├── data/projects.js      위와 같은 내용 (파일을 더블클릭해서 열 때용)
├── data/projects.manual.json  손으로 관리하는 작품 (지금의 행성 화장품 5개 + 예시 2개)
├── data/site.js          About 소개글·연락처
├── assets/objects/       오브제 이미지
├── assets/process/       제작 과정 이미지
├── assets/projects/      작품 이미지 (폼으로 올린 것은 assets/projects/form/작품ID/)
├── scripts/Code.gs       Apps Script 자동 발행 코드
├── scripts/appsscript.json  Apps Script 권한 설정
├── .nojekyll             GitHub Pages가 파일을 그대로 쓰게 함
├── README.md
└── Dev_status.md         개발 이력
```

**작품이 두 군데에서 옵니다.**
- `data/projects.manual.json`: 직접 고치는 작품. 행성 화장품처럼 제작 과정까지 정리한 작품.
- Google Forms: 새 작품 등록용.

Apps Script가 둘을 합쳐서 `data/projects.json`과 `data/projects.js`를 만듭니다. 같은 ID가 있으면 폼 쪽이 우선합니다. **`projects.json`은 직접 고치지 말고 `projects.manual.json`을 고친 뒤 메뉴 → 전체 동기화**를 누르세요.

---

## 2. 내 컴퓨터에서 보기

- 가장 쉬운 방법: `index.html`을 더블클릭합니다. 이때는 `data/projects.js`를 읽습니다.
- 실제 사이트와 똑같이 보려면 이 폴더에서 `python3 -m http.server 8000`을 실행하고 `http://localhost:8000`을 엽니다.
- 테스트용 주소
  - `index.html?drafts=1`: 비공개 예시(UI, 모션)와 준비 중 섹션까지 보기
  - `index.html?lite`: 3D 없이 가벼운 배경으로 보기 (저사양 폰과 같은 화면)
  - `project.html?id=planet-orbit`: 상세 페이지 바로 열기

---

## 3. Google Forms 만들기

1. [Google Forms](https://forms.google.com/)에서 빈 양식을 만듭니다.
2. 아래 질문을 **이 제목 그대로** 추가합니다. 스크립트는 질문 제목의 앞부분으로 열을 찾기 때문에, 괄호 설명은 덧붙여도 됩니다.

| 질문 제목 | 유형 | 필수 | 메모 |
|---|---|---|---|
| 작품 제목 | 단답 | ✔ | |
| 부제목 | 단답 | | |
| 카테고리 | 객관식 | ✔ | Product Content / Campaign Design / Motion Design / UI/UX Design / Visual Design / Branding |
| 제작 연도 | 단답 | | 숫자 |
| 한 줄 소개 | 단답 | | 목록에 보이는 짧은 문장. 비우면 소개의 첫 문장을 씀 |
| 프로젝트 소개 | 장문 | ✔ | |
| 디자인 콘셉트 | 장문 | | |
| 제작 과정 | 장문 | | |
| 제작 도구 | 단답 | | 쉼표로 구분 (예: Figma, Photoshop) |
| 역할 | 단답 | | |
| 대표 이미지 | 파일 업로드 | ✔ | 파일 1개, 이미지만 |
| 상세 이미지 | 파일 업로드 | | 최대 5개, 이미지만 |
| 이미지 캡션 | 장문 | | 상세 이미지 순서대로 한 줄에 하나씩 |
| 외부 링크 | 단답 | | https:// 로 시작하는 주소만 표시됨 |
| 레이아웃 | 객관식 | | A — 비주얼 갤러리 / B — 에디토리얼 / C — 프로젝트 설명형 |
| 작품 유형 | 객관식 | ✔ | 이미지 / 동영상 / 이미지 + 동영상 |
| Vimeo 영상 주소 | 단답 | | 동영상이면 필수 |
| 영상 비율 | 객관식 | | 16:9 / 9:16 / 1:1 |
| 영상 설명 | 장문 | | |
| 오브제 형태 | 객관식 | | 투명 배경 제품 / 스마트폰 화면 / 영상 프레임 (첫 화면에 떠 있는 모양) |
| 첫 화면에 띄우기 | 객관식 | | 예 / 아니오 |
| 공개 여부 | 객관식 | ✔ | 공개 / 비공개 |

3. 파일 업로드 질문을 쓰면 응답자에게 Google 로그인이 필요합니다. 학교 계정이면 업로드가 막혀 있을 수 있으니 확인하세요.
4. **설정 → 응답**에서 응답 권한을 본인으로 제한합니다. 링크를 아는 사람이 작품을 올리지 못하게 하기 위해서입니다.
5. **응답** 탭에서 스프레드시트 아이콘을 눌러 응답 시트를 만듭니다.

> 이미지는 1MB 안팎을 권장합니다. 1.2MB 이하는 원본 그대로 발행되고(PNG 투명 배경 유지), 그보다 크면 가로 1800px JPEG로 줄여서 발행됩니다(투명 배경은 사라짐). 투명 배경 제품 이미지는 1.2MB 이하의 PNG나 WebP로 올리세요.

---

## 4. GitHub 저장소와 Pages

1. [github.com](https://github.com)에 로그인 → **New repository** → 이름 `portfolio` → **Public** → Create.
2. 이 폴더의 파일을 전부 올립니다. 웹에서 **Add file → Upload files**로 올리거나 GitHub Desktop으로 Push합니다. `index.html`이 저장소 맨 위(루트)에 있어야 합니다.
   - `.nojekyll`처럼 점으로 시작하는 파일은 Finder에서 안 보일 수 있습니다. `Cmd + Shift + .`를 누르면 보입니다.
3. **Settings → Pages → Build and deployment → Deploy from a branch → `main` / `/ (root)` → Save**.
4. 1~2분 뒤 `https://아이디.github.io/portfolio/`가 열리는지 확인합니다.

### 발행용 토큰 만들기 (최소 권한)
1. GitHub → 오른쪽 위 프로필 → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
2. Repository access: **Only select repositories → portfolio**.
3. Permissions → Repository permissions → **Contents: Read and write**. 나머지 권한은 주지 않습니다.
4. 만료일을 정하고 생성합니다. 토큰은 한 번만 보이니 바로 다음 단계에 붙여 넣습니다.

> ⚠️ 토큰은 **Apps Script의 Script Properties에만** 넣습니다. 코드, 시트, 저장소, 채팅에 붙여 넣지 마세요.

---

## 5. Apps Script 연결

1. 응답 스프레드시트 → **확장 프로그램 → Apps Script**.
2. `Code.gs`의 내용을 지우고 `scripts/Code.gs`의 내용을 붙여 넣습니다.
3. (권장) **프로젝트 설정 → "appsscript.json 매니페스트 파일 표시"**를 켜고, 나타난 `appsscript.json`에 `scripts/appsscript.json`의 내용을 붙여 넣습니다. 필요한 권한만 요청하게 됩니다.
4. **프로젝트 설정 → 스크립트 속성**에 추가합니다.

| 속성 | 값 |
|---|---|
| GITHUB_TOKEN | 위에서 만든 토큰 |
| GITHUB_OWNER | GitHub 아이디 |
| GITHUB_REPO | portfolio |
| GITHUB_BRANCH | (선택) main |
| SITE_DIR | (선택) 사이트가 저장소의 하위 폴더에 있을 때만 그 폴더 이름 |
| SHEET_NAME | (선택) 응답 시트 탭 이름이 여러 개일 때만 |

5. 편집기 위쪽 함수 목록에서 `setup`을 선택하고 **실행** → 권한 허용. "확인되지 않은 앱" 경고가 나오면 고급 → 이동을 누릅니다. 내가 만든 스크립트라서 나오는 경고입니다.
6. 스프레드시트를 새로고침하면 상단에 **포트폴리오** 메뉴가 생깁니다. **GitHub 연결 확인**으로 "쓰기 권한 있음"이 나오는지 봅니다.

### 이렇게 동작합니다
- **폼 제출**: 시트에 `ID`, `수정 시간`이 자동으로 채워지고 곧바로 발행됩니다.
- **발행 내용**
  - 공개 작품의 이미지는 웹용 사본으로 `assets/projects/form/ID/`에 올라갑니다.
  - `projects.json`과 `projects.js`가 갱신됩니다.
  - 이 모든 것이 **커밋 하나**로 올라갑니다.
- **실패하면** 저장소는 바뀌지 않고 이전 공개 상태가 그대로 유지됩니다. 이유는 `발행 로그` 시트와 각 행의 `발행 상태` 열에 남습니다.
- **수정, 비공개 전환, 삭제**
  1. 시트에서 내용을 고치거나, 공개 여부를 `비공개`로 바꾸거나, 행을 지웁니다.
  2. **포트폴리오 → 전체 동기화**를 누릅니다.
  
  그러면 비공개되거나 지워진 작품의 이미지도 함께 지워집니다.
- **같은 내용**으로 다시 동기화하면 커밋을 만들지 않습니다 (중복 방지).
- **순서**: 시트의 `순서` 열에 숫자를 넣으면 작은 숫자가 앞에 옵니다.
- **반영 시간**: GitHub Pages는 커밋 후 다시 배포되므로 1~10분 걸릴 수 있습니다.

> 공개 저장소에 한 번 올라간 이미지는 나중에 지워도 **Git 기록에는 남습니다**. 공개하면 안 되는 이미지는 처음부터 `비공개`로 등록하세요. 비공개 작품의 이미지와 정보는 공개 데이터에 들어가지 않습니다.

---

## 6. Vimeo 영상

1. [Vimeo](https://vimeo.com/)에 영상을 올립니다.
2. 공개 범위와 **외부 사이트 임베드 허용**을 확인합니다.
3. 공유 주소를 폼의 `Vimeo 영상 주소`에 넣습니다.
   - 받는 주소: `https://vimeo.com/123456789`, 비공개 링크 `https://vimeo.com/123456789/abcdef`, `https://player.vimeo.com/video/123456789`
   - 그 밖의 주소는 거절되고 발행 상태에 오류가 표시됩니다. 임의의 iframe 코드는 받지 않습니다.
4. 영상 원본은 GitHub에 복사하지 않습니다. 사이트에는 `player.vimeo.com` 플레이어만 들어갑니다.
   - 자동재생은 하지 않습니다.
   - 비율(16:9, 9:16, 1:1)에 맞춰 반응형으로 보입니다.
5. 대표 이미지는 목록 썸네일로 쓰입니다.

---

## 7. 사이트 동작 (교수님 피드백 반영)

- **첫 화면**: 들어오자마자 작품이 떠 있고, 스크롤하면 그 오브제가 그대로 작품 목록 자리로 정렬됩니다. 강제 인트로나 Skip 버튼은 없습니다.
- **상단 바**: 작품 이름이 바로 메뉴입니다. 한 번 누르면 그 작품이 열립니다. 어느 화면에서든 Home ↑ 버튼이 있습니다.
- **작품 목록**: 카테고리 필터가 있습니다(카테고리가 2개 이상일 때 보임).
- **작품 보기**
  - 이전/다음 버튼이 있고, 아래에는 다른 작품이 계속 이어집니다. 빈 곳을 누르면 목록으로 돌아갑니다.
  - 이미지를 누르면 크게 보이고, Esc를 누르면 닫힙니다.
  - 빈 항목(부제목, 도구, 링크 등)은 표시하지 않습니다.
- **레이아웃**
  - A 비주얼 갤러리: 이미지를 먼저 크게 보여줍니다.
  - B 에디토리얼: 대표 이미지와 글을 나란히 놓습니다.
  - C 프로젝트 설명형: 소개, 콘셉트, 과정 글을 먼저 보여줍니다.
- **반응형**: 모바일은 배치를 따로 잡았습니다. 저사양 기기와 데이터 절약 모드에서는 3D를 끕니다. 움직임 줄이기 설정을 존중합니다.
- **보안**: 화면의 글은 전부 textContent로 넣습니다. 이미지 경로(assets/ 또는 https)와 외부 링크(https만)를 검사합니다.

### 디자인 바꾸기
- **색·여백**: `css/style.css` 맨 위의 `:root` 변수(`--bg`, `--ink`, `--muted`, `--point`, `--pad` …)를 고칩니다.
- **소개·연락처**: `data/site.js`를 고칩니다.

---

## 8. 검증 체크리스트

| 항목 | 상태 |
|---|---|
| 데스크톱·모바일 화면, 스크롤 정렬, 작품 열기·닫기, 이전/다음, 필터, 이미지 확대, project.html·about.html, Home | ✅ 로컬 브라우저(Chrome)에서 확인 |
| Apps Script 발행 로직: ID 부여, 비공개 제외, Vimeo 검증, 이미지 경로, 삭제 처리, 한 커밋, Git SHA 계산 | ✅ 가짜 시트·Drive·GitHub로 시뮬레이션 테스트 |
| 실제 Google Forms 제출 → GitHub 커밋 → Pages 반영 | ⬜ 계정 연결 후 직접 확인 필요 |
| 실제 Vimeo 영상 재생, 모바일 세로 영상 | ⬜ 영상 업로드 후 배포 주소에서 확인 |
| 수정·비공개 전환·삭제 후 사이트 반영, 비공개 데이터 미노출 | ⬜ 배포 후 확인 |
| Safari·실제 휴대폰 | ⬜ 확인 필요 |

**최종 제출 전**: 작품 3개 이상 + 영상 또는 이미지+영상 작품 1개 이상, 모바일 화면 캡처, 저장소 주소, 배포 주소.

---

## 9. 3D 배경 고치기 (선택)

`js/src/scene3d.js`를 고친 뒤 다시 묶습니다 (Node 필요).

```
npm i three esbuild
npx esbuild js/src/scene3d.js --bundle --minify --format=iife --outfile=js/scene3d.js
```
