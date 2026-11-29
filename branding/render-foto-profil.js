const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:800,height:800},deviceScaleFactor:1});
const fs=require('fs');const base=fs.readFileSync(__dirname+'/logo.html','utf8');
for(const v of ['a','b']){fs.writeFileSync(__dirname+'/l-'+v+'.html',base.replace('VAR',v));await p.goto('file://'+__dirname+'/l-'+v+'.html');await p.waitForTimeout(300);await p.screenshot({path:__dirname+'/logo-'+v+'.png',omitBackground:true});}
await b.close();})();
