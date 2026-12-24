// v4: 아이들의 손글씨 크리스마스 편지 & 선물 도감
//   — 편지에는 소원을 노골적으로 쓰지 않고 이야기로 힌트를 남겨요. 이야기를 읽고 3개의 선물 후보 중 딱 맞는 선물을 골라요!

export const GIFTS = [
  { id: 'rocket', name: '우주선 로켓', emoji: '🚀', keywords: ['우주', '별', '하늘', '날아'] },
  { id: 'telescope', name: '천체망원경', emoji: '🔭', keywords: ['별', '달', '멀리', '들여다'] },
  { id: 'bear', name: '곰인형', emoji: '🧸', keywords: ['포근', '안아', '곁에', '친구'] },
  { id: 'lego', name: '레고 블록', emoji: '🧱', keywords: ['블록', '쌓', '조립', '끼워'] },
  { id: 'paint', name: '미술 물감세트', emoji: '🎨', keywords: ['그림', '물감', '색', '그리'] },
  { id: 'bike', name: '자전거', emoji: '🚲', keywords: ['바퀴', '페달', '달리', '탈것'] },
  { id: 'book', name: '동화책', emoji: '📚', keywords: ['이야기', '책', '읽', '페이지'] },
  { id: 'soccer', name: '축구공', emoji: '⚽', keywords: ['공', '골대', '차', '운동장'] },
  { id: 'piano', name: '미니 피아노', emoji: '🎹', keywords: ['피아노', '건반', '연주', '멜로디'] },
  { id: 'train', name: '기차 세트', emoji: '🚂', keywords: ['기차', '레일', '출발', '객차'] },
  { id: 'dino', name: '공룡 피규어', emoji: '🦖', keywords: ['공룡', '티라노', '화석', '거대'] },
  { id: 'headphone', name: '헤드폰', emoji: '🎧', keywords: ['노래', '음악', '자장가', '소리'] },
  { id: 'puzzle', name: '퍼즐', emoji: '🧩', keywords: ['조각', '맞추', '맞춰', '완성'] },
  { id: 'magic', name: '마술 세트', emoji: '🪄', keywords: ['마술', '마법', '사라', '지팡이'] }
];

export const WISH_LETTERS = [
  { gift: 'rocket', letters: [
    '저는 밤하늘을 나는 우주인이 되고 싶어요! 반짝이는 별 사이를 여행하고 싶어요.',
    '커다란 하늘 위로 쏜살같이 날아가 별나라를 구경하고 싶어요. 불꽃을 뿜으며 하늘로 올라가는 게 제 꿈이에요!'
  ] },
  { gift: 'telescope', letters: [
    '밤마다 창밖을 보며 저 멀리 반짝이는 별들을 오래오래 보고 싶어요. 달 표면도 가까이 들여다보고 싶어요.',
    '하늘에 있는 별자리가 궁금해요. 멀리 있는 달과 별을 크게 볼 수 있으면 좋겠어요.'
  ] },
  { gift: 'bear', letters: [
    '밤에 혼자 있으면 조금 무서워요. 포근하게 안아 줄 수 있는 친구가 곁에 있으면 좋겠어요.',
    '매일 밤 꿈나라에 갈 때 안고 갈 수 있는 부드러운 친구가 갖고 싶어요.'
  ] },
  { gift: 'lego', letters: [
    '블록을 차곡차곡 쌓아서 커다란 성을 만들고 싶어요! 상상한 것을 손으로 직접 조립하는 게 제일 좋아요.',
    '조각조각 끼워 맞춰 로봇도 만들고 자동차도 만들고 싶어요.'
  ] },
  { gift: 'paint', letters: [
    '이번 크리스마스에는 무지개처럼 여러 색 물감으로 커다란 그림을 그려서 벽에 걸고 싶어요.',
    '물감을 손에 묻히면서 신나게 그림을 그리고 싶어요. 파랑, 노랑, 빨강 색이 다 필요해요!'
  ] },
  { gift: 'bike', letters: [
    '봄이 오면 공원 길을 바람을 가르며 신나게 달리고 싶어요. 두 바퀴로 페달을 밟는 게 멋져 보여요.',
    '친구들처럼 두 바퀴가 달린 탈것을 타고 동네 한 바퀴를 빙글빙글 달리고 싶어요.'
  ] },
  { gift: 'book', letters: [
    '잠들기 전에 산타 할아버지와 루돌프 이야기가 담긴 두꺼운 동화책을 읽고 싶어요. 페이지를 넘길 때마다 새로운 모험이 펼쳐져요.',
    '글자가 가득 담긴 책을 한 권 한 권 읽으며 상상의 나라로 떠나고 싶어요.'
  ] },
  { gift: 'soccer', letters: [
    '운동장에서 친구들과 공을 힘껏 차서 골대에 넣고 싶어요! 공을 잘 다루는 멋진 선수가 될 거예요.',
    '주말마다 마당에서 공을 차고 놀 수 있는 튼튼한 공이 갖고 싶어요.'
  ] },
  { gift: 'piano', letters: [
    '흰 건반과 검은 건반을 누르면 예쁜 소리가 나요. 징글벨 멜로디를 직접 연주하고 싶어요!',
    '제 방에 작은 피아노를 두고 매일 연습해서 가족에게 들려주고 싶어요.'
  ] },
  { gift: 'train', letters: [
    '방 바닥에 레일을 깔고 칙칙폭폭 소리를 내며 달리는 기차를 보고 싶어요. 역마다 멈췄다가 다시 출발해요!',
    '꼬마 객차를 줄줄이 이어 붙여서 방 한가득 달리게 하고 싶어요.'
  ] },
  { gift: 'dino', letters: [
    '책에서 본 거대한 티라노사우루스가 너무 멋있어요. 책상 위에 세워 두고 매일 같이 놀고 싶어요.',
    '화석을 파헤치는 탐험가처럼 되고 싶어요. 오래전 지구에 살던 무서운 친구들을 닮은 인형을 갖고 싶어요.'
  ] },
  { gift: 'headphone', letters: [
    '좋아하는 동요와 캐럴을 크게 틀어 놓고 듣고 싶어요. 귀에 쏙 끼우고 나만의 음악 세상에 빠지고 싶어요.',
    '자면서도 잔잔한 자장가를 들을 수 있게 머리에 쓰는 게 있으면 좋겠어요. 밖 소리는 안 들리게!'
  ] },
  { gift: 'puzzle', letters: [
    '조각조각 흩어진 조각들을 하나씩 맞춰서 멋진 그림을 완성하고 싶어요. 끝까지 하면 뿌듯할 거예요!',
    '비 오는 날 창가에서 천 조각을 맞추는 놀이를 하면 시간 가는 줄 모를 거예요.'
  ] },
  { gift: 'magic', letters: [
    '동전을 사라지게 하고 카드를 바꾸는 마법을 부리고 싶어요! 친구들 앞에서 비밀스러운 공연을 열 거예요.',
    'TV에서 본 마술사처럼 지팡이를 휘두르면 무엇이든 변하는 신기한 도구가 갖고 싶어요.'
  ] }
];

export function giftById(id) { return GIFTS.find(g => g.id === id) || GIFTS[0]; }

// 편지 한 통 만들기: choice 하나 + 서로 다른 후보 2개(셔플) + 힌트 키워드
export function buildLetter(wishIdx, child, variant, shuffleFn) {
  const def = WISH_LETTERS[wishIdx % WISH_LETTERS.length];
  const gift = giftById(def.gift);
  const body = def.letters[variant % def.letters.length];
  const others = [];
  for (let i = 0; i < WISH_LETTERS.length; i++) if (i !== (wishIdx % WISH_LETTERS.length)) others.push(WISH_LETTERS[i].gift);
  if (shuffleFn) shuffleFn(others); else others.sort(() => Math.random() - 0.5);
  const opts = shuffleFn ? shuffleFn([gift.id, others[0], others[1]]) : [gift.id, others[0], others[1]].sort(() => Math.random() - 0.5);
  return {
    giftId: gift.id, giftName: gift.name, emoji: gift.emoji,
    body, greeting: '산타 할아버지께', sign: `— ${child} 올림`,
    keywords: gift.keywords.slice(),
    options: opts.map(id => { const g = giftById(id); return { id: g.id, name: g.name, emoji: g.emoji, correct: g.id === gift.id }; })
  };
}
