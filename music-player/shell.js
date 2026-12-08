/* XENO 공용 셸: 스포티파이식 화면 구조(사이드바 · 메인 · 지금 재생 · 하단 바 · 탭).
   각 콘셉트는 window.SKIN 으로 로고, 앨범 아트, 지금 재생 무대, 배경 효과를 넘겨줍니다. */
(function () {
  'use strict';
  const X = window.XENO, P = X.P, S = window.SKIN || {};
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const ic = X.icon, esc = X.esc;
  const art = (t, k) => S.art ? S.art(t, k) : '<div class="art"></div>';
  const wide = matchMedia('(min-width:1100px)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const VIEWS = ['home', 'search', 'library', 'sources'];

  let view = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'home';
  let homeSrc = 'all', libSrc = 'all', query = '', album = '', from = '라이브러리', npOpen = false, scrub = false;
  const lists = {};
  const FROM = { quick: '홈', recent: '최근 추가', library: '내 라이브러리', search: '검색 결과', queue: '재생 대기열' };
  let drawOnce = true;

  /* 화면 테마: 스킨이 S.themes 를 켜면 자동(시스템·뷰어) / 라이트 / 다크를 고를 수 있어요 */
  const root = document.documentElement;
  const darkMq = matchMedia('(prefers-color-scheme: dark)');
  const THEME = { auto: ['auto', '자동', '시스템 설정을 따라요'], light: ['sun', '라이트', '라이트'], dark: ['moon', '다크', '다크'] };
  let themePref = X.store.get('xeno.theme', 'auto');
  if (!THEME[themePref]) themePref = 'auto';
  const themeLabel = () => '화면 테마 바꾸기, 지금은 ' + THEME[themePref][1] + (themePref === 'auto' ? '(시스템 설정)' : '');
  const themeRow = () => '<button class="theme-b theme-row" data-act="theme" aria-label="' + themeLabel() + '">' + ic(THEME[themePref][0], 22) + '<span>화면 테마</span><em>' + THEME[themePref][1] + '</em></button>';
  const themeIcon = () => S.themes ? '<button class="ib theme-b" data-act="theme" aria-label="' + themeLabel() + '">' + ic(THEME[themePref][0], 22) + '</button>' : '';

  const ctrl = big => '<button class="ib c-sh" data-act="shuffle" aria-label="셔플">' + ic('shuffle', 20) + '</button>' +
    '<button class="ib" data-act="prev" aria-label="이전 곡">' + ic('prev', big ? 28 : 20) + '</button>' +
    '<button class="pp" data-act="toggle" aria-label="재생 / 일시정지">' + ic('play', big ? 30 : 20) + ic('pause', big ? 30 : 20) + '</button>' +
    '<button class="ib" data-act="next" aria-label="다음 곡">' + ic('next', big ? 28 : 20) + '</button>' +
    '<button class="ib c-rp" data-act="repeat" aria-label="반복">' + ic('repeat', 20) + '</button>';
  const tab = (v, i, label) => '<button data-act="go" data-v="' + v + '">' + ic(i, 24) + '<span>' + label + '</span></button>';

  document.body.insertAdjacentHTML('afterbegin',
    '<canvas id="bgfx" aria-hidden="true"></canvas>' +
    '<div class="app">' +
    '<aside class="side pane" aria-label="탐색"><div class="brand">' + (S.logo || '') + '</div>' +
    '<nav class="nav">' + tab('home', 'home', '홈') + tab('search', 'search', '검색') + tab('sources', 'signal', '소스') + '</nav>' +
    '<div class="side-lib"><div class="side-h">' + tab('library', 'library', '내 라이브러리') +
    '<button class="ib" data-act="go" data-v="sources" aria-label="소스 추가">' + ic('plus', 20) + '</button></div>' +
    '<div class="side-scroll" id="sideList"></div></div>' + (S.themes ? '<div class="side-foot">' + themeRow() + '</div>' : '') + '</aside>' +
    '<main class="main pane" id="main"><div id="view"></div></main>' +
    '<aside class="np pane" id="np" aria-label="지금 재생 중">' +
    '<div class="np-h"><button class="ib np-x" data-act="close-np" aria-label="닫기">' + ic('down', 26) + '</button>' +
    '<div class="np-from"><small>재생 위치</small><b id="npFrom">라이브러리</b></div>' +
    '<button class="ib lk" data-act="like" id="npLike" aria-label="좋아요">' + ic('heart', 22) + '</button></div>' +
    '<div class="stage" id="stage"><canvas id="viz"></canvas><div class="stage-o" id="stageO"></div></div>' +
    '<div class="np-meta"><h2 id="npTitle">재생할 곡을 고르세요</h2><p id="npArtist">폰 · 클라우드 · NAS</p><div class="np-gl" id="npGl"></div></div>' +
    '<div class="np-src" id="npSrc"></div>' +
    '<div class="np-prog"><input type="range" id="npRange" min="0" max="1000" value="0" aria-label="재생 위치"><div class="tm"><span id="npCur">0:00</span><span id="npDur">0:00</span></div></div>' +
    '<div class="np-ctrl ctrl">' + ctrl(true) + '</div>' +
    '<div class="np-next"><h3>다음 곡</h3><div id="npNext"></div></div></aside>' +
    '<footer class="bar pane" id="bar">' +
    '<div class="b-now" data-act="open-np" role="button" tabindex="0" aria-label="지금 재생 화면 열기"><div class="b-art" id="bArt"></div>' +
    '<div class="b-tt"><b id="bTitle">재생할 곡을 고르세요</b><span id="bArtist">샘플 라이브러리</span></div>' +
    '<button class="ib lk" data-act="like" id="bLike" aria-label="좋아요">' + ic('heart', 20) + '</button></div>' +
    '<div class="b-mid"><div class="ctrl">' + ctrl(false) + '</div>' +
    '<div class="prog"><span id="bCur">0:00</span><input type="range" id="bRange" min="0" max="1000" value="0" aria-label="재생 위치"><span id="bDur">0:00</span></div></div>' +
    '<div class="b-right"><button class="ib" data-act="open-np" aria-label="지금 재생 화면">' + ic('queue', 20) + '</button>' +
    '<label class="vol">' + ic('vol', 20) + '<input type="range" id="vol" min="0" max="100" aria-label="볼륨"></label></div>' +
    '<div class="b-line"><i id="bLine"></i></div></footer>' +
    '<nav class="tabs" aria-label="탭">' + tab('home', 'home', '홈') + tab('search', 'search', '검색') + tab('library', 'library', '라이브러리') + tab('sources', 'signal', '소스') + '</nav>' +
    '</div><div class="toast" id="toast" role="status" aria-live="polite"></div>');

  /* ---------- 조각 ---------- */
  const badge = t => '<i class="sb sb-' + t.src + '" title="' + X.SRC[t.src].name + '">' + ic(X.SRC[t.src].icon, 14) + '</i>';
  const eq = '<span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>';
  const row = (t, i, l) => '<div class="trk" data-row="' + t.id + '" data-act="play" data-v="' + t.id + '" data-l="' + l + '" role="button" tabindex="0">' +
    '<span class="n"><em>' + (i + 1) + '</em>' + eq + '</span>' + art(t, 'xs') +
    '<span class="tt"><b>' + esc(t.title) + '</b><small>' + badge(t) + '<span>' + esc(t.artist) + '</span></small></span>' +
    '<span class="al">' + esc(t.album) + '</span>' +
    '<button class="ib lk' + (t.liked ? ' liked' : '') + '" data-act="like" data-v="' + t.id + '" aria-label="좋아요">' + ic('heart', 18) + '</button>' +
    '<span class="d">' + (t.dur ? X.fmt(t.dur) : '--:--') + '</span></div>';
  const quick = (t, l) => '<div class="qt" data-row="' + t.id + '" data-act="play" data-v="' + t.id + '" data-l="' + l + '" role="button" tabindex="0">' + art(t, 's') +
    '<b>' + esc(t.title) + '</b>' + eq + '<span class="qp">' + ic('play', 18) + '</span></div>';
  const albumCard = a => '<article class="card" data-act="album" data-v="' + esc(a.name) + '" role="button" tabindex="0"><div class="card-art">' + art(a.tracks[0], 'm') +
    '<button class="fab" data-act="playalbum" data-v="' + esc(a.name) + '" aria-label="' + esc(a.name) + ' 재생">' + ic('play', 22) + '</button></div>' +
    '<b>' + esc(a.name) + '</b><span>' + esc(a.artist) + ' · ' + a.tracks.length + '곡</span></article>';
  const chips = (act, cur, withLiked) => {
    const c = X.count();
    const items = [['all', '전체'], ['phone', '폰'], ['cloud', '클라우드'], ['nas', 'NAS']];
    if (withLiked) items.push(['liked', '좋아요 ' + c.liked]);
    return '<div class="chips" role="group" aria-label="소스 필터">' + items.map(([k, l]) => '<button class="chip' + (cur === k ? ' on' : '') + '" data-act="' + act + '" data-v="' + k + '" aria-pressed="' + (cur === k) + '">' + (k !== 'all' && k !== 'liked' ? ic(X.SRC[k].icon, 16) : '') + l + '</button>').join('') + '</div>';
  };
  const empty = (msg, btn) => '<div class="empty">' + X.glyphs('비어 있음', 22) + '<p>' + msg + '</p>' + (btn || '') + '</div>';
  const secH = (title, act, v, label) => '<div class="sec-h"><h2>' + title + '</h2>' + (act ? '<button class="lnk" data-act="' + act + '" data-v="' + v + '">' + label + '</button>' : '') + '</div>';
  function srcCards() {
    const c = X.count(), cl = X.sources.cloud.filter(x => x.on), ns = X.sources.nas.filter(x => x.on === true);
    const card = (k, sub, state) => '<button class="srcc srcc-' + k + '" data-act="libsrc" data-v="' + k + '">' +
      '<span class="srcc-i">' + ic(X.SRC[k].icon, 26) + '</span><b>' + X.SRC[k].name + '</b><span>' + c[k] + '곡 · ' + esc(sub) + '</span><em class="stat ok">' + state + '</em></button>';
    return card('phone', '내장 메모리', '연결됨') +
      card('cloud', cl.map(x => x.name).join(', ') || '연결 없음', cl.length + '개 연결') +
      card('nas', ns.map(x => x.name).join(', ') || '연결 없음', ns.length + '대 온라인');
  }

  /* ---------- 화면 ---------- */
  function vHome() {
    const L = X.filter(homeSrc);
    lists.quick = L; lists.recent = L;
    const al = X.albums(L);
    return '<header class="hero"><div class="m-brand">' + (S.logo || '') + themeIcon() + '</div>' + (S.hero ? S.hero() : '') +
      '<h1>' + X.greet() + '</h1>' + chips('homesrc', homeSrc) + '</header>' +
      (L.length ? '<section class="sec first"><div class="quick">' + L.slice(0, 6).map(t => quick(t, 'quick')).join('') + '</div></section>' +
        '<section class="sec"><div class="sec-h"><h2>행성 믹스</h2><div class="shelf-nav"><button class="ib" data-act="shelf" data-v="-1" aria-label="이전">' + ic('left', 20) + '</button><button class="ib" data-act="shelf" data-v="1" aria-label="다음">' + ic('right', 20) + '</button></div></div>' +
        '<div class="shelf" id="shelf">' + al.map(albumCard).join('') + '</div></section>' +
        '<section class="sec">' + secH('연결된 소스', 'go', 'sources', '관리') + '<div class="srcs">' + srcCards() + '</div></section>' +
        '<section class="sec">' + secH('최근 추가', 'libsrc', homeSrc, '모두 보기') + '<div class="list">' + L.slice(0, 5).map((t, i) => row(t, i, 'recent')).join('') + '</div></section>'
        : empty('이 소스에는 아직 곡이 없어요.', '<button class="btn pri" data-act="go" data-v="sources">소스 연결하기</button>')) +
      '<p class="note">샘플 라이브러리의 곡은 기기에서 즉석으로 생성한 음악이에요. 소스 탭에서 폰 파일이나 스트림 주소를 추가하면 실제 음악이 재생돼요.</p>';
  }
  function vSearch() {
    return '<header class="hero sm"><h1>검색</h1><label class="sbox">' + ic('search', 20) +
      '<input id="q" type="search" placeholder="곡, 아티스트, 앨범, 폴더 이름" value="' + esc(query) + '" autocomplete="off" aria-label="검색어"></label></header>' +
      '<div id="results">' + results() + '</div>';
  }
  function results() {
    if (!query.trim()) {
      const c = X.count();
      const srcTiles = ['phone', 'cloud', 'nas'].map((k, i) => '<button class="tile tile-src" style="--h:' + [165, 265, 25][i] + '" data-act="libsrc" data-v="' + k + '"><b>' + X.SRC[k].name + '</b><small>' + c[k] + '곡</small><span class="tile-i">' + ic(X.SRC[k].icon, 64) + '</span></button>').join('');
      const alTiles = X.albums().map(a => '<button class="tile" style="--h:' + a.hue + '" data-act="album" data-v="' + esc(a.name) + '"><b>' + esc(a.name) + '</b><small>' + esc(a.artist) + '</small>' + art(a.tracks[0], 's') + '</button>').join('');
      return '<h2 class="sec-t">모두 둘러보기</h2><div class="browse">' + srcTiles + alTiles + '</div>';
    }
    const r = X.search(query); lists.search = r;
    return r.length ? '<div class="sec-h"><h2>검색 결과 ' + r.length + '곡</h2></div><div class="list">' + r.map((t, i) => row(t, i, 'search')).join('') + '</div>'
      : empty('‘' + esc(query) + '’와 일치하는 곡이 없어요.');
  }
  function vLibrary() {
    const L = X.filter(libSrc), c = X.count(); lists.library = L;
    return '<header class="hero sm lib-h"><div><h1>내 라이브러리</h1><p>' + c.all + '곡 · 폰 ' + c.phone + ' · 클라우드 ' + c.cloud + ' · NAS ' + c.nas + '</p></div>' +
      (L.length ? '<button class="pp big list" data-act="playlist" data-v="library" aria-label="목록 재생">' + ic('play', 26) + ic('pause', 26) + '</button>' : '') + '</header>' +
      chips('libsrc', libSrc, true) +
      '<div class="list top">' + (L.length ? L.map((t, i) => row(t, i, 'library')).join('') : empty(libSrc === 'liked' ? '하트를 눌러 좋아요 표시한 곡이 여기 모여요.' : '이 소스에는 아직 곡이 없어요.')) + '</div>';
  }
  function vAlbum() {
    const a = X.albums().find(x => x.name === album);
    if (!a) { view = 'home'; return vHome(); }
    lists.album = a.tracks; FROM.album = a.name;
    const total = a.tracks.reduce((s, t) => s + (t.dur || 0), 0);
    const srcs = Array.from(new Set(a.tracks.map(t => t.src))).map(s => '<span class="pill">' + ic(X.SRC[s].icon, 14) + X.SRC[s].name + '</span>').join('');
    return '<header class="alb" style="--h:' + a.hue + '"><div class="alb-art">' + art(a.tracks[0], 'l') + '</div>' +
      '<div class="alb-t"><small>행성 믹스</small><h1>' + esc(a.name) + '</h1><p><b>' + esc(a.artist) + '</b> · ' + a.tracks.length + '곡 · 약 ' + Math.max(1, Math.round(total / 60)) + '분</p><div class="pills">' + srcs + '</div></div></header>' +
      '<div class="alb-bar"><button class="pp big list" data-act="playlist" data-v="album" aria-label="앨범 재생">' + ic('play', 26) + ic('pause', 26) + '</button>' +
      '<button class="ib c-sh" data-act="shuffle" aria-label="셔플">' + ic('shuffle', 24) + '</button></div>' +
      '<div class="list">' + a.tracks.map((t, i) => row(t, i, 'album')).join('') + '</div>';
  }
  function cloudRows() {
    return X.sources.cloud.map(c => '<div class="srow"><span class="clogo">' + esc(c.name.slice(0, 1)) + '</span><div><b>' + esc(c.name) + '</b><small>' +
      (c.on ? esc(c.account) + ' · ' + esc(c.folder) + ' · ' + X.providerCount(c.name) + '곡' : '연결 안 됨') + '</small></div>' +
      '<button class="sw' + (c.on ? ' on' : '') + '" role="switch" aria-checked="' + !!c.on + '" data-act="cloud" data-v="' + c.id + '" aria-label="' + esc(c.name) + ' 연결"><i></i></button></div>').join('');
  }
  function nasRows() {
    return X.sources.nas.map(s => {
      const st = s.on === 'wait' ? ['wait', '연결 중…'] : s.on ? ['ok', '온라인'] : ['off', '오프라인'];
      return '<div class="srow"><span class="clogo">' + ic('nas', 22) + '</span><div><b>' + esc(s.name) + ' <em class="stat ' + st[0] + '">' + st[1] + '</em></b><small>' + esc(s.proto) + ' · ' + esc(s.host) + (s.path && s.path !== '/' ? ' · ' + esc(s.path) : '') + '</small></div>' +
        '<button class="sw' + (s.on === true ? ' on' : s.on === 'wait' ? ' wait' : '') + '" role="switch" aria-checked="' + (s.on === true) + '" data-act="nas" data-v="' + s.id + '" aria-label="' + esc(s.name) + ' 연결"><i></i></button></div>';
    }).join('');
  }
  function vSources() {
    const c = X.count(), cl = X.sources.cloud.filter(x => x.on).length;
    return '<header class="hero sm"><h1>소스</h1><p>폰, 클라우드, NAS에 흩어진 음악을 하나의 라이브러리로 모아요.</p></header>' +
      '<section class="sec src-sec"><div class="sec-h"><h2>' + ic('phone', 24) + '이 폰</h2><span class="stat ok" id="phoneCount">' + c.phone + '곡</span></div>' +
      '<div class="drop" id="drop"><div class="drop-t"><b>음악 파일이나 폴더를 불러오세요</b><span>MP3 · AAC · FLAC · WAV · OGG · OPUS. 파일을 이 창으로 끌어다 놓아도 돼요.</span></div>' +
      '<div class="drop-b"><button class="btn pri" data-act="pick">' + ic('plus', 18) + '파일 선택</button><button class="btn" data-act="pick" data-v="folder">' + ic('folder', 18) + '폴더 선택</button></div></div></section>' +
      '<section class="sec src-sec"><div class="sec-h"><h2>' + ic('cloud', 24) + '클라우드</h2><span class="stat" id="cloudCount">' + cl + '/' + X.sources.cloud.length + ' 연결</span></div>' +
      '<div class="rows" id="cloudRows">' + cloudRows() + '</div></section>' +
      '<section class="sec src-sec"><div class="sec-h"><h2>' + ic('nas', 24) + 'NAS · 홈 서버</h2></div>' +
      '<div class="rows" id="nasRows">' + nasRows() + '</div>' +
      '<div class="forms"><form class="form" id="nasForm"><h3>서버 추가</h3><div class="fg">' +
      '<label>프로토콜<select id="nasProto"><option>SMB</option><option>WebDAV</option><option>DLNA</option><option>FTP</option><option>HTTP</option></select></label>' +
      '<label>주소<input id="nasHost" type="text" placeholder="192.168.0.30" required></label>' +
      '<label>공유 폴더<input id="nasPath" type="text" placeholder="/music"></label></div><button class="btn pri">' + ic('nas', 18) + '연결</button></form>' +
      '<form class="form" id="urlForm"><h3>스트림 주소로 바로 재생</h3><p>NAS나 클라우드 공유 링크 중 오디오 파일 주소를 붙여 넣으세요.</p><div class="fg one">' +
      '<input id="urlIn" type="url" placeholder="https://nas.local/music/track.flac" required aria-label="스트림 주소"><button class="btn pri">' + ic('link', 18) + '추가하고 재생</button></div></form></div></section>' +
      '<p class="note">클라우드 계정과 NAS 서버 연결은 데모예요. 폰 파일과 스트림 주소는 실제로 재생돼요.</p>';
  }
  function renderSide() {
    const c = X.count();
    const sr = (k, sub) => '<button class="srow-s" data-act="libsrc" data-v="' + k + '"><span class="sic sic-' + k + '">' + ic(X.SRC[k].icon, 22) + '</span><span><b>' + X.SRC[k].name + '</b><small>' + sub + '</small></span></button>';
    $('#sideList').innerHTML =
      '<button class="srow-s" data-act="libsrc" data-v="liked"><span class="sic sic-liked">' + ic('heart', 22) + '</span><span><b>좋아요 표시한 곡</b><small>' + c.liked + '곡</small></span></button>' +
      sr('phone', c.phone + '곡 · 내장 메모리') + sr('cloud', c.cloud + '곡 · ' + X.sources.cloud.filter(x => x.on).length + '개 계정') + sr('nas', c.nas + '곡 · ' + X.sources.nas.filter(x => x.on === true).length + '대 서버') +
      X.albums().map(a => '<button class="srow-s" data-act="album" data-v="' + esc(a.name) + '">' + art(a.tracks[0], 'xs') + '<span><b>' + esc(a.name) + '</b><small>행성 믹스 · ' + esc(a.artist) + '</small></span></button>').join('');
  }

  function render() {
    const v = $('#view');
    v.innerHTML = view === 'search' ? vSearch() : view === 'library' ? vLibrary() : view === 'sources' ? vSources() : view === 'album' ? vAlbum() : vHome();
    v.dataset.view = view;
    $$('.nav [data-act=go], .tabs [data-act=go], .side-h>[data-act=go]:first-child').forEach(b => b.classList.toggle('on', b.dataset.v === view));
    if (view === 'search') {
      const q = $('#q');
      q.addEventListener('input', () => { query = q.value; $('#results').innerHTML = results(); mark(); });
      if (wide.matches) q.focus({ preventScroll: true });
    }
    if (view === 'sources') bindSources();
    renderSide(); mark();
  }
  function go(v, keepScroll) {
    view = v;
    if (VIEWS.includes(v) && location.hash.slice(1) !== v) { try { history.replaceState(null, '', '#' + v); } catch (e) { /* 샌드박스 */ } }
    openNp(false); render();
    if (!keepScroll) $('#main').scrollTop = 0;
  }
  function bindSources() {
    $('#nasForm').addEventListener('submit', e => { e.preventDefault(); X.addNas({ proto: $('#nasProto').value, host: $('#nasHost').value.trim(), path: $('#nasPath').value.trim() }); $('#nasHost').value = ''; $('#nasPath').value = ''; });
    $('#urlForm').addEventListener('submit', e => { e.preventDefault(); const t = X.addUrl($('#urlIn').value.trim(), 'nas'); if (t) { $('#urlIn').value = ''; from = '스트림'; P.play(t, [t]); } });
    const d = $('#drop');
    ['dragenter', 'dragover'].forEach(n => d.addEventListener(n, () => d.classList.add('over')));
    ['dragleave', 'drop'].forEach(n => d.addEventListener(n, () => d.classList.remove('over')));
  }

  /* ---------- 플레이어 표시 ---------- */
  function mark() {
    const cur = P.cur;
    $$('[data-row]').forEach(e => e.classList.toggle('on', !!cur && e.dataset.row === cur.id));
    $$('.pp.list').forEach(b => b.classList.toggle('cur', !!cur && (lists[b.dataset.v] || []).includes(cur)));
    document.documentElement.classList.toggle('is-playing', P.playing);
    $$('.c-sh').forEach(b => b.classList.toggle('on', P.shuffle));
    $$('.c-rp').forEach(b => { b.classList.toggle('on', P.repeat !== 'off'); b.dataset.m = P.repeat; });
    const lk = !!cur && cur.liked;
    ['#npLike', '#bLike'].forEach(s => $(s).classList.toggle('liked', lk));
  }
  function onTrack() {
    const t = P.cur; if (!t) return;
    $('#bArt').innerHTML = art(t, 'xs');
    $('#bTitle').textContent = t.title; $('#bArtist').textContent = t.artist;
    $('#npTitle').textContent = t.title; $('#npArtist').textContent = t.artist;
    $('#npGl').innerHTML = X.glyphs(t.title, 18);
    $('#npFrom').textContent = from;
    $('#npSrc').innerHTML = ic(X.SRC[t.src].icon, 18) + '<span><b>' + X.SRC[t.src].name + '</b> · ' + esc(t.where) + '</span><em>' + esc(t.fmt) + '</em>';
    $('#stageO').innerHTML = S.stage ? S.stage(t) : art(t, 'l');
    drawOnce = true;
    document.documentElement.style.setProperty('--np-h', t.hue);
    upNext(); mark();
  }
  function upNext() {
    const n = P.upNext(4); lists.queue = P.queue;
    $('#npNext').innerHTML = n.length ? n.map((t, i) => row(t, i, 'queue')).join('') : '<p class="note">대기열이 비어 있어요.</p>';
  }
  function setRange(r, f) { r.value = Math.round(f * 1000); r.style.setProperty('--p', (f * 100).toFixed(2) + '%'); }
  function openNp(o) {
    npOpen = !!o && !wide.matches;
    drawOnce = true;
    $('#np').classList.toggle('open', npOpen);
    document.documentElement.classList.toggle('np-open', npOpen);
  }

  /* ---------- 상호작용 ---------- */
  function playFrom(t, l) {
    from = FROM[l] || from;
    P.play(t, lists[l]);
  }
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]'); if (!el) return;
    const a = el.dataset.act, v = el.dataset.v;
    if (el.tagName === 'A') e.preventDefault();
    switch (a) {
      case 'go': go(v); break;
      case 'play': { const t = X.byId(v); if (t) playFrom(t, el.dataset.l); break; }
      case 'playlist': { const L = lists[v] || []; if (!L.length) break; if (P.cur && L.includes(P.cur)) P.toggle(); else playFrom(L[0], v); break; }
      case 'playalbum': { const al = X.albums().find(x => x.name === v); if (al) { lists.album = al.tracks; FROM.album = al.name; playFrom(al.tracks[0], 'album'); } break; }
      case 'album': album = v; go('album'); break;
      case 'toggle': P.toggle(); break;
      case 'next': P.next(); break;
      case 'prev': P.prev(); break;
      case 'shuffle': P.toggleShuffle(); break;
      case 'repeat': P.cycleRepeat(); break;
      case 'like': X.like(v ? X.byId(v) : P.cur); break;
      case 'open-np': if (P.cur) openNp(true); else X.toast('먼저 재생할 곡을 고르세요'); break;
      case 'close-np': openNp(false); break;
      case 'homesrc': homeSrc = v; render(); break;
      case 'libsrc': libSrc = v; go('library'); break;
      case 'pick': X.pick(v === 'folder'); break;
      case 'cloud': X.toggleCloud(v); break;
      case 'nas': X.toggleNas(v); break;
      case 'theme': cycleTheme(); break;
      case 'shelf': { const s = $('#shelf'); if (s) s.scrollBy({ left: (+v) * s.clientWidth * 0.8, behavior: reduce.matches ? 'auto' : 'smooth' }); break; }
    }
  });
  document.addEventListener('keydown', e => {
    const tag = (e.target.tagName || '').toLowerCase();
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role=button][data-act]')) { e.preventDefault(); e.target.click(); return; }
    if (tag === 'input' || tag === 'select' || tag === 'textarea') return;
    if (e.key === ' ') { e.preventDefault(); P.toggle(); }
    else if (e.key === 'Escape') openNp(false);
    else if (e.key === 'ArrowRight' && e.target.closest && e.target.closest('#shelf')) $('#shelf').scrollBy({ left: 200 });
    else if (e.key === 'ArrowLeft' && e.target.closest && e.target.closest('#shelf')) $('#shelf').scrollBy({ left: -200 });
  });
  [$('#bRange'), $('#npRange')].forEach(r => {
    r.addEventListener('input', () => { scrub = true; r.style.setProperty('--p', r.value / 10 + '%'); });
    r.addEventListener('change', () => { P.seek(r.value / 1000); scrub = false; });
  });
  const vol = $('#vol');
  setRange(vol, P.vol); vol.value = Math.round(P.vol * 100);
  vol.addEventListener('input', () => { P.setVol(vol.value / 100); vol.style.setProperty('--p', vol.value + '%'); });
  window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (VIEWS.includes(h) && h !== view) go(h); });
  wide.addEventListener('change', () => openNp(false));

  let toastT = 0;
  X.on('toast', m => { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600); });
  X.on('track', onTrack);
  X.on('state', () => { mark(); upNext(); });
  X.on('library', () => {
    if (view === 'search') { $('#results').innerHTML = results(); mark(); }
    else if (view === 'sources') { const pc = $('#phoneCount'); if (pc) pc.textContent = X.count().phone + '곡'; $('#cloudRows').innerHTML = cloudRows(); renderSide(); }
    else { const m = $('#main'), y = m.scrollTop; render(); m.scrollTop = y; }
    if (P.cur) { mark(); upNext(); }
  });
  X.on('sources', () => {
    if (view === 'sources') { $('#cloudRows').innerHTML = cloudRows(); $('#nasRows').innerHTML = nasRows(); $('#cloudCount').textContent = X.sources.cloud.filter(x => x.on).length + '/' + X.sources.cloud.length + ' 연결'; }
    else if (view === 'home') render();
    renderSide();
  });

  /* ---------- 캔버스 루프 ---------- */
  const stage = $('#stage'), viz = $('#viz'), g = viz.getContext('2d');
  const bg = $('#bgfx'), bgg = bg.getContext('2d');
  const dpr = () => Math.min(2, window.devicePixelRatio || 1);
  let SW = 0, SH = 0, BW = 0, BH = 0;
  function size() {
    const d = dpr();
    SW = stage.clientWidth; SH = stage.clientHeight;
    viz.width = Math.max(1, SW * d); viz.height = Math.max(1, SH * d); g.setTransform(d, 0, 0, d, 0, 0);
    BW = innerWidth; BH = innerHeight;
    bg.width = BW * d; bg.height = BH * d; bgg.setTransform(d, 0, 0, d, 0, 0);
    if (S.bg && S.bg.init) S.bg.init(bgg, BW, BH);
    drawOnce = true;
  }
  const stageRO = new ResizeObserver(size); stageRO.observe(stage);
  window.addEventListener('resize', size);
  if (!S.bg) bg.style.display = 'none';
  let lastSec = -1;
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden) return;
    const d = P.dur(), p = P.pos(), f = d ? Math.min(1, p / d) : 0;
    if (!scrub) { setRange($('#bRange'), f); setRange($('#npRange'), f); }
    $('#bLine').style.transform = 'scaleX(' + f.toFixed(4) + ')';
    const sec = Math.floor(p);
    if (sec !== lastSec || drawOnce) { lastSec = sec; $('#bCur').textContent = $('#npCur').textContent = X.fmt(p); $('#bDur').textContent = $('#npDur').textContent = X.fmt(d); }
    const still = reduce.matches && !drawOnce;
    const e = P.energy();
    if ((wide.matches || npOpen) && S.draw && SW && !still) { g.clearRect(0, 0, SW, SH); S.draw(g, SW, SH, reduce.matches ? 0 : now / 1000, P.cur, e); }
    if (S.bg && !still) S.bg.draw(bgg, BW, BH, reduce.matches ? 0 : now / 1000, e);
    if (S.frame) S.frame(now / 1000, e);
    drawOnce = false;
  }

  /* ---------- 화면 테마 적용 ---------- */
  const baseMode = () => { const v = root.dataset.theme; return v === 'dark' || v === 'light' ? v : darkMq.matches ? 'dark' : 'light'; };
  function applyMode() {
    const mode = themePref === 'auto' ? baseMode() : themePref;
    if (root.dataset.mode !== mode) root.dataset.mode = mode;
    const meta = $('meta[name=theme-color]');
    if (meta && S.themeColor) meta.content = S.themeColor[mode];
    $$('.theme-b').forEach(b => {
      b.setAttribute('aria-label', themeLabel());
      const svg = b.querySelector('svg'); if (svg) svg.outerHTML = ic(THEME[themePref][0], 22);
      const em = b.querySelector('em'); if (em) em.textContent = THEME[themePref][1];
    });
    if (S.onMode) S.onMode(mode);
    drawOnce = true;
  }
  function cycleTheme() {
    const b = baseMode(), seq = ['auto', b === 'dark' ? 'light' : 'dark', b];
    themePref = seq[(seq.indexOf(themePref) + 1) % seq.length];
    X.store.set('xeno.theme', themePref);
    applyMode();
    X.toast('화면 테마 · ' + THEME[themePref][2]);
  }
  if (S.themes) {
    const themeMO = new MutationObserver(applyMode);
    themeMO.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    darkMq.addEventListener('change', applyMode);
    applyMode();
  }

  size(); render();
  if (!P.cur && X.lib.length) { from = '홈'; P.cue(X.lib[0], X.lib); }
  requestAnimationFrame(frame);
})();
