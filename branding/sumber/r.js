const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:800,height:800}});
for(const k of ['a','b','c']){await p.goto('file://'+__dirname+'/'+k+'.html');await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(200);await p.screenshot({path:__dirname+'/'+k+'.png'});}await b.close();})();
