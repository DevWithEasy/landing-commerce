import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import React,{act,useState} from 'react';
import {JSDOM} from 'jsdom';
import {resolve} from 'node:path';
const out=resolve('node_modules/.cache/builder-code-language.mjs');
await build({stdin:{contents:`export { CodeEditor } from './resources/js/Builder/components/CodeEditor'; export { setAdminLanguage, useAdminLanguage } from './resources/js/Shared/i18n/adminLanguage';`,resolveDir:resolve('.'),loader:'ts'},bundle:true,format:'esm',platform:'node',packages:'external',jsx:'automatic',alias:{'@':resolve('resources/js')},outfile:out});
const {CodeEditor,setAdminLanguage,useAdminLanguage}=await import(`file://${out}`);const {EditorView}=await import('@codemirror/view');const {undo}=await import('@codemirror/commands');const h=React.createElement;
test('code editor keeps its view, selection, content and undo history across UI language switches',async()=>{
 const dom=new JSDOM('<div id="root"></div>',{url:'https://example.test/admin/builder',pretendToBeVisual:true});Object.assign(globalThis,{window:dom.window,document:dom.window.document,HTMLElement:dom.window.HTMLElement,Element:dom.window.Element,Node:dom.window.Node,MutationObserver:dom.window.MutationObserver,Window:dom.window.Window,requestAnimationFrame:dom.window.requestAnimationFrame.bind(dom.window),cancelAnimationFrame:dom.window.cancelAnimationFrame.bind(dom.window),IS_REACT_ACT_ENVIRONMENT:true});
 dom.window.Range.prototype.getClientRects = () => [];
 dom.window.Range.prototype.getBoundingClientRect = () => ({x:0,y:0,top:0,bottom:0,left:0,right:0,width:0,height:0});
 const {createRoot}=await import('react-dom/client');const root=createRoot(document.getElementById('root'));let content;
 function App(){const [value,setValue]=useState('<h1>Original</h1>');const bn=useAdminLanguage()==='bn';content=value;return h(CodeEditor,{value,onChange:setValue,language:'html',ariaLabel:bn?'নিজস্ব HTML কোড':'Custom HTML code'});}
 try{await act(async()=>root.render(h(App)));const node=document.querySelector('[aria-label="Custom HTML code"]');const view=EditorView.findFromDOM(node);assert.ok(view);await act(async()=>view.dispatch({changes:{from:4,to:12,insert:'Merchant'},selection:{anchor:12}}));const edited=content;const cursor=view.state.selection.main.anchor;await act(async()=>setAdminLanguage('bn'));assert.equal(document.querySelector('[aria-label="নিজস্ব HTML কোড"]'),node);assert.equal(EditorView.findFromDOM(node),view);assert.equal(content,edited);assert.equal(view.state.selection.main.anchor,cursor);await act(async()=>{assert.equal(undo(view),true);});assert.equal(content,'<h1>Original</h1>');}finally{await act(async()=>{setAdminLanguage('en');root.unmount();});dom.window.close();}
});
