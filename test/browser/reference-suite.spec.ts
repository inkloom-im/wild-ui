import {test,expect} from '@playwright/test';
import { readFileSync } from 'node:fs';
const currentVersion: string = JSON.parse(readFileSync('package.json','utf8')).version;
const entries=JSON.parse(readFileSync('public/api.json','utf8')).entries as {name:string;kind:string}[];
const names=entries.filter(e=>e.kind==='Component').map(e=>e.name);
for(let i=0;i<names.length;i+=3){
  const list=names.slice(i,i+3);
  test('reference examples '+list.join(', '),async({page:p})=>{
    const errors:string[]=[];
    p.on('pageerror',error=>errors.push(error.message));
    for(const name of list){
      await p.goto('/#/patterns/api/'+name);
      const frame=p.locator('[data-example="'+name+'"]');
      await expect(frame).toBeAttached();
      await p.getByRole('button',{name:'紧凑',exact:true}).first().click();
      await expect(frame).toHaveAttribute('data-rw-density','compact');
      expect(await frame.locator('select,input:is([type=date],[type=time],[type=datetime-local],[type=month],[type=week],[type=color])')
        .evaluateAll(nodes => nodes.some(node => {
          const {width,height}=node.getBoundingClientRect();
          const {visibility,opacity}=getComputedStyle(node);
          return width>2&&height>2&&visibility!=='hidden'&&opacity!=='0';
        })), name+' cannot expose a system picker').toBe(false);
      await expect(p.locator('pre').filter({hasText:'export default function Example'}).first()).toContainText('export default function Example');
    }
    expect(errors).toEqual([]);
  });
}
test('API favorites persist',async({page:p})=>{
  await p.goto('/#/patterns/api/Input');await p.getByRole('button',{name:'收藏',exact:true}).click();await p.reload();
  await p.getByRole('button',{name:'只看收藏'}).click();
  await expect(p.getByRole('navigation',{name:'公开 API'}).getByRole('link')).toHaveCount(1);
  await p.getByRole('button',{name:'English'}).click();await expect(p.locator('[data-example]')).toHaveAttribute('lang','en-US');
});

test('version selector swaps public contracts and returns to the current example',async({page:p})=>{
  await p.goto('/#/patterns/api/Button');
  const picker = p.getByRole('combobox', { name: '文档版本', exact: true });
  const chooseVersion = async (version: string) => {
    await picker.click();
    await p.getByRole('listbox').getByRole('option', { name: version, exact: true }).click();
  };
  await chooseVersion('1.0.0');
  await expect(p.getByText(/历史版本 · 只读/)).toBeVisible();
  await expect(p.getByRole('navigation',{name:'公开 API'}).getByRole('link')).toHaveCount(198);
  await chooseVersion('1.1.0');
  await expect(p.getByRole('navigation',{name:'公开 API'}).getByRole('link')).toHaveCount(231);
  await chooseVersion('1.2.0');
  await expect(p.getByRole('navigation',{name:'公开 API'}).getByRole('link')).toHaveCount(270);
  await chooseVersion('2.0.0');
  await expect(p.getByText(/历史版本 · 只读/)).toContainText('2.0.0');
  await expect(p.getByRole('navigation',{name:'公开 API'}).getByRole('link')).toHaveCount(270);
  await chooseVersion(currentVersion);
  await expect(p.locator('[data-example="Button"]')).toBeVisible();
});
