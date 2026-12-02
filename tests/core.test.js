import test from "node:test";import assert from "node:assert/strict";import {parseDeck,normalizeSlide,sourcesFrom,warnings,example,deckPrompt,materialDeck} from "../bundle/core.js";
test("source ids normalized",()=>assert.deepEqual(normalizeSlide({title:"x",refs:[1,1,0,-1,4,"2"],bullets:["a"]},2).refs,[1,2]));
test("invalid or truncated deck rejected",()=>{assert.throws(()=>parseDeck('{"slides":[]}',[],5));assert.throws(()=>parseDeck('{',[],5));});
test("valid sample",()=>{const d=parseDeck(JSON.stringify(example),example.sources,4);assert.equal(d.slides.length,4);assert.equal(warnings(d.slides),0)});
test("missing source flagged",()=>assert.equal(warnings([{layout:"argument",title:"t",refs:[],bullets:[]}]),1));
test("sources and prompts",()=>{assert.deepEqual(sourcesFrom("a\n\nb"),["a","b"]);assert.match(deckPrompt("topic","audience",5,["test"]),/"id":1/)});
test("manual draft preserves source provenance and never fabricates findings",()=>{const src=Array.from({length:60},(_,i)=>"source "+(i+1));const d=materialDeck("topic","review",5,src);assert.equal(d.slides.length,5);assert.match(d.slides[0].takeaway,/非 AI/);assert.deepEqual(d.slides.flatMap(s=>s.refs),src.map((_,i)=>i+1));assert.deepEqual(d.sources,src);assert.throws(()=>materialDeck("","review",5,src));});
