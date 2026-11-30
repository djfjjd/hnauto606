import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const main=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
const css=readFileSync(new URL('../src/style.css',import.meta.url),'utf8');

test('담당자별 전체·판매중·출고됨·저번달 필터를 펼치기 왼쪽에 표시한다',()=>{
  assert.match(main,/class="manager-header-actions"><div class="manager-status-filter"/);
  assert.match(main,/filter\.replaceChildren\(all,active,checkedOut,previous\)/);
  assert.match(main,/previous\.dataset\.managerStatus='previous-month'/);
  assert.match(main,/previous\.textContent='저번달'/);
  assert.match(css,/\.manager-header-actions\{display:flex;align-items:center;gap:18px\}/);
});

test('각 담당자의 상태 필터를 독립 저장하고 검색·페이지 처리와 함께 적용한다',()=>{
  assert.match(main,/managerStatusFilters:\{\}/);
  assert.match(main,/status=state\.managerStatusFilters\[manager\]\|\|'all'/);
  assert.match(main,/const checkedOut=row\.classList\.contains\('is-checked-out'\),closed=checkedOut\|\|row\.classList\.contains\('is-contracted'\)/);
  assert.match(main,/status==='all'&&!\(checkedOut&&previousMonth\)/);
  assert.match(main,/status==='checked-out'&&closed&&!\(checkedOut&&previousMonth\)/);
  assert.match(main,/status==='active'&&!checkedOut/);
  assert.match(main,/status==='previous-month'&&checkedOut&&previousMonth/);
  assert.match(main,/data-board-previous-month="\$\{previousMonth\}"/);
  assert.match(main,/s\.isContracted\?'is-contracted':''/);
  assert.match(main,/data-board-sequence="\$\{sequence\}"/);
  assert.match(main,/editableMatches=matches\.filter\(row=>row\.dataset\.boardPinned!=='true'\)/);
  assert.match(main,/cell\.textContent=row\.dataset\.boardPinned==='true'\?'0':String\(editableMatches\.indexOf\(row\)\+1\)/);
  assert.match(main,/state\.managerPages\[manager\]=1;updateDashboardGroup\(group,state\.query\)/);
});

test('저번달 필터는 직전 달 출고 차량만 표시하고 전체에서는 제외한다',()=>{
  assert.match(main,/dashboardMonthWindow=\(today=new Date\(\)\)=>\(\{previousStart:dashboardDateKey\(new Date\(today\.getFullYear\(\),today\.getMonth\(\)-1,1\)\),currentStart:dashboardDateKey\(new Date\(today\.getFullYear\(\),today\.getMonth\(\),1\)\)\}\)/);
  assert.match(main,/isVisibleBoardHistory=vehicle=>\{if\(!isClosedBoardVehicle\(vehicle\)\)return true;.*return Boolean\(date&&date>=previousStart\)/);
  assert.match(main,/isPreviousMonthBoardVehicle=vehicle=>\{if\(!vehicle\.isCheckedOut\)return false;const date=String\(vehicle\.checkedOutAt\|\|''\)\.slice\(0,10\),.*date>=previousStart&&date<currentStart/);
  assert.match(main,/visibleDashboardVehicles\(\)\.filter\(isVisibleBoardHistory\)\.reduce/);
  assert.match(main,/status==='checked-out'&&closed&&!\(checkedOut&&previousMonth\)/);
});

test('현황판 탭과 차량 집계에서 김지민대리를 숨기고 출고 차량은 상단 대수에서 제외한다',()=>{
  assert.match(main,/isDashboardManagerVisible=manager=>manager\.trim\(\)!=='김지민대리'/);
  assert.match(main,/visibleDashboardVehicles=\(\)=>boardVehicles\(\)\.filter\(vehicle=>isDashboardManagerVisible\(vehicle\.manager\)\)/);
  assert.match(main,/categories\.filter\(\(\[id\]\)=>isDashboardManagerVisible\(id\)\)/);
  assert.match(main,/vehicles=visibleDashboardVehicles\(\)\.filter\(vehicle=>!vehicle\.isCheckedOut\)/);
  assert.match(main,/boardCountLabel=\(count,hasPinned\)=>hasPinned\?`\$\{Math\.max\(0,count-1\)\}\+1`:String\(count\)/);
  assert.match(main,/<strong>\$\{boardCountLabel\(vehicles\.length,vehicles\.some\(isPinnedBoardVehicle\)\)\}<small>대<\/small><\/strong>/);
  assert.match(main,/data-manager-count>\$\{boardCountLabel\(cars\.length,cars\.some\(isPinnedBoardVehicle\)\)\}대/);
  assert.match(main,/boardCountLabel\(matches\.length,matches\.some\(row=>row\.dataset\.boardPinned==='true'\)\)/);
});
