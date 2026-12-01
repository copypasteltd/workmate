
'use strict';
const net=require('node:net'),tls=require('node:tls'),dns=require('node:dns'),cp=require('node:child_process');
const {syncBuiltinESMExports}=require('node:module');
const {promisify}=require('node:util');
const ok=h=>typeof h==='string'&&['127.0.0.1','localhost','::1','[::1]'].includes(h.toLowerCase());
const reject=()=>{throw new Error('NATIVE_QA_EXTERNAL_CONNECTION_BLOCKED')};
function hostOf(args){let a=args[0];if(Array.isArray(a))return hostOf(a);if(a&&typeof a==='object'){if(a.path)return null;return a.host||a.hostname||'localhost'}if(typeof a==='number')return typeof args[1]==='string'?args[1]:'localhost';return null;}
for(const proto of [net.Socket.prototype]){const fn=proto.connect;proto.connect=function(...args){const h=hostOf(args);if(h&&!ok(h))reject();return fn.apply(this,args)}}
const connect=tls.connect;tls.connect=function(...args){const h=hostOf(args);if(h&&!ok(h))reject();return connect.apply(this,args)};
const lookup=dns.lookup;dns.lookup=function(h,...args){if(!ok(h))reject();return lookup.call(this,h,...args)};
const resolve=dns.promises.lookup;dns.promises.lookup=async function(h,...args){if(!ok(h))reject();return resolve.call(this,h,...args)};
if(globalThis.fetch){const fetch=globalThis.fetch;globalThis.fetch=function(input,...args){const u=new URL(typeof input==='string'||input instanceof URL?input:input.url);if(!ok(u.hostname))reject();return fetch.call(this,input,...args)}}
const blocked=/(^|[\\/\s])(docker|podman|wsl|wslhost|vagrant|virsh|qemu[^\\/\s]*|codex|claude|gemini)(\.exe|\.cmd|\.bat)?($|[\s])/i;
const checkCommand=command=>{if(blocked.test(String(command)))throw new Error('NATIVE_QA_VIRTUALIZATION_OR_BUSINESS_AI_BLOCKED')};
for(const name of ['spawn','spawnSync','execFile','execFileSync','exec','execSync']){const fn=cp[name];const wrapped=function(command,...args){checkCommand(command);return fn.call(this,command,...args)};if(typeof fn[promisify.custom]==='function')Object.defineProperty(wrapped,promisify.custom,{value:function(command,...args){checkCommand(command);return fn[promisify.custom].call(this,command,...args)}});cp[name]=wrapped;}
syncBuiltinESMExports();
