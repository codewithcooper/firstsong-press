import test from 'node:test';
import assert from 'node:assert/strict';
import {createHandler,__resetRateLimit} from '../api/contact.js';
const valid=(overrides={})=>({name:'Jane Author',email:'jane@example.test',phone:'',package:'First Light — $999',manuscript:'Finished manuscript',message:'I have a manuscript about my family history and would like to publish it.',form_started_at:'1000000',...overrides});
function harness({clock=1010000,fetchImpl}={}){
 __resetRateLimit();const sent=[],calls=[];
 const handler=createHandler({now:()=>clock,env:{RESEND_API_KEY:'test-only-key'},logger:{error(){}},fetchImpl:fetchImpl||(async(url,init)=>{sent.push({url,init});return{ok:true,status:200};})});
 async function submit(body,ip='192.0.2.10'){
  const res={statusCode:200,headers:{},setHeader(k,v){this.headers[k]=v;},status(n){this.statusCode=n;return this;},json(v){this.body=v;return this;}};
  await handler({method:'POST',headers:{'x-forwarded-for':ip},body},res);calls.push(res);return res;
 }return{submit,sent,calls};
}
test('legitimate complete inquiry sends the existing email to the configured recipient',async()=>{
 const h=harness(),r=await h.submit(valid());assert.equal(r.statusCode,200);assert.deepEqual(r.body,{ok:true});assert.equal(h.sent.length,1);
 const e=JSON.parse(h.sent[0].init.body);assert.deepEqual(e.to,['brian@swingarmstudios.com']);assert.equal(e.reply_to,'jane@example.test');assert.match(e.subject,/First Light/);assert.match(e.text,/Message:\nI have a manuscript/);
});
test('one manuscript or church link without a marketing pitch is allowed',async()=>{
 for(const message of ['My manuscript details are at https://example.org/book.','Our church and sermon series are described at church.example.org/sermons.']){
  const h=harness(),r=await h.submit(valid({message}));assert.equal(r.statusCode,200);assert.equal(h.sent.length,1,message);
 }
});
test('honeypot silently acknowledges invalid submission without sending',async()=>{
 const h=harness(),r=await h.submit({website:'https://spam.example',name:'',email:'bad'});assert.equal(r.statusCode,200);assert.deepEqual(r.body,{ok:true});assert.equal(h.sent.length,0);
});
test('submission completed in under three seconds is silently dropped',async()=>{
 const h=harness(),r=await h.submit(valid({form_started_at:'1008001',name:''}));assert.equal(r.statusCode,200);assert.deepEqual(r.body,{ok:true});assert.equal(h.sent.length,0);
});
test('missing or malformed timestamp does not block a legitimate inquiry',async()=>{
 for(const ts of [undefined,'not-a-number']){const h=harness(),d=valid();if(ts===undefined)delete d.form_started_at;else d.form_started_at=ts;const r=await h.submit(d);assert.equal(r.statusCode,200);assert.equal(h.sent.length,1);}
});
test('three distinct links silently drop advertising spam without sending',async()=>{
 const h=harness(),r=await h.submit(valid({message:'Please review https://one.example, www.two.example and three.example/page for details.'}));assert.equal(r.statusCode,200);assert.deepEqual(r.body,{ok:true});assert.equal(h.sent.length,0);
});
test('one link plus a clear SEO or marketing pitch silently drops without sending',async()=>{
 const h=harness(),r=await h.submit(valid({message:'We offer SEO services and can help you rank on Google: https://agency.example.'}));assert.equal(r.statusCode,200);assert.deepEqual(r.body,{ok:true});assert.equal(h.sent.length,0);
});
test('duplicate representations of the same URL count once',async()=>{
 const h=harness(),r=await h.submit(valid({message:'See https://example.org/book and https://example.org/book for the manuscript.'}));assert.equal(r.statusCode,200);assert.equal(h.sent.length,1);
});
test('existing per-IP limit blocks the sixth valid inquiry with its original response',async()=>{
 const h=harness();for(let i=0;i<5;i++){const r=await h.submit(valid({message:'A distinct manuscript inquiry number '+i+'.'}));assert.equal(r.statusCode,200);}
 const r=await h.submit(valid({message:'This is the sixth valid inquiry.'}));assert.equal(r.statusCode,429);assert.deepEqual(r.body,{ok:false,error:'Too many messages. Please email brian@swingarmstudios.com directly.'});assert.equal(h.sent.length,5);
});
