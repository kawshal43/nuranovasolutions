import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url));
const report=fs.readFileSync(path.join(dir,'REPORT.md'),'utf8');
const plain=s=>s.replace(/\[([^\]]+)\]\(([^)]+)\)/g,'$1 ($2)').replace(/\*\*/g,'').replace(/`/g,'');
const findings=report.split('\n').filter(s=>/^\| F\d{2} \|/.test(s)).map(s=>{
 const [id,classification,evidence,fix]=s.split('|').slice(1,-1).map(s=>s.trim());
 const [priority,type]=classification.split(' · ');
 return {id,priority,type,evidence:plain(evidence),fix:plain(fix)};
});
if(findings.length!==66 || new Set(findings.map(x=>x.id)).size!==66)throw new Error('Expected 66 unique findings');
const quote=s=>'"'+s.replaceAll('"','""')+'"';
const csv=[['ID','Priority','Type','Finding and evidence','Correction / acceptance condition'],...findings.map(f=>[f.id,f.priority,f.type,f.evidence,f.fix])].map(r=>r.map(quote).join(',')).join('\r\n');
fs.writeFileSync(path.join(dir,'findings.csv'),'\uFEFF'+csv+'\r\n');
const bad=[];
for(const match of report.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)){
 const href=match[1];if(/^https?:/.test(href))continue;
 const target=href.split('#')[0];if(!fs.existsSync(path.resolve(dir,target)))bad.push(href);
}
if(bad.length)throw new Error('Missing report links: '+bad.join(', '));
const counts=findings.reduce((r,f)=>(r[f.priority]=(r[f.priority]||0)+1,r),{});
console.log(JSON.stringify({findings:findings.length,priorities:counts,localLinks:'all valid',screenshots:fs.readdirSync(dir).filter(f=>f.endsWith('.png')).length},null,2));
