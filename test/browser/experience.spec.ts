import {test,expect,type Page} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
const labs=["模型服务","长对话","设计系统","表单设计","智能对话","工作流","编辑器","写作","看板","触控"];
const button=(p:Page,name:string)=>p.getByRole('button',{name,exact:true}).first();
async function open(p:Page,i:number){
  await p.goto('/#/patterns/1.2');
  await p.getByRole('navigation',{name:'应用'}).getByRole('button',{name:labs[i],exact:true}).click();
  const panel=p.getByRole('region',{name:labs[i],exact:true}).first();
  await expect(panel).toBeVisible();
  return panel;
}
for(const [i,name] of labs.entries()){
  test(name+' accessibility',async({page})=>{
    await open(page,i);
    const r=await new AxeBuilder({page}).include('main').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
    expect(r.violations.map(v=>[v.id,v.nodes[0].html])).toEqual([]);
  });
}
test('two axis virtualization and pinned rows',async({page:p})=>{
  await open(p,0);await button(p,'末单元格').click();
  await expect(p.locator('[data-xy="99999-99"]')).toBeVisible();
  await expect(p.locator('[data-xy="0-0"]')).toBeInViewport();
  expect(await p.getByRole('gridcell').count()).toBeLessThan(400);
});
test('rollback and retry selected cells',async({page:p})=>{
  await open(p,0);await button(p,'模拟版本冲突').click();
  const cell=p.locator('[data-xy="1-1"]');await cell.dblclick();
  await cell.locator('input').fill('618');await cell.locator('input').press('Enter');
  await expect(p.getByRole('alert')).toContainText('618');await expect(cell).toHaveText('2');
  await button(p,'模拟版本冲突').click();await button(p,'重试本地修改').click();
  await expect(cell).toHaveText('618');await expect(p.getByText('已保存',{exact:true})).toBeVisible();
});
test('locked cells and keyboard selection',async({page:p})=>{
  await open(p,0);const cell=p.locator('[data-xy="0-1"]');await cell.dblclick();
  await expect(cell.locator('input')).toHaveCount(0);await cell.press('ArrowDown');
  const next=p.locator('[data-xy="1-1"]');await expect(next).toBeFocused();await next.press('Shift+ArrowRight');
  await expect(p.locator('[role=gridcell][aria-selected=true]')).toHaveCount(2);
});
test('tree collapse and filtering',async({page:p})=>{
  await open(p,0);await p.locator('[data-xy="0-0"] button').click();
  await expect(p.locator('[data-xy="1-0"]')).toContainText('Atlas 11');
  await p.getByLabel('筛选首列').fill('Atlas 100000');await expect(p.getByRole('grid')).toContainText('Atlas 100000');
});
test('scroll across 5000 variable-height messages',async({page:p})=>{
  await open(p,1);
  await expect(p.getByText('请求 5000',{exact:true})).toBeVisible();
  await button(p,'首条').click();await expect(p.getByText('请求 1',{exact:true})).toBeVisible();
  await button(p,'最新').click();await expect(p.getByText('请求 5000',{exact:true})).toBeVisible();
  expect(await p.locator('.rw-thread-window article').count()).toBeLessThan(30);
});
test('remote multi-select via keyboard',async({page:p})=>{
  await open(p,2);const trigger=p.getByRole('button',{name:/模型服务 ·/});await trigger.click();
  const search=p.getByLabel('搜索选项');await search.fill('Service 871');
  await expect(p.getByRole('option',{name:/Service 871/})).toBeVisible();
  await search.press('Enter');await search.press('Escape');await expect(trigger).toContainText('871');
});
test('choose a leaf and a local time',async({page:p})=>{
  await open(p,2);await p.getByRole('button',{name:/默认模型/}).click();await p.getByText('研发组').click();
  await button(p,'Atlas').click();await p.getByLabel('时间 时').selectOption('22');await expect(p.getByText(/2026-12-13T22:30/)).toBeVisible();
});
test('design tokens and real anchor',async({page:p})=>{
  await open(p,2);await p.getByLabel('密度').selectOption('spacious');
  await expect(p.locator('.samples12')).toHaveCSS('--rw-control-height','52px');
  await expect(p.getByRole('link',{name:'查看 API'})).toHaveAttribute('href','#/patterns/api');
  await expect(p.locator('a button,button a')).toHaveCount(0);
});
test('tour completes and releases highlight',async({page:p})=>{
  await open(p,2);await button(p,'使用引导').click();await expect(p.locator('[data-rw-tour]')).toHaveCount(1);
  await button(p,'下一步').click();await button(p,'完成').click();await expect(p.locator('[data-rw-tour]')).toHaveCount(0);
});
for(const [kind,pattern] of [['TypeScript','export type Submission'],['JSON Schema','properties'],['React TSX','ConfigForm']]){
  test('schema export '+kind,async({page:p})=>{
    await open(p,3);await button(p,kind).click();await expect(p.getByLabel('Schema / TSX')).toHaveValue(new RegExp(pattern));
  });
}
test('form studio version history is distinct and tracks one active snapshot',async({page:p})=>{
  await p.setViewportSize({width:390,height:844});
  const panel=await open(p,3);
  const layout=panel.getByRole('combobox',{name:'布局',exact:true});
  await expect(layout.locator('option')).toHaveText(['分区','标签页','步骤']);
  await layout.selectOption({label:'标签页'});
  await expect(layout).toHaveValue('tabs');
  const history=panel.getByRole('group',{name:'历史版本'});
  const v1=history.getByRole('button',{name:'v1',exact:true});
  await expect(v1).toHaveAttribute('aria-pressed','true');
  await expect(v1).toHaveCSS('box-shadow','none');
  await expect(panel.getByRole('button',{name:'保存版本'})).toHaveClass(/rw-button/);
  await panel.getByRole('button',{name:'保存版本'}).click();
  const v2=history.getByRole('button',{name:'v2',exact:true});
  await expect(v1).toHaveAttribute('aria-pressed','false');
  await expect(v2).toHaveAttribute('aria-pressed','true');
  await expect(history.locator('[aria-pressed=true]')).toHaveCount(1);
  await v1.press('Enter');
  await expect(v1).toBeFocused();
  await expect(v1).toHaveAttribute('aria-pressed','true');
  await expect(v2).toHaveAttribute('aria-pressed','false');
  await panel.getByRole('button',{name:'+ text',exact:true}).click();
  await expect(history.locator('[aria-pressed=true]')).toHaveCount(0);
  const box=await history.boundingBox();
  expect(box!.x + box!.width).toBeLessThanOrEqual(390);
});

test('restore previous fields',async({page:p})=>{
  await open(p,3);const fields=p.locator('.rw-designer .rw-form-layout button');
  await button(p,'+ text').click();await expect(fields).toHaveCount(6);await button(p,'v1').click();await expect(fields).toHaveCount(5);
});
test('chat math, diagram and syntax highlighting',async({page:p})=>{
  await open(p,4);await expect(p.locator('.rw-rich-md math')).toHaveCount(1);
  await expect(p.locator('.rw-rich-md img')).toHaveAttribute('src',/^data:image/);
  await expect(p.locator('.rw-syntax-key').first()).toHaveText('const');
});
test('chat archive and message actions share key depth and distinguish selection',async({page:p})=>{
  await p.setViewportSize({width:1180,height:900});
  const panel=await open(p,4);
  await panel.getByText('管理会话',{exact:true}).click();
  const key=(name:string)=>panel.getByRole('button',{name,exact:true}).first();
  const names=['MD','JSON','HTML','导入 JSON','删除所选','巡检报告','置顶','改名','复制','编辑','收藏','分享','引用回复'];
  const surfaces:string[][]=[];
  for(const name of names){
    const b=key(name);
    await expect(b).toBeVisible();
    await expect(b).toHaveAttribute('data-variant','quiet');
    await expect(b).toHaveAttribute('data-size','sm');
    surfaces.push(await b.evaluate(el=>{
      const css=getComputedStyle(el);
      return [css.boxShadow,css.borderTopWidth,css.minBlockSize];
    }));
  }
  expect(surfaces.every(x=>x.join('|')===surfaces[0].join('|'))).toBe(true);
  await expect(key('巡检报告')).toHaveAttribute('aria-pressed','true');
  expect(await key('巡检报告').evaluate(el=>getComputedStyle(el).backgroundColor))
    .not.toBe(await key('改名').evaluate(el=>getComputedStyle(el).backgroundColor));
  await expect(key('删除所选')).toBeDisabled();
  await expect(key('删除所选')).toHaveCSS('opacity','0.63');
  await panel.getByRole('checkbox',{name:'巡检报告',exact:true}).check();
  await expect(key('删除所选')).toBeEnabled();
  await expect(key('删除所选')).toHaveCSS('opacity','1');
});

test('chat annotations persist after IndexedDB reload',async({page:p})=>{
  await open(p,4);await button(p,'同步本机标签页').click();await button(p,'收藏').click();
  await expect(button(p,'收藏')).toHaveAttribute('aria-pressed','true');
  await expect.poll(()=>p.evaluate(async()=>new Promise(resolve=>{
    const req=indexedDB.open('wild-ui:chat:12');req.onsuccess=()=>{const db=req.result;const r=db.transaction('sessions').objectStore('sessions').get('demo.12.local');
      r.onsuccess=()=>{resolve(r.result?.items[0]?.entries[0]?.starred);db.close();};};
  }))).toBe(true);
  await p.reload();await button(p,'智能对话').click();await button(p,'同步本机标签页').click();await expect(button(p,'收藏')).toHaveAttribute('aria-pressed','true');
});
test('workflow undo redo and duplicate',async({page:p})=>{
  await open(p,5);const nodes=p.locator('[data-node]');await button(p,'复制节点').click();await expect(nodes).toHaveCount(5);
  await button(p,'撤销').click();await expect(nodes).toHaveCount(4);await button(p,'重做').click();await expect(nodes).toHaveCount(5);
});
test('workflow refuses cycles at ports',async({page:p})=>{
  await open(p,5);await button(p,'Report Output').click();await button(p,'Query Input').click();await expect(p.getByText(/循环依赖/)).toBeVisible();
});
test('breakpoint pauses, resumes and records approval',async({page:p})=>{
  await open(p,5);await button(p,'coding Agent').click();await p.getByLabel('断点').check();
  await button(p,'运行工作流').click();await button(p,'恢复').click();await button(p,'批准').click();await expect(p.getByText(/coding \/ 3/)).toBeVisible();
});
test('editor search, edit and save',async({page:p})=>{
  await open(p,6);const edit=p.locator('.cm-content').first();await edit.click();await edit.press('End');await p.keyboard.type(' // draft');
  await button(p,'保存全部 *').click();await expect(p.getByText('已保存',{exact:true})).toBeVisible();
  await button(p,'查找替换').click();await expect(p.locator('.cm-search')).toBeVisible();
});
test('editor splits and merges groups',async({page:p})=>{
  await open(p,6);await button(p,'切换分栏').click();await expect(p.locator('.cm-editor')).toHaveCount(2);
  await button(p,'合并面板').click();await expect(p.locator('.cm-editor')).toHaveCount(1);
});
test('insert a mention and restore a snapshot',async({page:p})=>{
  await open(p,7);const input=p.getByLabel('编辑正文');await input.fill('@');await button(p,'Atlas').click();await expect(input).toHaveValue('@Atlas ');
  await button(p,'快照').click();await button(p,'表格').click();await expect(input).toHaveValue(/---/);
  await p.getByLabel('Version').selectOption('1');await expect(input).toHaveValue('@Atlas ');
});
test('dashboard drilldown, data table and back',async({page:p})=>{
  await open(p,8);await button(p,'下钻').click();await button(p,'数据表').click();
  await expect(p.locator('.rw-insight tbody tr')).toHaveCount(2);
  await button(p,'上一级').click();await expect(p.locator('.rw-insight tbody tr')).toHaveCount(24);
});
test('matrix selection drives gauge',async({page:p})=>{
  await open(p,8);await p.getByLabel('图表类型').selectOption('gauge');
  await p.locator('[data-xy="1-0"]').click();await expect(p.locator('.rw-insight output')).toContainText('Atlas 2');
});
test('mobile action keyboard restores focus',async({page:p})=>{
  await open(p,9);const b=button(p,'模型操作');await b.press('Enter');await button(p,'Orion').click();
  await expect(b).toBeFocused();await expect(p.getByText('模型 · b')).toBeVisible();
});
for(const width of [640,320]){
  test('viewport reflow '+width,async({page:p})=>{
    await p.setViewportSize({width,height:760});await open(p,9);await p.getByLabel('备注').fill('retain');
    expect(await p.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
    await p.setViewportSize({width:760,height:width});await expect(p.getByLabel('备注')).toHaveValue('retain');
  });
}

for(const protocol of ['openai','anthropic']){
  test(protocol+' streams through a same-origin proxy',async({page:p})=>{
    let received='';
    await p.route(protocol==='openai'?'**/api/chat/completions':'**/api/messages',route=>{
      const body=route.request().postDataJSON();
      received=body.messages.at(-1).content;
      const frames=protocol==='openai'?[{choices:[{delta:{content:'Proxy success'}}]},{choices:[{finish_reason:'stop'}]}]:
        [{type:'content_block_delta',delta:{type:'text_delta',text:'Proxy success'}},{type:'message_stop'}];
      return route.fulfill({contentType:'text/event-stream',body:frames.map(x=>'data: '+JSON.stringify(x)+'\n\n').join('')});
    });
    await open(p,4);await p.getByLabel('消息协议').selectOption(protocol);
    await p.getByLabel('会话草稿').fill('Example');await button(p,'发送').click();
    await expect(p.getByText('Proxy success',{exact:true}).first()).toBeAttached();
    expect(received).toBe('Example');
  });
}

test('concurrent tabs require a choice before replacing saved chat',async({page,context})=>{
  await open(page,4);await button(page,'同步本机标签页').click();
  await expect(button(page,'收藏')).toBeEnabled();
  const second=await context.newPage();
  await open(second,4);await button(second,'同步本机标签页').click();
  await expect(button(second,'发送')).toBeAttached();
  await button(page,'收藏').click();
  await expect(second.getByText(/存储发生变化/)).toBeVisible();
  await button(second,'重新读取').click();await expect(button(second,'收藏')).toHaveAttribute('aria-pressed','true');
  await second.close();
});

test('form designer controls align within each wrapped row in both viewport sizes',async({page:p})=>{
  for(const width of [390,1180]){
    await p.setViewportSize({width,height:900});
    const panel=await open(p,3);
    await p.mouse.move(0,0);
    const keys=['必填','整行','上移','复制','移除'].map(name=>panel.getByRole('button',{name,exact:true}));
    const rects=await Promise.all(keys.map(key=>key.boundingBox()));
    expect(rects.every(Boolean)).toBe(true);
    expect(new Set(rects.map(r=>r!.height)).size).toBe(1);
    const shadows=await Promise.all(keys.map(key=>key.evaluate(el=>getComputedStyle(el).boxShadow)));
    expect(new Set(shadows).size).toBe(1);
    expect(rects[0]!.y).toBe(rects[1]!.y);
    await expect(keys[2]).toBeDisabled();
    await expect(keys[2]).toHaveCSS('opacity','0.63');
  }
});
