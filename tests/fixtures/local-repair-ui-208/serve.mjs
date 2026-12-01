// Synthetic-only preview. Lead runs this explicitly after integration; never starts the app or company API.
import {build} from "esbuild";
import {createServer} from "node:http";
import {fileURLToPath} from "node:url";
const port=Number(process.argv[2]??43808);
if(!Number.isSafeInteger(port)||port<1024||port>65535)throw Error("Expected a loopback port in 1024..65535");
const result=await build({entryPoints:[fileURLToPath(new URL("entry.tsx",import.meta.url))],bundle:true,write:false,outfile:"fixture.js",format:"esm",platform:"browser",jsx:"automatic",define:{"process.env.NODE_ENV":JSON.stringify("development")}});
const js=result.outputFiles.find(file=>file.path.endsWith(".js"))?.contents,css=result.outputFiles.find(file=>file.path.endsWith(".css"))?.contents;
if(!js||!css)throw Error("Fixture bundle missing");
const html='<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>CopyPaste 208 · synthetic repair fixture</title><link rel="stylesheet" href="/fixture.css"><div id="root"></div><script type="module" src="/fixture.js"></script></html>';
const server=createServer((req,res)=>{res.setHeader("Cache-Control","no-store");res.setHeader("Content-Security-Policy","default-src 'none'; script-src 'self'; style-src 'self'; img-src 'none'; connect-src 'none'; base-uri 'none'; form-action 'none'");
 if(req.url==="/"){res.writeHead(200,{"Content-Type":"text/html; charset=utf-8"});res.end(html);}
 else if(req.url==="/fixture.js"){res.writeHead(200,{"Content-Type":"text/javascript; charset=utf-8"});res.end(js);}
 else if(req.url==="/fixture.css"){res.writeHead(200,{"Content-Type":"text/css; charset=utf-8"});res.end(css);}
 else{res.writeHead(404);res.end();}
});
server.listen(port,"127.0.0.1",()=>console.log("Synthetic repair fixture: http://127.0.0.1:"+port));
for(const signal of ["SIGTERM","SIGINT"])process.on(signal,()=>server.close(()=>process.exit(0)));
