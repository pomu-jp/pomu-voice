'use strict';
const prefix='pomu-voice-web-';
const assets={"app.js": "b4b397c95fe688beb646c43c9e287c1a85a54da82a9d07b76aabd9920ae04d38", "brand.png": "52c250d7f4eafcf06fc4cb76dfbb37fe71b7551f152b883a2e8af0750491f3d8", "icon-192.png": "ec5941862e952da0003bd89d5024f27fa55eeda2656a9137fe80ba351cb25332", "icon-512.png": "e60ef412d8d4cbea6d9c6ae8e5416df42aabe815e5ca8a1838e17c96a4daaa3d", "index.html": "de4f4a38857cf9237a6589367941cdb00bd29439ad4f35807fb3cf831af125a3", "manifest.webmanifest": "386ae2d9960cfec09dc81a8bd1ad061b226a0311c4fb17fcad1316a50a60b605", "model.bin": "51a5da3797b4dea06be4816d88ff15c99bc05364f32ddcd54a2eeb8a9560fc8c", "readings.bin": "dd85d518a98c919dd84751cc664831d100bd782f7a80a61dee45f3f248e65804", "recognizer.js": "d3f8b7d22b6e10e760214c85ad49d98b6d331c0f4bc8013eda6c83abbe1d073a", "site.css": "e3ebd5fbd4a92107cd763462c991cd0dd30cf70044fcd8ecb99de7da720acb68"};
const name=prefix+'9d2f00db8769309d6a';
const absolute=file=>new URL(file,self.registration.scope).href;
async function digest(r){
    const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',await r.clone().arrayBuffer()));
    return Array.from(bytes,v=>v.toString(16).padStart(2,'0')).join('');
}
// A CDN may briefly serve two different releases for the same filename.
// Request the expected bytes by version, then retry the plain URL once.
// Never activate a partial download or discard the last working build.
async function verified(url,hash){
    const keyed=new URL(url);
    keyed.searchParams.set('v',hash.slice(0,16));
    for(const location of [keyed.href,url]){
        try{
            const r=await fetch(location,{cache:'no-store',credentials:'omit'});
            if(r.ok&&await digest(r)===hash)return r;
        }catch{}
    }
    throw new Error('Missing asset '+new URL(url).pathname);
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
                response=await verified(url,hash);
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
        const fresh=await verified(absolute(file),assets[file]);
        await cache.put(absolute(file),fresh.clone());return fresh;
    })());
});
