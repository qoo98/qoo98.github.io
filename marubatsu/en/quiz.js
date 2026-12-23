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
  const names = ['top left','top middle','top right','middle left','center','middle right','bottom left','bottom middle','bottom right'];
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
    const url = series ? 'https://qoo98.github.io/marubatsu/en/#five-'+(seed+1) : 'https://qoo98.github.io/#'+id;
    let solved=false;
    const prompt = node('p','Play X to win. The dashed X at '+names[old]+' disappears with your move.');
    const board = node('div','');
    board.className='puzzle';
    const status = node('p','Pick A, B or C');
    status.setAttribute('role','status');
    for (const n of cells) {
      if (open.includes(n)) {
        const choice = button('ABC'[open.indexOf(n)],()=>{
          if(series && solved) return;
          if(series && results.length===round){ results.push(n===answer); card.querySelector(".eyebrow").textContent="Board "+(round+1)+" of 5 · First tries: "+results.filter(Boolean).length+""; }
          board.querySelectorAll('button').forEach(el=>el.setAttribute('aria-pressed',String(el===choice)));
          status.textContent = n===answer ? 'Correct! '+[a,b,n].sort().map(v=>names[v]).join(', ')+' form a line.' :
            wins([old,a,b,n]) ? 'Almost! The dashed X disappears, breaking that line.' : 'Try again. Look for a line through the two solid X marks.';
          if(series && n===answer){
            solved=true;
            board.querySelectorAll('button').forEach(el=>el.disabled=true);
            if(round<4) actions.prepend(button('Next puzzle',()=>render((seed+results.length*41)%games.length)));
            else {
              status.textContent+=' First tries: '+results.filter(Boolean).length+'/5!';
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
              actions.prepend(button('Play again',route));
            }
          }
        });
        choice.setAttribute('aria-label',choice.textContent+' '+names[n]);
        board.append(choice);
      } else {
        const mark = [old,a,b].includes(n) ? node('b','×') : node('i','○');
        if (n===old) mark.style.border='2px dashed #a13c24';
        mark.setAttribute('aria-label',names[n]+(n===old?' vanishing ':' ')+mark.textContent);
        board.append(mark);
      }
    }
    const actions = node('div','');
    actions.className='actions';
    const feedback=node('div','');
    feedback.setAttribute('role','status');
    const round=series?results.length:0;
    if(!series) actions.append(button('Next puzzle',()=>{
      location.hash='x3-'+((index+41)%games.length+1);
    }));
    actions.append(button(series?'Copy challenge link':'Copy puzzle',async()=>{
      const text=(series && solved && round===4?'I scored '+results.filter(Boolean).length+'/5 in Vanishing Tic-Tac-Toe! Try my five boards → ':'Which X wins before the oldest one disappears? ')+url;
      try {
        await navigator.clipboard.writeText(text);
        feedback.textContent='Link copied without answers.';
      } catch {
        const field=node('textarea','');
        field.value=text;
        field.readOnly=true;
        field.style.width='100%';
        field.setAttribute('aria-label','Challenge text');
        feedback.replaceChildren(field);
        field.select();
      }
    }));
    while(title.nextElementSibling!==store) title.nextElementSibling.remove();
    card.querySelector('.eyebrow').textContent=series?'Board '+(round+1)+' of 5 · First tries: '+results.filter(Boolean).length+'':(index===daily()?'Daily puzzle':'Puzzle')+' · #'+(index+1)+'';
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
      if(valid) heading.textContent='Vanishing Tic-Tac-Toe · Shared five';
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
