import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const css=readFileSync(new URL('../src/style.css',import.meta.url),'utf8');
const main=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');

test('모바일 입력 자동 확대는 막고 두 손가락 확대·축소는 허용한다',()=>{
  assert.match(html,/name="viewport" content="width=780, maximum-scale=5, user-scalable=yes"/);
  assert.match(css,/\.search input,\.compact-assign input\{font-size:var\(--mobile-control-font-size,18px\)!important\}/);
  assert.match(css,/\.modal input,\.modal select,\.modal textarea,\.vehicle-list-search input\{font-size:var\(--modal-control-font-size,var\(--mobile-control-font-size,18px\)\)!important\}/);
  assert.match(main,/function syncMobileControlScale\(\)/);
  assert.match(main,/--mobile-control-font-size/);
  assert.match(main,/visualViewport\?\.addEventListener\('resize',syncMobileControlScale\)/);
  assert.match(main,/Math\.ceil\(16\/scale\)/);
});

test('모바일 통계 카드 다섯 개를 한 줄로 표시한다',()=>{
  assert.match(css,/@media\(max-width:800px\)\{\.summary\.parking-summary\{grid-template-columns:repeat\(5,minmax\(0,1fr\)\)\}/);
  assert.match(css,/\.parking-summary \.metric\{min-height:96px;padding:14px 14px 6px\}/);
});

test('모든 페이지 로딩 안내를 화면 중앙 아래에 고정한다',()=>{
  assert.match(css,/\.loading \{ position:fixed; top:62%; left:50%; z-index:8;/);
  assert.match(css,/transform:translate\(-50%,-50%\)/);
});

test('모바일에서 6층과 지하 3층 도면을 다시 그릴 때마다 오른쪽 끝에 맞춘다',()=>{
  assert.match(main,/if\(state\.loading\|\|!matchMedia/);
  assert.match(main,/\['pillar11','b3'\]\.forEach\(zoneId=>/);
  assert.match(main,/scroll\.scrollLeft=Math\.max\(0,scroll\.scrollWidth-scroll\.clientWidth\)/);
  assert.match(main,/bindParkingDragAndDrop\(container\);alignPinnedMobileParkingMaps\(\);/);
  assert.doesNotMatch(main,/initialRightScrolledMaps/);
});

test('좌우 스와이프로 주차 현황과 차량 현황판 사이를 이동하지 않는다',()=>{
  assert.match(main,/function disableMobileHistorySwipe\(\)/);
  assert.match(main,/location\.replace\(link\.getAttribute\('href'\)\)/);
  assert.match(main,/event\.preventDefault\(\);\},\{passive:false\}\)/);
  assert.match(css,/overscroll-behavior-x:none/);
});

test('모바일 상단 업무 메뉴를 표시하고 통계와 검색 사이 간격을 줄인다',()=>{
  assert.match(css,/\.summary\.parking-summary \{ margin-bottom:0; \}/);
  assert.match(css,/@media\(max-width:800px\)\{\.topbar \.external-tools,\.topbar \.board-nav\{display:flex\}\}/);
});

test('모바일 버전 문구를 상단에서 숨기고 하단 아이콘 오른쪽에 표시한다',()=>{
  assert.match(main,/<a class="footer-icon admin-link"[^>]*>⚙<\/a><span class="footer-version">ver\. 1\.0\.7<\/span>/);
  assert.match(css,/\.footer-version\{display:none/);
  assert.match(css,/@media\(max-width:800px\)\{\.brand::after\{display:none\}\.footer-version\{display:inline-flex/);
});

test('하단 종소리 왼쪽의 프린트 아이콘으로 인쇄 전용 페이지를 연다',()=>{
  assert.match(main,/<a class="footer-icon print-page-link" href="\/printpage" target="_blank" rel="noopener noreferrer"[^>]*>[\s\S]*?<\/a><button class="footer-icon notify-button"/);
  assert.match(main,/aria-label="인쇄 전용 페이지 새 탭에서 열기" title="인쇄 전용 페이지"/);
});

test('모바일 하단은 로고를 숨기고 사업자 정보를 한 행에 표시한다',()=>{
  assert.match(css,/@media\(max-width:800px\)\{footer\{[^}]*grid-template-columns:minmax\(0,1fr\) auto;align-items:center[^}]*\}\.footer-brand\{display:none!important\}\.company-info\{[^}]*align-items:center;align-self:center[^}]*white-space:nowrap\}/);
  assert.match(css,/\.footer-tools\{grid-column:2;grid-row:1;align-self:center;justify-self:end;margin:0 12px 0 0\}/);
});

test('넓은 차량 현황판 표는 상단 화면 폭을 밀어내지 않고 내부에서만 스크롤한다',()=>{
  assert.match(css,/\.manager-groups,\.manager-group,\.board-table\{min-width:0;max-width:100%\}/);
  assert.match(css,/\.manager-group\{overflow:hidden\}/);
  assert.match(css,/body:has\(\.board-page\)\{width:780px;max-width:780px;overflow-x:hidden\}/);
  assert.match(css,/\.board-page\{width:780px;max-width:780px;overflow-x:hidden\}/);
  assert.match(css,/\.board-table\{width:100%;max-width:100%;overflow-x:auto\}/);
});

test('모바일 주차 화면은 아이폰 고정 뷰포트의 오른쪽 끝까지 채운다',()=>{
  assert.match(css,/html:has\(main#top\),body:has\(main#top\),body:has\(main#top\)>#app,body:has\(main#top\) main#top\{width:100%;min-width:100%;max-width:none;overflow-x:clip\}/);
  assert.match(css,/body:has\(main#top\) \.topbar[^}]+body:has\(main#top\) footer\{width:100%;max-width:none;margin-left:0;margin-right:0\}/);
});

test('모바일 당겨서 새로고침 안내를 두 배 크기로 표시한다',()=>{
  assert.match(css,/\.pull-refresh\{[^}]*min-width:380px[^}]*padding:20px 32px[^}]*font-size:24px/);
  assert.match(main,/distance-90/);
  assert.match(main,/translate\(-50%, -90px\)/);
});

test('팝업이 열리면 화면 크기와 관계없이 배경 스크롤을 잠근다',()=>{
  assert.match(css,/html:has\(\.modal-backdrop\),body:has\(\.modal-backdrop\)\{overflow:hidden;overscroll-behavior:none\}/);
  assert.match(css,/\.modal-backdrop \{[^}]*overflow:auto;[^}]*overscroll-behavior:contain/);
});

test('주차·차량현황판·구글드라이브·캘린더 화면의 상단 브랜드에 public 파비콘을 사용한다',()=>{
  assert.equal((main.match(/<img class="brand-mark" src="\/favicon-32\.png" alt="">/g)||[]).length,9);
  assert.match(css,/\.brand-mark \{ content:url\('\/\(주\)하나오토\.png'\)/);
});

test('통계 카드의 영문 라벨을 숨기고 빈 자리 숫자를 빨간색으로 표시한다',()=>{
  assert.match(main,/class="metric \$\{t\}\$\{capacityValue\?' capacity':''\}"[^>]*><div><small>\$\{displayLabel\}<\/small><strong>\$\{valueMarkup\}<\/strong><\/div>/);
  assert.match(css,/\.metric div \{ display:flex; flex-direction:column; align-items:flex-start; gap:7px; \}/);
  assert.match(css,/\.metric \{[^}]*justify-content:flex-start/);
  assert.match(css,/\.metric\.green strong \{ color:#c43d35; \}/);
});

test('모든 주차 도면 Cell은 가독성 크기로 표시한다',()=>{
  assert.match(css,/\.parking-map-head\{height:44px;display:flex;align-items:center[^}]*padding:0 14px/);
  assert.match(css,/\.parking-map-head h2\{margin:0;font-size:23px;line-height:1\}/);
  assert.match(css,/@media\(max-width:640px\)\{\.parking-map-head\{align-items:center;padding:0 10px\}/);
  assert.match(css,/grid-template-columns:var\(--row-label-width,20px\) repeat\(var\(--map-columns\),var\(--cell-width,62px\)\)/);
  assert.match(css,/grid-template-rows:repeat\(var\(--map-header-rows,1\),23px\) repeat\(var\(--map-rows\),39px\)/);
  assert.match(css,/\.parking-cell\.is-vacant strong\{font-size:12px;letter-spacing:-\.06em;white-space:nowrap\}/);
  assert.match(css,/\.parking-cell\.is-occupied span\{color:#111!important\}/);
  assert.match(css,/vehicle-color-black span,.parking-cell\.is-occupied:not\(\.has-alert\)\.vehicle-color-gray span,.parking-cell\.is-occupied:not\(\.has-alert\)\.vehicle-color-red span,.parking-cell\.is-occupied:not\(\.has-alert\)\.vehicle-color-blue span\{color:#fff!important\}/);
});

test('전체 보기에서 6층과 B5, 옥상과 새싹을 같은 간격의 두 열로 배치한다',()=>{
  assert.match(main,/class="parking-overview-column">\$\{renderMap\('pillar11'\)\}\$\{renderMap\('b5'\)\}/);
  assert.match(main,/class="parking-overview-column">\$\{renderMap\('roof'\)\}\$\{towerExpanded\?'':tower\}/);
  assert.match(css,/\.parking-overview-column\{display:grid;grid-template-columns:minmax\(0,1fr\);grid-column:span 3;gap:inherit;min-width:0\}/);
  assert.match(css,/data-map-zone="pillar11"\]\{grid-column:1\/span 3;grid-row:1\}/);
  assert.match(css,/data-map-zone="roof"\]\{grid-column:4\/span 3;grid-row:1\/span 2\}/);
  assert.match(css,/data-map-zone="b5"\]\{grid-column:1\/span 3;grid-row:2\}/);
  assert.match(css,/data-map-zone="tower"\]\{grid-column:4\/span 3;grid-row:3\}/);
  assert.match(css,/data-map-zone="b3"\]\{grid-column:1\/span 3;grid-row:2;align-self:stretch;display:flex;flex-direction:column\}/);
  assert.match(css,/data-map-zone="b3"\] \.parking-map-scroll\{flex:1;display:flex;align-items:flex-end\}/);
  assert.doesNotMatch(css,/data-map-zone="auto13"/);
});
