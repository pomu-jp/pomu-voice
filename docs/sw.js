'use strict';
const prefix='pomu-voice-web-';
const assets={"app.js": "d48c721e826a0075fc496a6e7e81e896850f24960241e22d9abcf2591f282ef5", "brand.png": "52c250d7f4eafcf06fc4cb76dfbb37fe71b7551f152b883a2e8af0750491f3d8", "icon-192.png": "ec5941862e952da0003bd89d5024f27fa55eeda2656a9137fe80ba351cb25332", "icon-512.png": "e60ef412d8d4cbea6d9c6ae8e5416df42aabe815e5ca8a1838e17c96a4daaa3d", "index.html": "93c8e690cb66de9ab29ac6f4885f034a398b936efaf58672647b18efba9fe8f9", "manifest.webmanifest": "386ae2d9960cfec09dc81a8bd1ad061b226a0311c4fb17fcad1316a50a60b605", "model.bin": "51a5da3797b4dea06be4816d88ff15c99bc05364f32ddcd54a2eeb8a9560fc8c", "readings.bin": "dd85d518a98c919dd84751cc664831d100bd782f7a80a61dee45f3f248e65804", "recognizer.js": "d3f8b7d22b6e10e760214c85ad49d98b6d331c0f4bc8013eda6c83abbe1d073a", "site.css": "7cd0a3d23c4dfd270938ee1e647ce52d3ca14a9c4f6960f6b4a178a24af025fa"};
const name=prefix+'765356e82a4b7f4f0b';
const absolute=file=>new URL(file,self.registration.scope).href;
async function digest(r){
    const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',await r.clone().arrayBuffer()));
    return Array.from(bytes,v=>v.toString(16).padStart(2,'0')).join('');
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
    const cache=await caches.open(name);
    const last=(await caches.keys()).filter(k=>k.startsWith(prefix)&&k!==name).pop();
    const old=last?await caches.open(last):null;
    try{
        for(const [file,hash] of Object.entries(assets)){
            const url=absolute(file);
            let response=await old?.match(url);
            if(!response||await digest(response)!==hash){
                response=await fetch(url,{cache:'no-store',credentials:'omit'});
                if(!response.ok||await digest(response)!==hash)throw new Error('Incomplete release '+file);
            }
            await cache.put(url,response);
        }
    }catch(err){await caches.delete(name);throw err}
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
    await self.clients.claim();
    for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==name)await caches.delete(k);
})()));
self.addEventListener('fetch',e=>{
    const url=new URL(e.request.url);
    if(e.request.method!=='GET'||!url.href.startsWith(self.registration.scope))return;
    const file=url.pathname.slice(new URL(self.registration.scope).pathname.length)||'index.html';
    if(!Object.hasOwn(assets,file))return;
    e.respondWith((async()=>{
        const cache=await caches.open(name);
        const r=await cache.match(absolute(file));
        if(r)return r;
        const fresh=await fetch(absolute(file),{cache:'no-store'});
        if(!fresh.ok||await digest(fresh)!==assets[file])return Response.error();
        await cache.put(absolute(file),fresh.clone());return fresh;
    })());
});
