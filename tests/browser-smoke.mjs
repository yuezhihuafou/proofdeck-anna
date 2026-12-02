import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile,mkdtemp,readdir} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join,resolve,extname} from "node:path";
import {spawn,execFileSync} from "node:child_process";
const root=resolve("bundle"),tmp=await mkdtemp(join(tmpdir(),"proofdeck-smoke-")),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const server=createServer(async(req,res)=>{try{const url=new URL(req.url,"http://localhost");const path=resolve(root,"."+url.pathname);if(!path.startsWith(root+"/")&&path!==root)throw Error();const file=path===root?join(root,"index.html"):path;res.setHeader("Content-Type",({".js":"text/javascript",".html":"text/html",".css":"text/css"})[extname(file)]||"application/octet-stream");res.end(await readFile(file))}catch{res.statusCode=404;res.end("not found")}});
await new Promise(r=>server.listen(0,"127.0.0.1",r));const port=server.address().port;
const chrome=spawn(process.env.CHROME||"/usr/bin/google-chrome",["--headless=new","--no-sandbox","--disable-dev-shm-usage","--remote-debugging-port=0","--user-data-dir="+tmp,"about:blank"],{stdio:"ignore"});
let ws;try{
let debugPort;for(let i=0;i<100;i++){try{debugPort=Number((await readFile(join(tmp,"DevToolsActivePort"),"utf8")).split("\n")[0]);break}catch{await sleep(100)}}assert(debugPort);
const targets=await(await fetch("http://127.0.0.1:"+debugPort+"/json/list")).json();ws=new WebSocket(targets.find(x=>x.type==="page").webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
let id=0;const pending=new Map(),errors=[];ws.onmessage=e=>{const v=JSON.parse(e.data);if(v.id&&pending.has(v.id)){const [r,j]=pending.get(v.id);pending.delete(v.id);v.error?j(Error(v.error.message)):r(v.result)}if(v.method==="Runtime.exceptionThrown")errors.push(v.params.exceptionDetails.text)};
const call=(method,params={})=>new Promise((r,j)=>{pending.set(++id,[r,j]);ws.send(JSON.stringify({id,method,params}))});
const js=async expression=>{const r=await call("Runtime.evaluate",{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
await call("Runtime.enable");await call("Page.enable");await call("Page.setDownloadBehavior",{behavior:"allow",downloadPath:tmp});await call("Emulation.setDeviceMetricsOverride",{width:1100,height:740,deviceScaleFactor:1,mobile:false});await call("Page.navigate",{url:"http://127.0.0.1:"+port+"/index.html"});for(let i=0;i<50;i++){if(await js("document.querySelector('#connection')?.textContent==='未连接 Anna'"))break;await sleep(100)}
assert.equal(await js("document.querySelector('#generate').disabled"),true);await js("document.querySelector('#sample').click()");assert.equal(await js("document.querySelectorAll('.thumb').length"),4);
await js("document.querySelector('#topic').value='Manual evidence test';document.querySelector('#source').value='Original evidence one\\nOriginal evidence two';document.querySelector('#count').value='5';document.querySelector('#manual').click()");assert.equal(await js("document.querySelectorAll('.thumb').length"),5);assert.match(await js("document.querySelector('#status').textContent"),/非 AI 生成/);assert.match(await js("document.querySelector('#canvas').innerText"),/材料整理稿/);await js("document.querySelector('#sample').click()");
await js("document.querySelectorAll('.thumb')[1].click(); document.querySelector('#slideTitle').value='Edited proof'; document.querySelector('#slideTitle').dispatchEvent(new Event('input'))");assert.equal(await js("document.querySelector('.headline').textContent"),"Edited proof");
for(const width of [1440,1024,768,390]){await call("Emulation.setDeviceMetricsOverride",{width,height:900,deviceScaleFactor:1,mobile:width<500});await sleep(100);assert.equal(await js("document.documentElement.scrollWidth-document.documentElement.clientWidth"),0,"overflow at "+width)}
await js("document.querySelector('#theme').value='paper';document.querySelector('#theme').dispatchEvent(new Event('change'));document.querySelector('#export').click()");
let ppt;for(let i=0;i<80;i++){ppt=(await readdir(tmp)).find(x=>x.endsWith(".pptx"));if(ppt)break;await sleep(100)}assert(ppt,"PPTX file not created");const path=join(tmp,ppt);execFileSync("unzip",["-t",path]);const xml=execFileSync("unzip",["-p",path,"ppt/slides/slide2.xml"],{encoding:"utf8"});assert(xml.includes("Edited proof"));assert(xml.includes("a:t"));const notes=execFileSync("unzip",["-p",path,"ppt/notesSlides/notesSlide2.xml"],{encoding:"utf8"});assert(notes.includes("视觉"));assert.deepEqual(errors,[]);console.log("PASS: sample, editable preview, 4 responsive widths, actual PPTX download, ZIP/XML/notes; no uncaught errors. Anna host absent by design in this local test.");
}finally{ws?.close();chrome.kill();server.close()}

