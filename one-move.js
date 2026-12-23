(() => {
  const card = document.getElementById('one-move');
  if (!card) return;
  const lines = ['012','345','678','036','147','258','048','246'];
  const wins = marks => lines.some(line => [...line].every(n => marks.includes(+n)));
  const cells = Array.from({length:9}, (_,i)=>i);
  const games = [];
  // Six alternating placements. Neither player has won. The oldest X expires.
  for (const old of cells) for (const a of cells) for (const b of cells) {
    if (a >= b || [a,b].includes(old) || wins([old,a,b])) continue;
    const rest = cells.filter(n=>![old,a,b].includes(n));
    for (const i of rest) for (const j of rest) for (const k of rest) {
      if (i>=j || j>=k || wins([i,j,k])) continue;
      const open = rest.filter(n=>![i,j,k].includes(n));
      const answer = open.find(n=>wins([a,b,n]));
      if (answer === undefined) continue;
      games.push({old,a,b,open,answer});
    }
  }
  const node = (tag,text) => Object.assign(document.createElement(tag),{textContent:text});
  const button = (label,fn) => Object.assign(node('button',label),{type:'button',onclick:fn});
  const names = ['左上','上の中央','右上','左の中央','中央','右の中央','左下','下の中央','右下'];
  const title = card.querySelector('h2');
  const store = card.querySelector('.cta').parentElement;
  const daily = () => Math.floor((Date.now()+9*3600000)/86400000)*41 % games.length;
  const series=card.hasAttribute('data-series');
  const heading=document.querySelector('h1');
  const initialHeading=heading?.textContent;
  let seed, results;
  function render(index) {
    const {old,a,b,open,answer} = games[index];
    const id = 'x3-' + (index+1);
    const url = series ? 'https://qoo98.github.io/marubatsu/#five-'+(seed+1) : 'https://qoo98.github.io/#'+id;
    let solved=false;
    const prompt = node('p','あなたは×。どこに置けば今すぐ勝てる？ 点線の×（'+names[old]+'）は次の手で消えます。');
    const board = node('div','');
    board.className='puzzle';
    const status = node('p','A・B・Cをタップして答え合わせ');
    status.setAttribute('role','status');
    for (const n of cells) {
      if (open.includes(n)) {
        const choice = button('ABC'[open.indexOf(n)],()=>{
          if(series && solved) return;
          if(series && results.length===round){ results.push(n===answer); card.querySelector(".eyebrow").textContent="第"+(round+1)+"問 / 5問 · 初回正解 "+results.filter(Boolean).length+"問"; }
          board.querySelectorAll('button').forEach(el=>el.setAttribute('aria-pressed',String(el===choice)));
          status.textContent = n===answer ? '正解！ '+[a,b,n].sort().map(v=>names[v]).join('・')+'に×が並びます。' :
            wins([old,a,b,n]) ? '惜しい！ 点線の×が消えるので、その列はそろいません。' : 'もう一度！ 点線以外の×を結ぶ列を探してみて。';
          if(series && n===answer){
            solved=true;
            board.querySelectorAll('button').forEach(el=>el.disabled=true);
            if(round<4) actions.prepend(button('次の問題',()=>render((seed+results.length*41)%games.length)));
            else {
              status.textContent+=' 初回正解は5問中'+results.filter(Boolean).length+'問！';
              if(typeof navigator.share==='function'){
                const score=results.filter(Boolean).length;
                const text=document.documentElement.lang==='en'
                  ? 'I got '+score+'/5 on my first tries. Can you beat me?'
                  : '消える○×、初回正解は5問中'+score+'問。同じ5問で勝負しよう！';
                actions.prepend(button(document.documentElement.lang==='en'?'Challenge a friend':'友達に挑戦状を送る',async()=>{
                  try { await navigator.share({text,url}); }
                  catch(error){
                    if(error.name!=='AbortError') feedback.textContent=document.documentElement.lang==='en'
                      ? 'Use Copy challenge link to share.' : '「同じ5問をコピー」から共有できます。';
                  }
                }));
              }
              actions.prepend(button('もう一度',route));
            }
          }
        });
        choice.setAttribute('aria-label',choice.textContent+' '+names[n]);
        board.append(choice);
      } else {
        const mark = [old,a,b].includes(n) ? node('b','×') : node('i','○');
        if (n===old) mark.style.border='2px dashed #a13c24';
        mark.setAttribute('aria-label',names[n]+(n===old?' 消える':' ')+mark.textContent);
        board.append(mark);
      }
    }
    const actions = node('div','');
    actions.className='actions';
    const feedback=node('div','');
    feedback.setAttribute('role','status');
    const round=series?results.length:0;
    if(!series) actions.append(button('次の問題',()=>{
      location.hash='x3-'+((index+41)%games.length+1);
    }));
    actions.append(button(series?'同じ5問をコピー':'同じ問題をコピー',async()=>{
      const text=(series && solved && round===4?'消える○×、初回正解は5問中'+results.filter(Boolean).length+'問！ 同じ5問に挑戦 → ':'消える○×、次の一手で勝てるのはどこ？ ')+url;
      try {
        await navigator.clipboard.writeText(text);
        feedback.textContent='答えを含まないリンクをコピーしました。';
      } catch {
        const field=node('textarea','');
        field.value=text;
        field.readOnly=true;
        field.style.width='100%';
        field.setAttribute('aria-label','問題の共有文');
        feedback.replaceChildren(field);
        field.select();
      }
    }));
    while(title.nextElementSibling!==store) title.nextElementSibling.remove();
    card.querySelector('.eyebrow').textContent=series?'第'+(round+1)+'問 / 5問 · 初回正解 '+results.filter(Boolean).length+'問':(index===daily()?'今日の一手':'一手クイズ')+' · 第'+(index+1)+'問';
    store.before(prompt,board,status,actions,feedback);
  }
  function route() {
    if(series){
      const fixed=/^#five-([1-9]\d{0,3})$/.exec(location.hash);
      seed=fixed && +fixed[1]<=games.length ? +fixed[1]-1 : (daily()*5)%games.length;
      results=[];
      const valid=fixed && +fixed[1]<=games.length;
      const language=document.querySelector('a[hreflang]');
      if(language) language.hash=valid ? fixed[0] : '';
      heading.textContent=initialHeading;
      if(valid) heading.textContent='消える○×ゲーム｜共有の5問';
      render(seed);
      return;
    }
    const match=/^#x3-([1-9]\d{0,4})$/.exec(location.hash);
    if (match && +match[1]<=games.length) {
      render(+match[1]-1);
      card.scrollIntoView();
    } else render(daily());
  }
  route();
  window.addEventListener('hashchange',route);
})();
