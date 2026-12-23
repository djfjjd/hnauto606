import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const main=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
const css=readFileSync(new URL('../src/style.css',import.meta.url),'utf8');
const api=readFileSync(new URL('../functions/api/[[path]].js',import.meta.url),'utf8');
const data=readFileSync(new URL('../src/data.js',import.meta.url),'utf8');
const statusMigration=readFileSync(new URL('../migrations/0042_expand_vehicle_status_types.sql',import.meta.url),'utf8');

test('상품화출차 팝업 오른쪽 위에서 차량별 경고등 입력을 연다',()=>{
  assert.match(main,/MASTER_WARNING_ICON=\(STATUS\.find\(status=>status\.id==='master-warning'\)\?\.icon\|\|'통합경고등\.png'\)\.normalize\('NFD'\)/);
  assert.match(main,/warning-entry-button[^>]*data-warning-entry>\+경고등 <img src="\/\$\{esc\(MASTER_WARNING_ICON\)\}" alt="통합경고등">/);
  assert.match(main,/state\.mode='warning-entry';render\(\)/);
  assert.match(main,/function warningForm\(s\).*STATUS\.map.*s\.alerts\.includes\(x\.id\)/s);
  assert.match(css,/\.warning-entry-button\s*\{[^}]*position:absolute;[^}]*right:64px;[^}]*top:20px;/);
  assert.match(css,/\.warning-entry-button\s*\{[^}]*background:#ffd84a/);
});

test('경고등은 요청한 명칭을 가나다순으로 파비콘과 함께 표시한다',()=>{
  const expected=['냉각수부족경고등','라이트경고등','배터리경고등','엔진경고등','엔진오일부족경고등','엔진오일압력경고등','요소수경고등','주유경고등','타이어공기압 경고등','통합경고등','ABS경고등'];
  let previous=-1;
  for(const label of expected){const position=data.indexOf(`label:'${label}'`);assert.ok(position>previous,`${label} 순서를 확인해 주세요.`);previous=position;}
  assert.match(main,/warning-status-list.*<img src="\/\$\{esc\(x\.icon\.normalize\('NFD'\)\)\}" alt="">\$\{x\.label\}/s);
  for(const icon of ['냉각수부족경고등.png','라이트경고등.png','배터리경고등.png','엔진경고등.png','엔진오일부족경고등.png','엔진오일압력경고등.png','요소수경고등.png','주유경고등.png','타이어공기압.png','통합경고등.png','ABS경고등.png'])assert.match(data,new RegExp(`icon:'${icon}'`));
  assert.match(css,/\.warning-status-list\s*\{[^}]*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(css,/\.warning-status-list label:has\(input:checked\)\s*\{[^}]*background:#1769d2/);
});

test('경고등 저장은 상품화출차 없이 상태 목록만 교체한다',()=>{
  assert.match(main,/api\(`vehicles\/\$\{vehicle\.vehicleId\}\/statuses`,\{method:'PUT'/);
  const route=api.slice(api.indexOf("if(method==='PUT'&&parts[0]==='vehicles'&&parts[1]&&parts[2]==='statuses')"),api.indexOf("if(method==='POST'&&parts[0]==='vehicles'&&parts[1]&&parts[2]==='status')"));
  assert.match(route,/DELETE FROM vehicle_status WHERE vehicle_id=\?/);
  assert.match(route,/INSERT INTO vehicle_status/);
  assert.doesNotMatch(route,/parking_spots|current_spot_id|parking_movements|notification_events|productization|notifyVehicle/);
});

test('D1 경고등 제약조건은 화면에서 선택 가능한 모든 상태를 허용한다',()=>{
  for(const status of ['coolant-low','light','battery','engine','engine-oil-low','oil-pressure','urea','fuel','tire','master-warning','abs'])assert.match(statusMigration,new RegExp(`'${status}'`));
  assert.match(statusMigration,/INSERT INTO vehicle_status_new[\s\S]*FROM vehicle_status/);
  assert.match(statusMigration,/CREATE INDEX idx_vehicle_status_active ON vehicle_status\(vehicle_id,active\)/);
});

test('확인 필요 재성능 차량은 한 줄에 세 대씩 줄바꿈 없이 표시한다',()=>{
  assert.match(main,/metricDetails\.split\(\/\\s\+\/\).*<span>\$\{detail\}<\/span>/);
  assert.match(css,/\.metric\.amber \.metric-details\s*\{[^}]*grid-template-columns:repeat\(3,max-content\)/);
  assert.match(css,/\.metric\.amber \.metric-details span\s*\{[^}]*white-space:nowrap/);
});

test('확인 필요 차량이 6대 이상이면 5대와 더보기를 표시하고 전체 목록을 연다',()=>{
  assert.match(main,/vehicles\.slice\(0,5\)/);
  assert.match(main,/vehicles\.length>=6\?'<button type="button" data-attention-more>더보기&gt;<\/button>'/);
  assert.match(main,/function showAttentionList\(\).*attentionVehicles\(\).*점검 필요 차량.*attention-vehicle-list/s);
  assert.match(main,/attentionVehicles\(\)\.sort\(\(a,b\)=>a\.reasons\.join\(' · '\)\.localeCompare\(b\.reasons\.join\(' · '\),'ko'\)/);
  assert.match(main,/querySelectorAll\('\[data-attention-more\]'\)\.forEach\(button=>button\.addEventListener\('click',showAttentionList\)\)/);
});

test('모바일은 확인 필요 카드의 차량 목록을 숨기고 카드 전체로 팝업을 연다',()=>{
  assert.match(main,/t==='amber'\?' data-attention-card role="button" tabindex="0"'/);
  assert.match(main,/const attentionCard=document\.querySelector\('\[data-attention-card\]'\),openAttentionCard=\(\)=>\{if\(matchMedia\('\(max-width: 800px\)'\)\.matches\)showAttentionList\(\);\}/);
  assert.match(main,/attentionCard\.onkeydown=event=>\{if\(event\.target===attentionCard&&\(event\.key==='Enter'\|\|event\.key===' '\)/);
  assert.match(css,/@media\(max-width:800px\)\{\.metric\.amber\{cursor:pointer\}\.metric\.amber \.metric-details\{display:none\}\}/);
});

test('확인 필요 카드에 차량번호 네 자리와 실제 경고등 종류를 표시한다',()=>{
  assert.match(main,/const shortAttentionReason=reason=>reason==='재성능'\?reason:String\(reason\)\.replace\(\/\\s\*경고등\$\/,''\)\.replace\(\/\^냉각수부족\$\/,'냉각수'\)/);
  assert.match(main,/String\(vehicle\.plate\)\.slice\(-4\).*vehicle\.reasons\.map\(shortAttentionReason\)\.map\(esc\)\.join\('·'\)/);
});

test('출고됐어도 주차구역에 남아 있고 경고등이 있으면 확인 필요에 포함한다',()=>{
  assert.match(main,/s\.isCheckedOut&&!s\.isUnassigned&&s\.alerts\.length/);
  assert.match(main,/alertVehicles=new Set\(attentionVehicles\(\)\.map\(s=>s\.vehicleId\|\|s\.id\)\)/);
  assert.match(main,/if\(!s\.isCheckedOut&&isPerformanceOverdue/);
});

test('확인 필요 전체 목록 오른쪽에 차량별 경고등 이미지를 표시한다',()=>{
  assert.match(main,/const warningIcons=vehicle\.alerts\.map\(id=>STATUS\.find\(status=>status\.id===id\)\)\.filter\(Boolean\)/);
  assert.match(main,/class="attention-list-icons".*status\.icon\.normalize\('NFD'\).*status\.label/s);
  assert.match(css,/\.attention-list-icons\{grid-column:3;grid-row:1\/3;[^}]*justify-content:flex-end/);
  assert.match(css,/\.attention-list-icons img\{width:30px;height:30px/);
});

test('점검 필요 전체 목록 차량을 선택하면 검색어를 입력하고 주차 칸을 강조한다',()=>{
  assert.match(main,/data-attention-vehicle="\$\{esc\(vehicle\.id\)\}" role="button" tabindex="0"/);
  assert.match(main,/state\.query=vehicle\.plate;state\.zone=vehicle\.zoneId==='b3'\?'b3':'all';state\.filter='all';state\.selected=null;render\(\)/);
  assert.match(main,/cell\.classList\.add\('search-target'\)/);
  assert.match(main,/\(target\|\|document\.querySelector\('#search'\)\)\?\.scrollIntoView\(\{behavior:'smooth',block:'center',inline:'center'\}\)/);
  assert.match(css,/\.attention-vehicle-list article:hover,\.attention-vehicle-list article:focus-visible/);
});

test('점검 필요 카드 차량번호 버튼은 전체 목록과 같은 차량 검색을 실행한다',()=>{
  assert.match(main,/data-attention-search="\$\{esc\(vehicle\.id\)\}"/);
  assert.match(main,/querySelectorAll\('\[data-attention-search\]'\).*button\.dataset\.attentionSearch.*focusAttentionVehicle\(vehicle\)/);
  assert.match(main,/focusVehicle=vehicle=>\{close\(\);focusAttentionVehicle\(vehicle\);\}/);
  assert.match(main,/attentionCard\.onclick=event=>\{if\(!event\.target\.closest\('button'\)\)openAttentionCard\(\);\}/);
});
