/* XENO 공용 엔진
   라이브러리 · 소스(폰 / 클라우드 / NAS) · 재생 · 스펙트럼 · 외계 문자.
   세 가지 UI 콘셉트가 모두 이 파일을 함께 씁니다. */
(function () {
  'use strict';

  /* ---------- 작은 도구 ---------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 저장 불가 환경 */ } }
  };
  const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rng = seed => { let s = (seed % 2147483646) + 1; return () => (s = s * 16807 % 2147483647) / 2147483647; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = s => { if (!isFinite(s) || s < 0) s = 0; s = Math.floor(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const greet = () => { const h = new Date().getHours(); return h < 5 ? '고요한 밤이에요' : h < 11 ? '좋은 아침이에요' : h < 17 ? '좋은 오후예요' : h < 22 ? '좋은 저녁이에요' : '고요한 밤이에요'; };

  /* ---------- 이벤트 ---------- */
  const handlers = {};
  const on = (ev, fn) => (handlers[ev] || (handlers[ev] = [])).push(fn);
  const emit = (ev, d) => (handlers[ev] || []).forEach(f => { try { f(d); } catch (e) { console.error(e); } });
  const toast = msg => emit('toast', msg);
  let libTimer = 0;
  const libChanged = () => { clearTimeout(libTimer); libTimer = setTimeout(() => emit('library'), 120); };

  /* ---------- 소스 ---------- */
  const SRC = {
    phone: { name: '이 폰', icon: 'phone' },
    cloud: { name: '클라우드', icon: 'cloud' },
    nas: { name: 'NAS', icon: 'nas' }
  };
  const sources = {
    cloud: [
      { id: 'gdrive', name: 'Google Drive', on: true, account: '개인 계정', folder: '/Music' },
      { id: 'dropbox', name: 'Dropbox', on: true, account: '개인 계정', folder: '/Audio' },
      { id: 'onedrive', name: 'OneDrive', on: false, account: '', folder: '/Music' },
      { id: 'icloud', name: 'iCloud Drive', on: false, account: '', folder: '/Music' }
    ],
    nas: [
      { id: 'home-nas', name: 'home-nas', proto: 'SMB', host: '192.168.0.24', path: '/volume1/music', on: true },
      { id: 'dlna', name: '거실 미디어 서버', proto: 'DLNA', host: '자동 발견', path: '/', on: true },
      { id: 'studio', name: 'studio-dav', proto: 'WebDAV', host: 'https://studio.local:5006', path: '/music', on: false }
    ]
  };

  /* ---------- 샘플 라이브러리 (생성 음악으로 재생) ---------- */
  const RAW = [
    ['케플러 궤도의 새벽', 'Zyx Orun', 'Habitable Zone', 'phone', 214, 'MP3 · 320kbps', '내장 메모리 › Music › Zyx Orun'],
    ['Tau Ceti 자장가', 'Myrr', 'Lullabies for Hosts', 'cloud', 187, 'FLAC · 16bit/44.1kHz', 'Google Drive › Music › Myrr'],
    ['Wow! 신호', 'Ohm Atlas', 'Signal 6EQUJ5', 'nas', 262, 'FLAC · 24bit/96kHz', 'home-nas › /volume1/music/Ohm Atlas'],
    ['질소 바다를 건너', 'Velkaar', 'Titan Tides', 'nas', 301, 'FLAC · 24bit/96kHz', 'home-nas › /volume1/music/Velkaar'],
    ['Oumuamua', 'Lune Hex', 'Interstellar Visitor', 'cloud', 198, 'AAC · 256kbps', 'Dropbox › Audio › Lune Hex'],
    ['안드로메다 AM 라디오', 'Qor & The Drifters', 'First Contact', 'phone', 176, 'MP3 · 320kbps', '내장 메모리 › Download'],
    ['제논 정원', 'Isk Vahr', 'Subsurface', 'nas', 243, 'ALAC · 24bit/48kHz', '거실 미디어 서버 › Isk Vahr'],
    ['중력 렌즈', 'Ohm Atlas', 'Signal 6EQUJ5', 'nas', 229, 'FLAC · 24bit/96kHz', 'home-nas › /volume1/music/Ohm Atlas'],
    ['프록시마 귀환', 'Zyx Orun', 'Habitable Zone', 'phone', 205, 'MP3 · 320kbps', '내장 메모리 › Music › Zyx Orun'],
    ['규소 생명체의 춤', 'Thrae', 'Silicon Bloom', 'cloud', 222, 'FLAC · 16bit/44.1kHz', 'Google Drive › Music › Thrae'],
    ['다이슨 스웜', 'Velkaar', 'Titan Tides', 'nas', 318, 'FLAC · 24bit/96kHz', 'home-nas › /volume1/music/Velkaar'],
    ['혼돈 궤도', 'Lune Hex', 'Interstellar Visitor', 'cloud', 191, 'AAC · 256kbps', 'Dropbox › Audio › Lune Hex'],
    ['헬리오포즈', 'Myrr', 'Lullabies for Hosts', 'phone', 240, 'AAC · 256kbps', '내장 메모리 › Music › Myrr'],
    ['유로파 얼음 아래', 'Isk Vahr', 'Subsurface', 'nas', 276, 'ALAC · 24bit/48kHz', '거실 미디어 서버 › Isk Vahr'],
    ['모선 착륙', 'Qor & The Drifters', 'First Contact', 'cloud', 208, 'FLAC · 16bit/44.1kHz', 'Google Drive › Music › Qor'],
    ['라그랑주 L2', 'Thrae', 'Silicon Bloom', 'phone', 199, 'MP3 · 320kbps', '내장 메모리 › Music › Thrae']
  ];
  let uid = 0;
  const liked = new Set(store.get('xeno.liked', ['Wow! 신호|Ohm Atlas', '모선 착륙|Qor & The Drifters', '헬리오포즈|Myrr']));
  const lib = [];
  function mk(o) {
    o.id = 't' + (++uid);
    o.seed = hash(o.title + '|' + o.artist);
    o.hue = hash(o.album) % 360;
    o.liked = liked.has(o.title + '|' + o.artist);
    return o;
  }
  RAW.forEach(r => lib.push(mk({ title: r[0], artist: r[1], album: r[2], src: r[3], dur: r[4], fmt: r[5], where: r[6], demo: true })));

  const byId = id => lib.find(t => t.id === id);
  const filter = src => src === 'liked' ? lib.filter(t => t.liked) : (!src || src === 'all') ? lib.slice() : lib.filter(t => t.src === src);
  const search = q => { q = q.trim().toLowerCase(); if (!q) return []; return lib.filter(t => (t.title + ' ' + t.artist + ' ' + t.album + ' ' + t.where).toLowerCase().includes(q)); };
  const count = () => { const c = { all: lib.length, phone: 0, cloud: 0, nas: 0, liked: 0 }; lib.forEach(t => { c[t.src]++; if (t.liked) c.liked++; }); return c; };
  const albums = list => {
    const m = new Map();
    (list || lib).forEach(t => { if (!m.has(t.album)) m.set(t.album, { name: t.album, artist: t.artist, hue: t.hue, tracks: [] }); m.get(t.album).tracks.push(t); });
    return Array.from(m.values());
  };
  const providerCount = name => lib.filter(t => t.where.startsWith(name)).length;
  function like(t) {
    if (!t) return;
    t.liked = !t.liked;
    const k = t.title + '|' + t.artist;
    t.liked ? liked.add(k) : liked.delete(k);
    store.set('xeno.liked', Array.from(liked));
    toast(t.liked ? '좋아요 표시한 곡에 추가했어요' : '좋아요 표시한 곡에서 뺐어요');
    emit('library'); emit('like', t);
  }

  /* ---------- 폰 파일 / 스트림 주소 ---------- */
  const AUDIO_EXT = /\.(mp3|m4a|aac|flac|wav|ogg|oga|opus|webm|weba|aif|aiff)$/i;
  const probeQ = []; let probing = 0;
  function probeNext() {
    while (probing < 4 && probeQ.length) {
      const t = probeQ.shift(); probing++;
      const a = new Audio(), u = URL.createObjectURL(t.file);
      const done = () => { URL.revokeObjectURL(u); probing--; libChanged(); probeNext(); };
      a.preload = 'metadata';
      a.onloadedmetadata = () => { if (isFinite(a.duration)) t.dur = a.duration; done(); };
      a.onerror = done;
      a.src = u;
    }
  }
  function addFiles(list) {
    const added = [];
    Array.from(list || []).forEach(f => {
      if (!(f.type && f.type.indexOf('audio/') === 0) && !AUDIO_EXT.test(f.name)) return;
      const base = f.name.replace(/\.[^.]+$/, '').replace(/_/g, ' ').trim();
      const m = base.match(/^(?:\d+[\s.-]+)?(.+?)\s+-\s+(.+)$/);
      const dir = (f.webkitRelativePath || '').split('/').slice(0, -1);
      const ext = ((f.name.match(/\.([^.]+)$/) || [])[1] || '?').toUpperCase();
      const t = mk({
        title: m ? m[2] : base, artist: m ? m[1] : '알 수 없는 아티스트',
        album: dir.length ? dir[dir.length - 1] : '내 폰의 파일', src: 'phone', dur: 0,
        fmt: ext + ' · ' + (f.size / 1048576).toFixed(1) + 'MB',
        where: '이 폰 › ' + (dir.length ? dir.join(' › ') : '선택한 파일'), file: f
      });
      added.push(t); probeQ.push(t);
    });
    if (added.length) {
      lib.unshift(...added); probeNext(); emit('library');
      toast(added.length + '곡을 이 폰에서 불러왔어요');
    } else toast('오디오 파일을 찾지 못했어요');
    return added;
  }
  function pick(folder) {
    const i = document.createElement('input');
    i.type = 'file'; i.multiple = true; i.accept = 'audio/*,.flac,.m4a,.opus,.ogg,.wav,.aiff';
    if (folder) i.webkitdirectory = true;
    i.style.display = 'none';
    document.body.appendChild(i);
    i.addEventListener('change', () => { addFiles(i.files); i.remove(); });
    i.click();
  }
  function addUrl(url, src) {
    let u;
    try { u = new URL(url, location.href); } catch (e) { toast('주소 형식이 올바르지 않아요'); return null; }
    if (!/^https?:$/.test(u.protocol)) { toast('http 또는 https 주소만 재생할 수 있어요'); return null; }
    let name = u.pathname.split('/').pop() || u.hostname;
    try { name = decodeURIComponent(name); } catch (e) { /* 그대로 */ }
    name = name.replace(/\.[^.]+$/, '');
    const m = name.match(/^(.+?)\s+-\s+(.+)$/);
    const t = mk({
      title: m ? m[2] : name || '스트림', artist: m ? m[1] : u.hostname, album: '스트림',
      src: src || 'nas', dur: 0, fmt: '스트림', where: u.hostname + (u.pathname.split('/').slice(0, -1).join('/') || '/'), url: u.href
    });
    lib.unshift(t); emit('library');
    return t;
  }
  document.addEventListener('dragover', e => { if (e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files')) e.preventDefault(); });
  document.addEventListener('drop', e => { if (e.dataTransfer && e.dataTransfer.files.length) { e.preventDefault(); addFiles(e.dataTransfer.files); } });

  function toggleCloud(id) {
    const c = sources.cloud.find(x => x.id === id); if (!c) return;
    c.on = !c.on; if (c.on && !c.account) c.account = '개인 계정';
    emit('sources');
    toast(c.on ? c.name + ' 연결됨 (데모)' : c.name + ' 연결을 해제했어요');
  }
  function toggleNas(id) {
    const s = sources.nas.find(x => x.id === id); if (!s || s.on === 'wait') return;
    if (s.on) { s.on = false; emit('sources'); toast(s.name + ' 연결을 해제했어요'); return; }
    s.on = 'wait'; emit('sources');
    setTimeout(() => { s.on = true; emit('sources'); toast(s.name + ' 서버에 연결했어요 (데모)'); }, 1300);
  }
  function addNas(o) {
    if (!o.host) { toast('서버 주소를 입력하세요'); return; }
    const s = { id: 'n' + (++uid), name: o.host.replace(/^\w+:\/\//, '').split(/[/:]/)[0], proto: o.proto || 'SMB', host: o.host, path: o.path || '/', on: false };
    sources.nas.push(s);
    toggleNas(s.id);
  }

  /* ---------- 재생 ---------- */
  const fileAudio = new Audio(); fileAudio.preload = 'auto';
  const urlAudio = new Audio(); urlAudio.preload = 'auto';
  let ac = null, bus = null, analyser = null, fbuf = null;
  let mode = null, synth = null;
  const st = { cur: null, playing: false, shuffle: false, repeat: 'off', vol: store.get('xeno.vol', 0.8), queue: [], qi: -1, demoStart: 0, demoPos: 0 };

  function ensure() {
    if (ac) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ac = new AC();
    bus = ac.createGain(); bus.gain.value = st.vol;
    analyser = ac.createAnalyser(); analyser.fftSize = 2048; analyser.smoothingTimeConstant = 0.78;
    bus.connect(analyser); analyser.connect(ac.destination);
    ac.createMediaElementSource(fileAudio).connect(bus);
    fbuf = new Uint8Array(analyser.frequencyBinCount);
    return true;
  }

  /* 샘플 곡용 생성 신시사이저: 곡마다 다른 음계·템포·패턴 */
  const SCALES = [[0, 2, 3, 7, 8], [0, 3, 5, 7, 10], [0, 1, 5, 7, 8], [0, 2, 4, 7, 9], [0, 2, 3, 5, 7, 8, 11]];
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  function tone(t, f, dur, type, g, dest, glide, attack) {
    const o = ac.createOscillator(), a = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (glide) o.frequency.exponentialRampToValueAtTime(f * glide, t + dur);
    a.gain.setValueAtTime(0.0001, t);
    a.gain.exponentialRampToValueAtTime(g, t + (attack || 0.008));
    a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(a); a.connect(dest); o.start(t); o.stop(t + dur + 0.05);
  }
  function Synth(track, offset) {
    const r = rng(track.seed);
    const bpm = 78 + Math.floor(r() * 46), step = 60 / bpm / 4;
    const scale = SCALES[Math.floor(r() * SCALES.length)], root = 45 + Math.floor(r() * 9);
    const pat = Array.from({ length: 16 }, () => r() < 0.6 ? Math.floor(r() * scale.length * 2) : -1);
    const prog = [0, 1 + Math.floor(r() * (scale.length - 1)), Math.floor(r() * scale.length), 2 + Math.floor(r() * (scale.length - 2))];
    const lead = r() < 0.5 ? 'triangle' : 'sine';
    const out = ac.createGain(); out.gain.value = 0.0001;
    const comp = ac.createDynamicsCompressor();
    out.connect(comp); comp.connect(bus);
    out.gain.setTargetAtTime(0.9, ac.currentTime, 0.08);
    const dly = ac.createDelay(1), fb = ac.createGain(), wet = ac.createGain();
    dly.delayTime.value = step * 3; fb.gain.value = 0.36; wet.gain.value = 0.32;
    dly.connect(fb); fb.connect(dly); dly.connect(wet); wet.connect(out);
    const leadBus = ac.createGain(); leadBus.connect(out); leadBus.connect(dly);
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 340; lp.Q.value = 6; lp.connect(out);
    const start = ac.currentTime - offset;
    let n = Math.max(0, Math.ceil(offset / step));
    function play(i, t) {
      const bar = Math.floor(i / 16) % 4, s = i % 16, deg = prog[bar], L = scale.length;
      const p = pat[s];
      if (p >= 0) { const d = p + deg; tone(t, mtof(root + 12 + scale[d % L] + 12 * Math.floor(d / L)), step * 1.7, lead, 0.08, leadBus); }
      if (s === 0 || s === 10) tone(t, mtof(root - 12 + scale[deg % L]), step * (s ? 5 : 9), 'sawtooth', 0.11, lp, 0, 0.02);
      if (s === 0 && bar % 2 === 0) [0, 2, 4].forEach(k => { const f = mtof(root + scale[(deg + k) % L] + (deg + k >= L ? 12 : 0)); tone(t, f, step * 30, 'sine', 0.035, out, 0, 0.8); tone(t, f * 1.006, step * 30, 'triangle', 0.02, out, 0, 1.1); });
      if (s % 8 === 4) tone(t, 120, 0.28, 'sine', 0.22, out, 0.35);
      if (Math.random() < 0.05) tone(t, mtof(root + 36 + scale[Math.floor(Math.random() * L)]), 0.35, 'sine', 0.03, leadBus, Math.random() < 0.5 ? 1.5 : 0.66, 0.01);
    }
    const tick = () => { while (start + n * step < ac.currentTime + 0.15) { play(n, Math.max(ac.currentTime, start + n * step)); n++; } };
    tick();
    const iv = setInterval(tick, 40);
    return {
      stop() {
        clearInterval(iv);
        const t = ac.currentTime;
        out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(0.0001, t, 0.04);
        setTimeout(() => { try { out.disconnect(); comp.disconnect(); } catch (e) { /* 이미 끊김 */ } }, 500);
      }
    };
  }

  const el = () => mode === 'file' ? fileAudio : urlAudio;
  function stopAll() { if (synth) { synth.stop(); synth = null; } fileAudio.pause(); urlAudio.pause(); }
  function media(t) {
    try { if ('mediaSession' in navigator && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: t.artist, album: t.album }); } catch (e) { /* 미지원 */ }
  }
  function load(t, autoplay) {
    stopAll();
    st.cur = t; st.demoPos = 0;
    mode = t.file ? 'file' : t.url ? 'url' : 'demo';
    if (mode === 'file') { if (fileAudio._u) URL.revokeObjectURL(fileAudio._u); fileAudio._u = URL.createObjectURL(t.file); fileAudio.src = fileAudio._u; }
    if (mode === 'url') urlAudio.src = t.url;
    emit('track', t); media(t);
    if (autoplay !== false) resume(); else { st.playing = false; emit('state'); }
  }
  function resume() {
    if (!st.cur) { if (lib.length) play(lib[0], lib); return; }
    const ok = ensure();
    if (ac && ac.state === 'suspended') ac.resume();
    if (mode === 'demo') {
      if (!ok) { toast('이 브라우저는 Web Audio를 지원하지 않아요'); return; }
      if (synth) synth.stop();
      synth = Synth(st.cur, st.demoPos); st.demoStart = ac.currentTime - st.demoPos;
    } else {
      urlAudio.volume = st.vol;
      const p = el().play();
      if (p && p.catch) p.catch(() => { if (st.playing) { st.playing = false; emit('state'); } });
    }
    st.playing = true; emit('state');
  }
  function pause() {
    if (!st.playing) return;
    if (mode === 'demo') { st.demoPos = pos(); if (synth) synth.stop(); synth = null; } else el().pause();
    st.playing = false; emit('state');
  }
  const toggle = () => st.playing ? pause() : resume();
  function pos() {
    if (!st.cur) return 0;
    if (mode === 'demo') return st.playing && ac ? ac.currentTime - st.demoStart : st.demoPos;
    return el().currentTime || 0;
  }
  function dur() {
    if (!st.cur) return 0;
    if (mode !== 'demo') { const d = el().duration; if (isFinite(d) && d > 0) return d; }
    return st.cur.dur || 0;
  }
  function seek(frac) {
    const d = dur(); if (!d) return;
    const t = Math.max(0, Math.min(d - 0.25, frac * d));
    if (mode === 'demo') {
      st.demoPos = t;
      if (st.playing) { if (synth) synth.stop(); synth = Synth(st.cur, t); st.demoStart = ac.currentTime - t; }
    } else el().currentTime = t;
    emit('time');
  }
  function onEnd() {
    if (st.repeat === 'one') {
      if (mode === 'demo') { st.demoPos = 0; if (st.playing) { if (synth) synth.stop(); synth = Synth(st.cur, 0); st.demoStart = ac.currentTime; } }
      else { el().currentTime = 0; el().play(); }
      return;
    }
    next(true);
  }
  function next(auto) {
    const q = st.queue; if (!q.length) return;
    let i;
    if (st.shuffle && q.length > 1) { i = Math.floor(Math.random() * (q.length - 1)); if (i >= st.qi) i++; }
    else i = st.qi + 1;
    if (i >= q.length) {
      if (auto === true && st.repeat === 'off') { pause(); st.demoPos = 0; if (mode !== 'demo') el().currentTime = 0; emit('time'); return; }
      i = 0;
    }
    st.qi = i; load(q[i]);
  }
  function prev() {
    if (pos() > 3) { seek(0); return; }
    const q = st.queue; if (!q.length) return;
    st.qi = (st.qi - 1 + q.length) % q.length; load(q[st.qi]);
  }
  function play(t, list) {
    if (!t) return;
    st.queue = (list && list.length ? list : lib).slice();
    st.qi = Math.max(0, st.queue.indexOf(t));
    if (st.cur === t) { toggle(); return; }
    load(t);
  }
  function cue(t, list) {
    if (!t) return;
    st.queue = (list && list.length ? list : lib).slice();
    st.qi = Math.max(0, st.queue.indexOf(t));
    load(t, false);
  }
  const upNext = n => { const q = st.queue, out = []; for (let k = 1; k <= n && k < q.length; k++) out.push(q[(st.qi + k) % q.length]); return out; };
  function setVol(v) { st.vol = Math.max(0, Math.min(1, v)); if (bus) bus.gain.value = st.vol; urlAudio.volume = st.vol; store.set('xeno.vol', st.vol); emit('vol'); }
  function toggleShuffle() { st.shuffle = !st.shuffle; emit('state'); toast(st.shuffle ? '셔플 켜짐' : '셔플 꺼짐'); }
  function cycleRepeat() { st.repeat = st.repeat === 'off' ? 'all' : st.repeat === 'all' ? 'one' : 'off'; emit('state'); toast({ off: '반복 꺼짐', all: '전체 반복', one: '한 곡 반복' }[st.repeat]); }

  fileAudio.addEventListener('ended', onEnd);
  urlAudio.addEventListener('ended', onEnd);
  fileAudio.addEventListener('loadedmetadata', () => { if (st.cur && st.cur.file && isFinite(fileAudio.duration)) { st.cur.dur = fileAudio.duration; emit('time'); } });
  urlAudio.addEventListener('loadedmetadata', () => { if (st.cur && st.cur.url && isFinite(urlAudio.duration)) { st.cur.dur = urlAudio.duration; emit('time'); } });
  fileAudio.addEventListener('error', () => { if (mode === 'file') { st.playing = false; emit('state'); toast('이 파일 형식은 이 브라우저에서 재생할 수 없어요'); } });
  urlAudio.addEventListener('error', () => {
    if (mode !== 'url') return;
    st.playing = false; emit('state');
    const i = lib.indexOf(st.cur);
    if (i >= 0 && !st.cur.dur) { lib.splice(i, 1); emit('library'); }
    toast('스트림을 열 수 없어요. 주소와 NAS 공유 설정을 확인하세요');
  });
  setInterval(() => { if (st.cur && st.playing) { emit('time'); if (mode === 'demo' && pos() >= dur()) onEnd(); } }, 250);
  try {
    const ms = navigator.mediaSession;
    if (ms) {
      ms.setActionHandler('play', resume); ms.setActionHandler('pause', pause);
      ms.setActionHandler('previoustrack', prev); ms.setActionHandler('nexttrack', () => next());
    }
  } catch (e) { /* 미지원 */ }

  /* 스펙트럼: n개 로그 밴드, 0..1. 분석이 불가하면(외부 스트림·정지) 부드러운 가짜 파형 */
  const bandCache = {};
  function bands(n) {
    const out = bandCache[n] || (bandCache[n] = new Float32Array(n));
    const live = ac && st.playing && mode !== 'url';
    if (live) analyser.getByteFrequencyData(fbuf);
    const t = performance.now() / 1000, amp = st.playing ? 0.55 : 0.1;
    for (let i = 0; i < n; i++) {
      let v;
      if (live) {
        const a = Math.floor(2 * Math.pow(400, i / n)), b = Math.max(a + 1, Math.floor(2 * Math.pow(400, (i + 1) / n)));
        let m = 0; for (let k = a; k < b && k < fbuf.length; k++) if (fbuf[k] > m) m = fbuf[k];
        v = m / 255;
      } else {
        v = amp * (0.55 + 0.45 * Math.sin(t * (st.playing ? 3.1 : 0.9) + i * 0.45) * Math.sin(t * 0.7 + i * 0.13));
        if (st.playing) v *= 0.65 + 0.35 * Math.abs(Math.sin(t * 2.2 + i * 0.7));
      }
      out[i] = out[i] * 0.55 + v * 0.45;
    }
    return out;
  }
  function energy() {
    const b = bands(48); let lo = 0, all = 0;
    for (let i = 0; i < 48; i++) { all += b[i]; if (i < 6) lo += b[i]; }
    return { bass: lo / 6, all: all / 48 };
  }

  /* ---------- 외계 문자 ---------- */
  const GP = [[2, 2], [8, 2], [14, 2], [2, 8], [8, 8], [14, 8], [2, 14], [8, 14], [14, 14]];
  const gCache = {};
  function glyphPath(seed) {
    if (gCache[seed]) return gCache[seed];
    const r = rng(seed * 7919 + 13);
    let p = GP[Math.floor(r() * 9)], d = 'M' + p;
    const k = 2 + Math.floor(r() * 3);
    for (let i = 0; i < k; i++) {
      const q = GP[Math.floor(r() * 9)], c = r();
      d += c < 0.22 ? 'M' + q : c < 0.55 ? 'Q8,8 ' + q : 'L' + q;
    }
    if (r() < 0.55) { const q = GP[Math.floor(r() * 9)]; d += 'M' + (q[0] - 1.4) + ',' + q[1] + 'a1.4,1.4 0 1,0 2.8,0a1.4,1.4 0 1,0 -2.8,0'; }
    return (gCache[seed] = d);
  }
  function glyphs(text, size, max) {
    const ch = Array.from(String(text)).filter(c => c.trim()).slice(0, max || 12);
    const w = 20, n = Math.max(1, ch.length), h = size || 16;
    return '<svg class="glyphs" viewBox="-1 -1 ' + (n * w) + ' 18" height="' + h + '" width="' + (h * n * w / 18).toFixed(1) + '" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      ch.map((c, i) => '<path transform="translate(' + (i * w) + ' 0)" d="' + glyphPath(c.codePointAt(0)) + '"/>').join('') + '</svg>';
  }

  /* ---------- 아이콘 ---------- */
  const ICONS = {
    play: 'M7 4.5v15l13-7.5z',
    pause: 'M6 4h4.2v16H6zM13.8 4H18v16h-4.2z',
    next: 'M4.5 4.5v15l11-7.5zM17.5 4H20v16h-2.5z',
    prev: 'M19.5 4.5v15l-11-7.5zM4 4h2.5v16H4z',
    shuffle: 'M3 6.5h3.2c4.6 0 6.4 11 11 11H21M3 17.5h3.2c1.7 0 3-1.6 4-3.6M13.7 10.1c1.1-2.1 2.4-3.6 4.1-3.6H21M18.2 3.7 21 6.5l-2.8 2.8M18.2 14.7 21 17.5l-2.8 2.8',
    repeat: 'M4 11.5V9.8A3.3 3.3 0 0 1 7.3 6.5H20M17 3.5l3 3-3 3M20 12.5v1.7a3.3 3.3 0 0 1-3.3 3.3H4M7 20.5l-3-3 3-3',
    home: 'M3.5 10.5 12 3.5l8.5 7V20a.5.5 0 0 1-.5.5h-5.2v-6.2H9.2v6.2H4a.5.5 0 0 1-.5-.5z',
    search: 'M10.5 18a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15zM16 16l5 5',
    library: 'M4.5 3.5v17M9.5 3.5v17M14 4.2l5.5 16.3',
    signal: 'M12 13.5v7.5M9.2 9.2a4 4 0 0 0 0 5.6M14.8 9.2a4 4 0 0 1 0 5.6M6.3 6.3a8 8 0 0 0 0 11.4M17.7 6.3a8 8 0 0 1 0 11.4M13.4 12a1.4 1.4 0 1 1-2.8 0 1.4 1.4 0 0 1 2.8 0z',
    phone: 'M8 2.5h8A1.5 1.5 0 0 1 17.5 4v16a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 20V4A1.5 1.5 0 0 1 8 2.5zM10.8 18.5h2.4',
    cloud: 'M7 19h10.2a4.3 4.3 0 0 0 .5-8.6A6 6 0 0 0 6.1 9.3 4.9 4.9 0 0 0 7 19z',
    nas: 'M4 3.5h16v7H4zM4 13.5h16v7H4zM7.5 7h.01M7.5 17h.01M11.5 7h5M11.5 17h5',
    heart: 'M12 20.2s-8-4.7-8-10.4a4.4 4.4 0 0 1 8-2.6 4.4 4.4 0 0 1 8 2.6c0 5.7-8 10.4-8 10.4z',
    plus: 'M12 5v14M5 12h14',
    vol: 'M4 9.5h3.5l4.5-4v13l-4.5-4H4zM15.5 9a4 4 0 0 1 0 6M18.2 6.3a7.8 7.8 0 0 1 0 11.4',
    down: 'M6 9.5l6 6 6-6',
    left: 'M15 5l-7 7 7 7',
    right: 'M9 5l7 7-7 7',
    folder: 'M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2.5h8.5A1.5 1.5 0 0 1 21 9v9.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z',
    link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.5 1.5M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.5-1.5',
    queue: 'M4 6h16M4 12h10M4 18h10M16.5 14.5v6l4.5-3z',
    sun: 'M12 16.2a4.2 4.2 0 1 0 0-8.4 4.2 4.2 0 0 0 0 8.4zM12 2.8v2.1M12 19.1v2.1M2.8 12h2.1M19.1 12h2.1M5.5 5.5 7 7M17 17l1.5 1.5M5.5 18.5 7 17M17 7l1.5-1.5',
    moon: 'M20.2 14.6A8.3 8.3 0 0 1 9.4 3.8a8.3 8.3 0 1 0 10.8 10.8z',
    auto: 'M12 20.5a8.5 8.5 0 1 1 0-17 8.5 8.5 0 0 1 0 17zM12 3.5v17M8.6 4.3v15.4M5.6 6.6v10.8'
  };
  const FILLED = { play: 1, pause: 1, next: 1, prev: 1 };
  function icon(n, s) {
    s = s || 22;
    return '<svg class="i i-' + n + '" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" aria-hidden="true" ' +
      (FILLED[n] ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"') +
      '><path d="' + ICONS[n] + '"/></svg>';
  }

  window.XENO = {
    SRC, sources, lib, on, emit, toast, store, hash, rng, esc, fmt, greet, icon, glyphs, glyphPath,
    byId, filter, search, count, albums, providerCount, like,
    addFiles, addUrl, pick, toggleCloud, toggleNas, addNas,
    P: {
      play, cue, toggle, resume, pause, next, prev, seek, pos, dur, bands, energy, upNext, setVol, toggleShuffle, cycleRepeat,
      get cur() { return st.cur; }, get playing() { return st.playing; }, get shuffle() { return st.shuffle; },
      get repeat() { return st.repeat; }, get vol() { return st.vol; }, get queue() { return st.queue; },
      get live() { return mode === 'file' || mode === 'demo'; }
    }
  };
})();
