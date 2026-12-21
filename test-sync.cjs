const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http');
const html=fs.readFileSync(__dirname+'/index.html');
const server=http.createServer((req,res)=>{res.setHeader('Content-Type','text/html;charset=utf-8');res.end(html)});
(async()=>{
 await new Promise(done=>server.listen(0,'127.0.0.1',done));
 const link='http://127.0.0.1:'+server.address().port;
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{
 const ctx=await b.newContext({acceptDownloads:true}),a=await ctx.newPage(),c=await ctx.newPage(),errors=[];
 for(const p of [a,c]){p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(4000);await p.goto(link)}
 assert(await a.evaluate(()=>{
   const v=blank(),k=keys[0],list=bank[k].slice(1).reverse(),id=list[3];
   v.rounds[k]=round(list);v.rounds[k].at=3;
   v.rounds[k].results[id]=Q[id].a;v.notes[id]='saved';
   const next=validateState(v),r=next.rounds[k];
   return r.list.join()===bank[k].join()&&r.list[r.at]===id&&r.results[id]===Q[id].a&&next.notes[id]==='saved'
 }));
 console.log('PASS chapter additions and reordering');
 const broken='{"history":[\n  "旧存档"';
 await a.evaluate(s=>localStorage.setItem(noteKey,s),broken);await a.reload();
 assert(await a.evaluate(()=>protectedLoad));await a.evaluate(()=>{toggleStar(ids[0]);settings()});
 const dl=a.waitForEvent('download');await a.getByText('导出原始存档',{exact:true}).click();
 assert.equal(fs.readFileSync(await (await dl).path(),'utf8'),broken);
 assert.equal(await a.evaluate(()=>localStorage.getItem(noteKey)),broken);
 console.log('PASS raw recovery and write protection');
 await a.evaluate(()=>localStorage.clear());await a.reload();await c.reload();
 await a.evaluate(()=>{navigator.locks.request(noteKey,()=>new Promise(resolve=>window.releaseTestLock=resolve))});
 await a.waitForFunction(()=>!!window.releaseTestLock);
 await Promise.all([a,c].map((p,i)=>p.evaluate(i=>{
  const r=current();r.at=i;const id=activeId();for(const x of Q[id].a)pick(x);submit();toggleStar(id);
  db.notes[id]='memo-'+i;save();
 },i)));
 await a.evaluate(()=>releaseTestLock());
 await Promise.all([a,c].map(p=>p.waitForFunction(()=>db.history.length===2&&Object.keys(db.fav).length===2&&Object.keys(db.notes).length===2&&Object.keys(current().results).length===2)));
 for(const [i,p] of [a,c].entries())assert.equal(await p.evaluate(()=>current().at),i);
 console.log('PASS overlapping history, favorites, notes, results, independent cursors');
 await a.evaluate(()=>note(ids[2]));await a.locator('#noteText').fill('A pending');
 await c.evaluate(()=>{db.notes[ids[2]]='B wrote';toggleStar(ids[3]);return scheduled});
 await a.waitForFunction(()=>db.fav[ids[3]]);
 await a.getByText('保存笔记',{exact:true}).click();
 assert.equal(await a.locator('#noteText').inputValue(),'A pending');assert.match(await a.locator('dialog .muted').innerText(),/B wrote/);
 await a.locator('#noteText').fill('A + B');await a.getByText('保存笔记',{exact:true}).click();
 await c.waitForFunction(()=>db.notes[ids[2]]==='A + B'&&db.fav[ids[3]]);
 console.log('PASS conflict while editing');
 await c.evaluate(()=>localStorage.removeItem(noteKey));
 await a.waitForFunction(()=>!db.history.length&&!Object.keys(db.notes).length);
 await a.evaluate(()=>{toggleStar(ids[4]);return scheduled});
 assert.equal(await a.evaluate(()=>JSON.parse(localStorage.getItem(noteKey)).history.length),0);
 await c.reload();await c.evaluate(()=>localStorage.clear());
 await a.waitForFunction(()=>!Object.keys(db.fav).length);
 await c.reload();
 await a.evaluate(()=>{toggleStar(ids[4]);return scheduled});
 await c.waitForFunction(()=>db.fav[ids[4]]);
 await c.evaluate(()=>{db=blank();return save(true)});
 await a.waitForFunction(()=>!!db.epoch&&!Object.keys(db.fav).length);
 console.log('PASS removeItem, clear and application reset');
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
