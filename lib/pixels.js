// Each character is one pixel. Cache tiny canvases once at boot.
const colors = {
  k:'#140e30', w:'#fff8dd', s:'#ada4ed', v:'#6a54ac', d:'#403270',
  b:'#288acb', c:'#53ffed', r:'#ff4870', m:'#ae285c', y:'#ffcc55', o:'#ff773e'
};
function sprite(rows, palette = colors) {
  const art = document.createElement('canvas');
  art.width = rows[0].length;
  art.height = rows.length;
  const pen = art.getContext('2d');
  rows.forEach((row,y) => [...row].forEach((key,x) => {
    if (palette[key]) {
      pen.fillStyle = palette[key];
      pen.fillRect(x,y,1,1);
    }
  }));
  return art;
}
export const ship = sprite([
  '.......k.......',
  '......kwk......',
  '......kwsk.....',
  '.....kwwwk.....',
  '.....kwwsk.....',
  '....kwkkksk....',
  '....kwccbbk....',
  '..k.kwcbbbk.k..',
  '.kwkwskbbkskwk.',
  '.krkwwskssskrk.',
  '.krwwwwswsssrk.',
  'krrwskswskssmrk',
  'krsvkkvvvkkvsmk',
  'kmvk.kkkkk.kvmk',
  'kk...oywyo...kk',
  '......oyo......',
  '.......o.......'
]);
export const missile = sprite([
  '..rm...........',
  '...rrkkkkkk....',
  'oy.kmwwwwrrkk..',
  'wyyrmssssrrrrk.',
  'oy.kmvvvvmmkk..',
  '...rrkkkkkk....',
  '..rm...........'
]);
export const saucer = sprite([
  '....kkkkk....','...kwwccbk...','..kwccccbbk..','..kbbbbbbbk..',
  '.krrrrrrrrrk.','krywryyrywyrk','kmmmmmmmmmmmk','.kkvvvvvvvkk.','...kkkkkkk...'
]);
const rock = [
  '...sssss.....','..swwssvss...','.swssvvvsvs..','swsddsvvvvvs.',
  'ssvddvsvddvvs','svvsvvvdddvvd','svvvvsvvvvvdd','.svvvvvsdvvdd',
  '.svvddvvdvdd.','..vvddvvddd..','..dvvvvddd...','...dddddd....'
];
export const rocks = [
  sprite(rock), sprite(rock,{...colors,s:'#ffbd98',v:'#bb6782',d:'#723c69'}),
  sprite(rock,{...colors,s:'#8acbfa',v:'#577abc',d:'#394487'})
];
export const mine = sprite([
  'r....r....r','.m..sss..m.','..ssvvvss..','..svkkkvs..','.svkrrrkvv.',
  'rsvkryrkvvr','.svkrrrkvv.','..vvkkkvv..','..dvvvvvd..','.m..ddd..m.','r....r....r'
]);
export const core = sprite(['...c...','..cwc..','.cwwwc.','cwwwwbc','.cwwbc.','..cbc..','...b...']);
export const icons = {
  H:sprite(['.rr.rr.','rwrrrrr','rrrrrrr','.rrrrm.','..rrm..','...m...']),
  S:sprite(['...w...','.wwcww.','wwcccbb','wcccccb','.bcccb.','..bcb..','...b...']),
  T:sprite(['..sss..','.swkws.','swwkwws','swwkkks','swwwwws','.swwws.','..sss..'])
};
