/* Chỉ cache tệp công khai. Không cache API, phiên, bài làm hoặc điểm. */
const CACHE="ntb-pilot-public-v8";
const shell=["thu-nghiem.html","../js/core/layout.js?release=20261216-nav","../js/core/exam-12a1.js?release=20261216-de12","../js/core/supabase-client.js?release=20261216-auth2","../js/modules/pilot-12a1.js?release=20261216-de12"];
const exams=["../JSONDL/releases/12a1/v1/DE01_12A1_HK1_12.json","../JSONDL/data/im/DE01_A1_HK1_12_C5.png","../JSONDL/data/im/DE01_A1_HK1_12_C6.png","../JSONDL/data/im/DE01_A1_HK1_12_C14.png","../JSONDL/data/im/DE01_A1_HK1_12_C18.png","../JSONDL/releases/12a1/v1/DE02_12A1_HK1_12.json","../JSONDL/data/im/DE02_A1_HK1_12_C5.png","../JSONDL/data/im/DE02_A1_HK1_12_C6.png","../JSONDL/data/im/DE02_A1_HK1_12_C7.png","../JSONDL/data/im/DE02_A1_HK1_12_C14.png","../JSONDL/data/im/DE02_A1_HK1_12_C21.png","../JSONDL/data/im/DE02_A1_HK1_12_C22.png","../JSONDL/releases/12a1/v1/DE03_12A1_HK1_12.json","../JSONDL/data/im/DE03_A1_HK1_12_C5.png","../JSONDL/data/im/DE03_A1_HK1_12_C6.png","../JSONDL/data/im/DE03_A1_HK1_12_C14.png","../JSONDL/data/im/DE03_A1_HK1_12_C21.png","../JSONDL/data/im/DE03_A1_HK1_12_C22.png","../JSONDL/releases/12a1/v1/DE04_12A1_HK1_12.json","../JSONDL/data/im/DE04_A1_HK1_12_C1.png","../JSONDL/data/im/DE04_A1_HK1_12_C5.png","../JSONDL/data/im/DE04_A1_HK1_12_C6.png","../JSONDL/data/im/DE04_A1_HK1_12_C14.png","../JSONDL/data/im/DE04_A1_HK1_12_C21.png","../JSONDL/data/im/DE04_A1_HK1_12_C22.png","../JSONDL/releases/12a1/v1/DE05_12A1_HK1_12.json","../JSONDL/data/im/DE05_A1_HK1_12_C5.png","../JSONDL/data/im/DE05_A1_HK1_12_C6.png","../JSONDL/data/im/DE05_A1_HK1_12_C14.png","../JSONDL/data/im/DE05_A1_HK1_12_C21.png","../JSONDL/data/im/DE05_A1_HK1_12_C22.png","../JSONDL/releases/12a1/v1/DE06_12A1_HK1_12.json","../JSONDL/data/im/DE06_A1_HK1_12_C5.png","../JSONDL/data/im/DE06_A1_HK1_12_C6.png","../JSONDL/data/im/DE06_A1_HK1_12_C13.png","../JSONDL/data/im/DE06_A1_HK1_12_C14.png","../JSONDL/data/im/DE06_A1_HK1_12_C21.png","../JSONDL/data/im/DE06_A1_HK1_12_C22.png","../JSONDL/releases/12a1/v1/DE07_12A1_HK1_12.json","../JSONDL/data/im/DE07_A1_HK1_12_C5.png","../JSONDL/data/im/DE07_A1_HK1_12_C6.png","../JSONDL/data/im/DE07_A1_HK1_12_C14.png","../JSONDL/data/im/DE07_A1_HK1_12_C18.png","../JSONDL/data/im/DE07_A1_HK1_12_C21.png","../JSONDL/data/im/DE07_A1_HK1_12_C22.png","../JSONDL/releases/12a1/v1/DE08_12A1_HK1_12.json","../JSONDL/data/im/DE08_A1_HK1_12_C1.png","../JSONDL/data/im/DE08_A1_HK1_12_C5.png","../JSONDL/data/im/DE08_A1_HK1_12_C6.png","../JSONDL/data/im/DE08_A1_HK1_12_C13.png","../JSONDL/data/im/DE08_A1_HK1_12_C14.png","../JSONDL/data/im/DE08_A1_HK1_12_C18.png","../JSONDL/data/im/DE08_A1_HK1_12_C21.png","../JSONDL/data/im/DE08_A1_HK1_12_C22.png","../JSONDL/releases/12a1/v1/DE09_12A1_HK1_12.json","../JSONDL/data/im/DE09_A1_HK1_12_C5.png","../JSONDL/data/im/DE09_A1_HK1_12_C6.png","../JSONDL/data/im/DE09_A1_HK1_12_C14.png","../JSONDL/data/im/DE09_A1_HK1_12_C22.png","../JSONDL/releases/12a1/v1/DE10_12A1_HK1_12.json","../JSONDL/data/im/DE10_A1_HK1_12_C5.png","../JSONDL/data/im/DE10_A1_HK1_12_C6.png","../JSONDL/data/im/DE10_A1_HK1_12_C14.png","../JSONDL/data/im/DE10_A1_HK1_12_C22.png","../JSONDL/releases/12a1/v1/DE11_12A1_HK1_12.json","../JSONDL/data/im/DE11_A1_HK1_12_C5.png","../JSONDL/data/im/DE11_A1_HK1_12_C6.png","../JSONDL/data/im/DE11_A1_HK1_12_C14.png","../JSONDL/data/im/DE11_A1_HK1_12_C22.png","../JSONDL/releases/12a1/v1/DE12_12A1_HK1_12.json","../JSONDL/data/im/DE12_A1_HK1_12_C1.png","../JSONDL/data/im/DE12_A1_HK1_12_C5.png","../JSONDL/data/im/DE12_A1_HK1_12_C6.png","../JSONDL/data/im/DE12_A1_HK1_12_C14.png","../JSONDL/data/im/DE12_A1_HK1_12_C21.png","../JSONDL/data/im/DE12_A1_HK1_12_C22.png"];
const absolute=xs=>xs.map(x=>new URL(x,self.location.href).href);
const allowed=new Set(absolute([...shell,...exams]));
self.addEventListener("install",event=>{event.waitUntil(caches.open(CACHE).then(c=>c.addAll(absolute(shell))).then(()=>self.skipWaiting()));});
self.addEventListener("activate",event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("ntb-pilot-public-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener("message",event=>{
  if(event.data?.op!=="save-public"||!event.ports[0]||!event.source?.url||new URL(event.source.url).pathname!==new URL("./thu-nghiem.html",self.location.href).pathname)return;
  event.waitUntil(savePublic(event.ports[0]));
});
async function savePublic(port){
  const failed=[];
  try {
    const c=await caches.open(CACHE);
    const urls=absolute(exams);
    for(let i=0;i<urls.length;i+=5){
      await Promise.all(urls.slice(i,i+5).map(async url=>{
        try{
          if(await c.match(url))return;
          let res=await fetch(url,{cache:"reload"});
          if(!res.ok&&res.status>=500)res=await fetch(url,{cache:"reload"});
          const kind=res.headers.get("content-type")??"";
          if(!res.ok||(!kind.includes("json")&&!kind.startsWith("image/")))throw Error("HTTP "+res.status);
          await c.put(url,res);
        }catch(e){failed.push(new URL(url).pathname.split("/").pop()+" ("+e.message+")");}
      }));
    }
    port.postMessage({ok:failed.length===0,failed});
  }catch(e){port.postMessage({ok:false,failed:[e.message]});}
}
self.addEventListener("fetch",event=>{
  if(event.request.method!=="GET"||!allowed.has(event.request.url)||event.request.headers.has("Authorization"))return;
  event.respondWith(fetch(event.request).catch(async error=>{
    const c=await caches.open(CACHE);const hit=await c.match(event.request);if(hit)return hit;throw error;
  }));
});
