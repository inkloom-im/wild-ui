import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
test.describe.configure({mode:'parallel'});
const {entries}=JSON.parse(readFileSync('public/api.json','utf8')) as {entries:{kind:string;name:string;en:string;zh:string;gzip:number}[]};
for(const entry of entries.filter(e=>e.kind==='Component')){
  test('English dark business example '+entry.name,async({page:p})=>{
    const errors:string[]=[];p.on('pageerror',e=>errors.push(e.message));
    await p.goto('/#/patterns/api/'+entry.name);
    const target=p.locator('[data-example="'+entry.name+'"]');
    await expect(target).toBeAttached();
    await expect(p.getByText(entry.zh,{exact:true}).first()).toBeAttached();
    await p.getByRole('button',{name:'English',exact:true}).first().click();
    await expect(target).toHaveAttribute('lang','en-US');
    await expect(p.getByText(entry.en,{exact:true}).first()).toBeAttached();
    await p.getByRole('button',{name:'Business',exact:true}).first().click();
    await p.getByRole('button',{name:'Dark',exact:true}).first().click();
    await expect(target).toHaveAttribute('data-rw-theme','dark');
    await expect(target).toContainText('Atlas / '+entry.name);
    await expect(p.locator('pre').filter({hasText:'export default function Example'}).first()).toContainText('<UI.CardFooter>');
    expect(entry.gzip).toBeGreaterThan(0);
    expect(errors).toEqual([]);
  });
}
