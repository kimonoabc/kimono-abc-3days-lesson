'use strict';
// Keep scene and step links shared before the archive was split into pages.
(()=>{const p=new URLSearchParams(location.hash.slice(1));if(p.has('lesson')||p.has('t')){const id=p.get('lesson')||(p.has('t')?'kimono':'juban');if(['juban','kimono','nagoya'].includes(id))location.replace(id+'.html'+location.hash);}})();
