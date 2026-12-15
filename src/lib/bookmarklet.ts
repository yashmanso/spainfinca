/**
 * The bookmarklet. It runs on the listing page in your own browser, so the anti-bot wall never sees a robot.
 * It posts the page as a normal form to this app and opens the review screen in a new tab.
 */
export function bookmarkletCode(origin: string): string {
  const js = `(()=>{const f=document.createElement('form');f.method='POST';f.action='${origin}/api/import/page';f.target='_blank';f.enctype='multipart/form-data';f.acceptCharset='utf-8';const a=(n,v)=>{const t=document.createElement('textarea');t.name=n;t.value=v;f.appendChild(t)};a('url',location.href);a('html',document.documentElement.outerHTML);a('text',document.body.innerText);f.style.display='none';document.body.appendChild(f);f.submit();setTimeout(()=>f.remove(),1000)})()`;
  return `javascript:${encodeURIComponent(js)}`;
}

