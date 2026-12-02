async page => {
  await page.addInitScript(() => {
    window.__homeProbe = { draws: 0, callbacks: [], lcp: [], cls: [], long: [] };
    const clear = CanvasRenderingContext2D.prototype.clearRect;
    CanvasRenderingContext2D.prototype.clearRect = function(...args) { window.__homeProbe.draws++; return clear.apply(this,args); };
    const raf = window.requestAnimationFrame;
    window.requestAnimationFrame = function(cb) { return raf.call(window, t => { const before = window.__homeProbe.draws; const start = performance.now(); cb(t); if(window.__homeProbe.draws > before) window.__homeProbe.callbacks.push(performance.now()-start); }); };
    for (const [type, key] of [['largest-contentful-paint','lcp'],['layout-shift','cls'],['longtask','long']]) {
      try { new PerformanceObserver(list => list.getEntries().forEach(e=>window.__homeProbe[key].push({start:e.startTime,duration:e.duration,value:e.value,recent:e.hadRecentInput}))).observe({type,buffered:true}); } catch {}
    }
  });
  await page.reload();
  await page.waitForTimeout(2500);
  const results=[];
  async function sample(label) {
    await page.evaluate(()=>{window.__homeProbe.draws=0;window.__homeProbe.callbacks=[]});
    await page.waitForTimeout(2500);
    const r=await page.evaluate(()=>{ const p=window.__homeProbe;const a=p.callbacks.slice().sort((a,b)=>a-b);const c=document.querySelector('canvas');return {draws:p.draws,callbackMean:a.reduce((s,v)=>s+v,0)/(a.length||1),callbackP95:a[Math.floor(a.length*.95)],canvas:c?{width:c.width,height:c.height,display:getComputedStyle(c.parentElement).display}:null,viewport:[innerWidth,innerHeight],overflow:document.documentElement.scrollWidth>innerWidth,lcp:p.lcp,cls:p.cls,longCount:p.long.length}; });
    results.push({label,...r});
    await page.screenshot({path:'.playwright-cli/home-'+label+'.png'});
  }
  for (const [label,name] of [['sun','Nắng'],['rain','Mưa'],['storm','Bão'],['fog','Sương'],['night','Đêm']]) {
    await page.getByRole('button',{name,exact:true}).first().click();
    await sample(label);
  }
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.reload();await page.waitForTimeout(1200);await sample('reduced-night');
  await page.setViewportSize({width:375,height:812}); await sample('desktop-to-mobile');
  await page.setViewportSize({width:1440,height:900}); await sample('mobile-to-desktop');
  await page.setViewportSize({width:375,height:812});await page.reload();await page.waitForTimeout(1200);await sample('mobile-load');
  await page.setViewportSize({width:1440,height:900});await sample('mobile-load-to-desktop');
  await page.reload();await page.waitForTimeout(1200);await page.emulateMedia({reducedMotion:'no-preference'});
  const resources=await page.evaluate(()=>performance.getEntriesByType('resource').map(e=>({name:e.name,transfer:e.transferSize,decoded:e.decodedBodySize,type:e.initiatorType})));
  return {results,resources};
}
