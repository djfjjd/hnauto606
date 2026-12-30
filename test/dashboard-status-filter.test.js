import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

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


test('이월 계약 차량을 출고해도 담당자 내 순번을 유지한다',()=>{
  const sorting=main.slice(main.indexOf('function boardGroups(){'),main.indexOf('const BOARD_PAGE_SIZE='));
  const first={plate:'1',manager:'대표님',boardOrder:1};
  const carried={plate:'8',manager:'대표님',boardOrder:8,contractedAt:'2026-11-28',isContracted:true};
  const other={plate:'9',manager:'대표님',boardOrder:9,contractedAt:'2026-11-30',isContracted:true};
  const checkout=(vehicle,date)=>({...vehicle,isContracted:false,isCheckedOut:true,checkedOutAt:date});
  const order=vehicles=>runInNewContext(sorting+";boardGroups()[0][1].map(vehicle=>vehicle.plate).join(',')",{
    dashboardMonthWindow:()=>({currentStart:'2026-12-01'}),
    visibleDashboardVehicles:()=>vehicles,
    isPinnedBoardVehicle:()=>false,
    isVisibleBoardHistory:()=>true,
    state:{managerFilter:'all'},
    MANAGER_ORDER:['대표님'],
    MANAGERS:['대표님'],
    isDashboardManagerVisible:()=>true,
  });

  assert.equal(order([first,carried,other]),'8,9,1');
  assert.equal(order([first,checkout(carried,'2026-12-02'),other]),'8,9,1');
  assert.equal(order([first,carried,checkout(other,'2026-12-02')]),'8,9,1');
  assert.equal(order([first,checkout({...carried,contractedAt:'2026-12-01'},'2026-12-02')]),'1,8');
});

test('차량이 없는 담당자도 전체와 개별 탭에 표시한다',()=>{
  const source=main.slice(main.indexOf('function boardGroups(){'),main.indexOf('const BOARD_PAGE_SIZE='));
  const groups=managerFilter=>runInNewContext(source+';boardGroups()',{
    state:{managerFilter},
    dashboardMonthWindow:()=>({currentStart:'2026-12-01'}),
    MANAGERS:['대표님','신과장','숨김'],
    MANAGER_ORDER:['대표님','신과장','숨김','담당자 미지정'],
    isDashboardManagerVisible:name=>name!=='숨김',
    visibleDashboardVehicles:()=>[],
    isVisibleBoardHistory:()=>true,
  });
  assert.equal(JSON.stringify(groups('all')),JSON.stringify([['대표님',[]],['신과장',[]]]));
  assert.equal(JSON.stringify(groups('신과장')),JSON.stringify([['신과장',[]]]));
});
