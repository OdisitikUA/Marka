// Writes the list of files that the website keeps for offline use into www/sw.js
import fs from'fs';
const L=['./'];for(const d of['css','data','fonts','img','js','vendor'])for(const f of fs.readdirSync('www/'+d).sort())if(fs.statSync(`www/${d}/${f}`).isFile())L.push(d+'/'+f);
const s=fs.readFileSync('www/sw.js','utf8');fs.writeFileSync('www/sw.js',s.replace(/CORE=\[[\s\S]*?\n\];/,()=>'CORE=[\n'+L.map(f=>`'${f}',`).join('\n')+'\n];'));console.log(L.length,'files');
