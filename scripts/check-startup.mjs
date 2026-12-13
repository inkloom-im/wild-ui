import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
const html=readFileSync('site-dist/index.html','utf8');
const entries=[...html.matchAll(/(?:src|href)="\.\/(assets\/[^"]+\.js)"/g)].map(x=>x[1]);
if(!entries.length)throw Error('Missing application entry');
const size=entries.reduce((total,p)=>total+gzipSync(readFileSync('site-dist/'+p)).length,0);
console.log('Initial JavaScript gzip',size,'/ 90000 bytes');
if(size>90000)throw Error('Review initial bundle growth and lazy boundaries');
