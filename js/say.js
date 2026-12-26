/* 소리로 듣기: 교재 글을 말로 읽기 좋게 다듬는다 (화면 글은 그대로) */
(function(g){
const D='영일이삼사오육칠팔구',U=['','십','백','천'],B=['','만','억','조'];
function num(n){n=String(n).replace(/^0+(?=\d)/,'');if(n=='0')return'영';if(n.length>13)return[...n].map(c=>D[c]).join('');let o='';
 for(let b=Math.ceil(n.length/4)-1;b>=0;b--){const s=n.slice(Math.max(0,n.length-4*b-4),n.length-4*b);let t='';[...s].forEach((c,i)=>{const p=s.length-1-i;if(c!='0')t+=(c=='1'&&p?'':D[c])+U[p]});if(t)o+=(b==1&&t=='일'&&!o?'':t)+B[b]}return o}
const N1=['','한','두','세','네','다섯','여섯','일곱','여덟','아홉'],N10=['','열','스물','서른','마흔','쉰','예순','일흔','여든','아흔'];
const nat=n=>{n=+n;return n==20?'스무':n>0&&n<100?N10[n/10|0]+N1[n%10]:num(n)};
const LT={A:'에이',B:'비',C:'씨',D:'디',E:'이',F:'에프',G:'지',H:'에이치',I:'아이',J:'제이',K:'케이',L:'엘',M:'엠',N:'엔',O:'오',P:'피',Q:'큐',R:'알',S:'에스',T:'티',U:'유',V:'브이',W:'더블유',X:'엑스',Y:'와이',Z:'제트'};
const JM={'ㄱ':'기역','ㄴ':'니은','ㄷ':'디귿','ㄹ':'리을','ㅁ':'미음','ㅂ':'비읍','ㅅ':'시옷','ㅇ':'이응','ㅈ':'지읒','ㅊ':'치읓'},CI='㉠㉡㉢㉣㉤㉥㉦㉧㉨㉩',CJ=Object.values(JM);
const OR=['열한째','열두째','열셋째','열넷째','열다섯째'];
function say(s){
 s=' '+s+' ';
 s=s.replace(/\s문\s*\d+(?:\s*,\s*\d+)*\s*$/,' ').replace(/\d{2,}(?:다카|다|누|두|도|마)\d+/g,'').replace(/(?:대판|\(\s*(?:대|판)(?=[\s.,)\d]))[\s\d.,)판다]*?(?=\(?[가-힣]{2}|\(|$)/g,'. ').replace(/\(\s*\./g,'.').replace(/\bQ\b\s*(?:\d\)|\.)?/g,'질문, ');
 s=s.replace(/(?<=[가-힣)])\d{1,3}\)(?=\s*$)/,' ').replace(/\(\s*대(?:판|결)?\s*\.?\s*(?=$|다만|그러나|따라서)/g,'. ').replace(/\(\s*(?:후술|전술)함?\s*\)?/g,' ').replace(/제 ?(\d+) (관|절|장|편|자(?=[ 에를의가는와]))/g,'제$1$2').replace(/\bby\b/g,' ').replace(/×/g,' 엑스 ').replace(/[㉪-㉭]/g,c=>' '+'카타파하'['㉪㉫㉬㉭'.indexOf(c)]+', ').replace(/[：;]/g,', ');
 s=s.replace(/CHAP\s*T?\s*ER/g,'챕터').replace(/([⑪-⑮])/g,c=>' '+OR[c.charCodeAt(0)-0x246A]+', ').replace(/[㉠-㉩]/g,c=>' '+CJ[CI.indexOf(c)]+', ').replace(/[ⅠⅡⅢⅣⅤⅥⅦ]\.?/g,c=>' '+('ⅠⅡⅢⅣⅤⅥⅦ'.indexOf(c[0])+1)+'. ').replace(/[ⅰⅱⅲ]\.?/g,c=>' '+('ⅰⅱⅲ'.indexOf(c[0])+1)+'. ');
 s=s.replace(/\(([ㄱ-ㅊ])\)\s*/g,(m,c)=>JM[c]?JM[c]+', ':' ').replace(/^\s*ㅁ\s*(?=판례)/,' ').replace(/[ㄱ-ㅎㅏ-ㅣ]+/g,' ');
 s=s.replace(/\(\s*(필수|가능)\s*\.?\s*\)?\s*\.?/g,', $1. ').replace(/不\s*,?\s*가능/g,' 불가능').replace(/不/g,' 불가 ').replace(/有/g,' 있음 ').replace(/無/g,' 없음 ').replace(/[一-龥]/g,' ');
 s=s.replace(/^\s*[).,:]+\s*/,' ').replace(/\bor\b|or(?=[^a-z])/g,' 또는 ').replace(/but/g,'. 그러나 ').replace(/\bvs\b/g,' 대 ').replace(/\bif\b/g,' 만약 ').replace(/\bex\b\.?/g,' 예를 들어 ').replace(/\bonly\b/g,' 오직 ').replace(/\bmax\b/g,' 최대 ');
 s=s.replace(/(다|음|함)\s?\d{1,3}\)?(?=\s*(?:\.|$))/g,'$1').replace(/(\d\s*[조항호]) (가|이|은|는|를|을|에|의|와|과|로)(?=[ ,.])/g,'$1$2');
 s=s.replace(/((?:19|20)\d\d)\s*\.\s*(\d{1,2})\s*\.\s*(\d{1,2})\s*\.?(?!\d)/g,'$1년 $2월 $3일 ').replace(/(\d)\s*\+\s*(?=\d)/g,'$1 더하기 ');
 s=s.replace(/§\s*(\d+)/g,'제$1조').replace(/\(\s*=\s*/g,'(').replace(/\s*=\s*/g,', 곧 ').replace(/\s*\+\s*/g,', 그리고 ').replace(/%/g,' 퍼센트').replace(/[▶□↳|_〉$ㆍ⋅÷]/g,s2=>/[ㆍ⋅]/.test(s2)?', ':' ');
 s=s.replace(/(\d)\s*[~\-–]\s*제?(?=\d)/g,(m,a)=>a+'에서 ').replace(/(조|항|호|년|월|일|명|주|째,?|천)\s*[~–]\s*/g,(m,a)=>a.replace(',','')+'부터 ').replace(/[~–]/g,' ').replace(/\s-\s/g,', ').replace(/(?<=[가-힣A-Z])-(?=[\dA-Z])/g,' ').replace(/-/g,' ');
 s=s.replace(/([!?])[!?]+/g,'$1');
 /* 떨어진 토씨 붙이기 */
 s=s.replace(/(?<=[가-힣)]) (을|를|은|는|에|에서|에게|에는|으로|의|과|와|로|에 한해서|이나|이다|이며|이고|이라|이라고|이어야|인|적|들|들이|들은|들의) (?=[가-힣(])/g,(m,a)=>a+' ').replace(/(?<=^\s*(?:\d+\.\s*)?)([가-힣]) ([가-힣])(?=\s*$)/,'$1$2');
 s=s.replace(/ (엑스|오)\.\s*/g,', $1. ');
 /* 조문·숫자 */
 s=s.replace(/(\d)\s*,\s*(?=\d{3}(?!\d))/g,'$1').replace(/(\d+)\s*조\s*의\s*(\d+)/g,'$1조의$2').replace(/(\d+)\.(\d+)(?!\.?\d)/g,(m,a,b)=>num(a)+'점 '+[...b].map(c=>D[c]).join(''));
 s=s.replace(/(\d+)번째/g,(m,a)=>(a=='1'?'첫':a.length>2?num(a):nat(a))+' 번째');
 s=s.replace(/(\d+)\s*(명|개(?!월|년)|가지|살|시간|시(?=[가-힣 ]?(?:부터|까지|에|전|이))|배(?=[가-힣 ])|군데|번(?!지|호|\d)|차례|달)/g,(m,a,b)=>(b=='배'||a.length>2?num(a):nat(a))+' '+b);
 s=s.replace(/6\s*월/g,(m,o,t)=>/\d/.test(t[o-1]||'')?m:'유월').replace(/10\s*월/g,(m,o,t)=>/\d/.test(t[o-1]||'')?m:'시월');
 s=s.replace(/(\d+)(?=\s*(천만|만|억|천|백))/g,(m,a)=>a=='1'?'일':num(a)).replace(/\d+/g,m=>num(m));
 s=s.replace(/[A-Z]/g,c=>LT[c]).replace(/[a-z]+/g,m=>[...m.toUpperCase()].map(c=>LT[c]).join(''));
 /* 괄호는 짧은 쉼으로 */
 s=s.replace(/\s*[()]+\s*/g,(m,o,t)=>/^\s*(?:을|를|은|는|이|가|의|에|에서|으로|로|과|와|도|만|라|인|이다|이고|이며)(?=[\s,.]|$)/.test(t.slice(o+m.length))?'':', ');
 s=s.replace(/\s+/g,' ').replace(/ ([,.?!])/g,'$1').replace(/([.?!])[,.\s]*(?=[,.])/g,'$1').replace(/,(?:\s*,)+/g,',').replace(/,\s*([.?!])/g,'$1').replace(/([.?!])\s*,/g,'$1').replace(/\.(?:\s*\.)+/g,'.').replace(/([,.?!])(?=[^\s,.?!])/g,'$1 ').replace(/^[\s,.]+|[\s,]+$/g,'');
 return s}
/* 문장으로 끊기 */
function cut(s){const o=[];for(const x of s.match(/[^.?!]+[.?!]*\s*/g)||[]){const l=o[o.length-1];if(l&&(l.length<14||x.trim().length<8)&&l.length+x.length<150)o[o.length-1]=l+x;else o.push(x)}
 return o.flatMap(x=>{if(x.length<=170)return[x.trim()];const r=[];let c='';for(const y of x.match(/[^,]+,?\s*/g)){if(c&&c.length+y.length>150){r.push(c.trim());c=''}c+=y}r.push(c.trim());return r}).filter(x=>/[가-힣]/.test(x))}
g.SAY={say,cut};
})(typeof window!='undefined'?window:globalThis);
