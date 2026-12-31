// Builds www/data/langs.js from tools/lang/*.txt and checks every text against the English one.
import fs from'fs';
const src=fs.readFileSync('www/js/i18n.js','utf8'),T=new Function('window',src.replace(/^const /gm,'var ')+';return T')({}),out={};let bad=0;
for(const f of fs.readdirSync('tools/lang')){const l=f.slice(0,2),o={};for(const row of fs.readFileSync('tools/lang/'+f,'utf8').trim().split('\n')){const i=row.indexOf('='),k=row.slice(0,i),v=row.slice(i+1);if(!T[k]){console.log(l,'unknown key',k);bad++;continue}
  const ph=s=>(s.match(/\{\w+\}/g)||[]).sort().join();if(ph(v)!==ph(T[k][2])){console.log(l,k,'placeholders differ');bad++}o[k]=v}
 const miss=Object.keys(T).filter(k=>!(k in o));if(miss.length)console.log(l,'falls back to English:',miss.join(' '));out[l]=o}
fs.writeFileSync('www/data/langs.js','// Built by tools/langs.mjs from tools/lang\nwindow.L10N='+JSON.stringify(out)+';\n');process.exit(bad?1:0);
