import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React,{act} from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';
const out=resolve('node_modules/.cache/admin-ai-settings-language.mjs');
await build({stdin:{contents:`export { default as Page } from './resources/js/Pages/Admin/Settings/Index'; export { setAdminLanguage } from './resources/js/Shared/i18n/adminLanguage';`,resolveDir:resolve('.'),loader:'tsx'},bundle:true,format:'esm',platform:'node',packages:'external',jsx:'automatic',alias:{'@':resolve('resources/js')},outfile:out,plugins:[{name:'stubs',setup(build){build.onResolve({filter:/^@inertiajs\/react$/},()=>({path:'inertia',namespace:'stub'}));build.onResolve({filter:/^@\/Layouts\/AdminLayout$/},()=>({path:'layout',namespace:'stub'}));build.onLoad({filter:/.*/,namespace:'stub'},args=>({loader:'jsx',resolveDir:resolve('.'),contents:args.path==='layout'?`import React from 'react';export const AdminLayout=({children})=><main>{children}</main>;`:`import React from 'react';export const Head=()=>null;export const router={delete(){}};export function useForm(initial){const [data,set]=React.useState(initial);return {data,setData:(key,value)=>set(p=>({...p,[key]:value})),post(){},processing:false,errors:{}};}`}));}}]});
const {Page,setAdminLanguage}=await import(`file://${out}`);
test('AI connection feedback changes local guidance without altering key or provider response',async()=>{
 const dom=new JSDOM('<meta name="csrf-token" content="test"><div id="root"></div>',{url:'https://example.test/admin/settings'});Object.assign(globalThis,{window:dom.window,document:dom.window.document,HTMLElement:dom.window.HTMLElement,IS_REACT_ACT_ENVIRONMENT:true});
 const oldFetch=globalThis.fetch;let payload;globalThis.fetch=async(_url,options)=>{payload=JSON.parse(options.body);return {ok:true,json:async()=>({success:true,message:'Provider original response'})}};
 const {createRoot}=await import('react-dom/client');const root=createRoot(document.getElementById('root'));const button=t=>[...document.querySelectorAll('button')].find(x=>x.textContent.trim()===t);
 try{await act(async()=>root.render(React.createElement(Page,{settings:{ai_gemini_api_key_configured:true,ai_enabled:'1'},courierDrivers:{},smsDrivers:{},courierConfigured:{},smsConfigured:{}})));await act(async()=>button('AI Settings').click());
 const key=document.querySelector('#ai_gemini_api_key');const props=key[Object.keys(key).find(x=>x.startsWith('__reactProps$'))];await act(async()=>props.onChange({target:{value:'draft-key'}}));await act(async()=>button('Test Connection').click());
 assert.equal(payload.api_key,'draft-key');assert.match(document.body.textContent,/Provider original response/);assert.match(document.body.textContent,/Click "Save Settings & Credentials"/);
 await act(async()=>setAdminLanguage('bn'));assert.equal(key.value,'draft-key');assert.match(document.body.textContent,/Provider original response/);assert.match(document.body.textContent,/Key সংরক্ষণ করতে নিচের/);
 }finally{globalThis.fetch=oldFetch;await act(async()=>{setAdminLanguage('en');root.unmount()});dom.window.close();}
});
