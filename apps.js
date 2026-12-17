// Featured cards work offline. Surface future public Pages apps on this same host.
;(()=>{
  if(location.hostname!=='mwmeyers03.github.io')return
  const known=new Set(['mwmeyers03.github.io','acousticlens-webdsp',...Array.from(document.querySelectorAll('[data-app]'),a=>a.dataset.app)])
  const box=document.getElementById('more-apps')
  async function discover(){
    for(let page=1;page<=10;page++){
      const url='https://api.github.com/users/mwmeyers03/repos?type=owner&sort=updated&per_page=100&page='+page
      const res=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer'})
      if(!res.ok)return
      const list=await res.json()
      if(!Array.isArray(list))return
      for(const r of list){
        if(!r.has_pages||r.private!==false||r.archived||r.disabled||r.fork||known.has(r.name.toLowerCase()))continue
        if(!/^[a-z0-9][a-z0-9._-]*$/i.test(r.name)||r.owner?.login!=='mwmeyers03')continue
        const path=new URL('/'+r.name+'/',location.origin)
        if(r.homepage&&r.homepage.replace(/\/$/,'')!==path.href.slice(0,-1))continue
        const a=document.createElement('a')
        a.href=path.href
        a.textContent=r.name.replace(/[-_]+/g,' ').replace(/\b\w/g,c=>c.toUpperCase())
        box.append(a);box.hidden=false;known.add(r.name.toLowerCase())
      }
      if(list.length<100)return
    }
  }
  discover().catch(()=>{})
})()
