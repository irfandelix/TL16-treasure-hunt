import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { supabase } from '../lib/supabaseClient';
import SoloGamePrepScreen from './SoloGamePrepScreen';
import PlayerAvatar from './PlayerAvatar';
import {
  BED_POS,
  CROP_SPRITES,
  DOG_FEED_COST,
  DOG_GUARD_MS,
  DOG_MAX_FEEDS_PER_DAY,
  FERTILIZE_REWARD_COINS,
  MUTATIONS,
  SEEDS,
  SHIBA_HOME,
  STEAL_COOLDOWN_MS,
  addItemToStorage,
  computeLevelFromExp,
  createInitialMissions,
  createInitialPlots,
  evaluateStealAttempt,
  formatRemainingTime,
  getGuardStatus,
  getItemSellPrice,
  getMutationById,
  getPlotStage,
  getSeedById,
  getTodayWibDate,
  isQuietHoursWib,
  isSundayWib,
  normalizeFeedsForToday,
  normalizeMissionsForToday,
  rollMutationForPlot
} from '../lib/kebunLogic';

function downloadShowcasePng(seed, mut, ownerName) {
  if (!seed || !mut) return;
  const c = document.createElement('canvas');
  c.width = 720;
  c.height = 900;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FBF8F1';
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.strokeStyle = '#194A32';
  ctx.lineWidth = 10;
  ctx.strokeRect(28, 28, c.width - 56, c.height - 56);
  ctx.strokeStyle = '#DCD2C0';
  ctx.lineWidth = 2;
  ctx.strokeRect(44, 44, c.width - 88, c.height - 88);

  ctx.fillStyle = '#194A32';
  ctx.font = 'bold 24px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('PAMERAN KEBUN SEDULUR 16', 360, 108);

  ctx.fillStyle = '#1C1A17';
  ctx.font = 'bold 46px Georgia, serif';
  ctx.fillText(`${seed.name} ${mut.label}`, 360, 174);

  const grad = ctx.createRadialGradient(360, 440, 30, 360, 440, 190);
  grad.addColorStop(0, '#FEF3C7');
  grad.addColorStop(1, '#F3ECE0');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(360, 440, 190, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#D6CBB6';
  ctx.lineWidth = 4;
  ctx.stroke();

  const img = new Image();
  img.onload = () => {
    ctx.save();
    if (mut.id === 'kristal') ctx.filter = 'hue-rotate(120deg) saturate(1.28) brightness(1.08)';
    else if (mut.id === 'emas') ctx.filter = 'sepia(0.45) saturate(1.65) brightness(1.1)';
    else if (mut.id === 'legenda') ctx.filter = 'hue-rotate(250deg) saturate(1.45) brightness(1.08)';
    else if (mut.id === 'mythic') ctx.filter = 'saturate(1.7) contrast(1.14) brightness(1.12)';
    const scale = Math.min(280 / img.width, 280 / img.height);
    const w = img.width * scale;
    const h = img.height * scale;
    ctx.drawImage(img, 360 - w / 2, 440 - h / 2, w, h);
    ctx.restore();

    ctx.fillStyle = mut.solidBg || mut.badgeBg;
    ctx.beginPath();
    ctx.roundRect(250, 650, 220, 48, 24);
    ctx.fill();
    ctx.fillStyle = '#FEF3C7';
    ctx.font = 'bold 24px monospace';
    ctx.fillText(`${mut.label.toUpperCase()} · ${mut.mult}X`, 360, 682);

    const val = seed.sell * mut.mult;
    ctx.fillStyle = '#1C1A17';
    ctx.font = 'bold 30px monospace';
    ctx.fillText(`Nilai ${val.toLocaleString('id-ID')} Coin`, 360, 750);

    ctx.fillStyle = '#5C5549';
    ctx.font = '24px sans-serif';
    ctx.fillText(`Milik ${ownerName}`, 360, 796);
    ctx.font = '18px monospace';
    ctx.fillText('1 Dekade Teknik Lingkungan UPNVY 2016', 360, 836);

    const a = document.createElement('a');
    a.download = `kebun-tl16-${seed.id}-${mut.id}.png`.toLowerCase();
    a.href = c.toDataURL('image/png');
    a.click();
  };
  img.src = CROP_SPRITES[seed.id];
}

export default function KebunGame({ user, avatarConfig = null, onBack }) {
  const [started, setStarted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [garden, setGarden] = useState(null);
  const [friends, setFriends] = useState([]);
  const [visitingNim, setVisitingNim] = useState(null);
  const [visitLogs, setVisitLogs] = useState([]);
  const [alreadyStoleMap, setAlreadyStoleMap] = useState({});
  const [recapLogs, setRecapLogs] = useState([]);
  const [showRecap, setShowRecap] = useState(false);
  const [showHowTo, setShowHowTo] = useState(false);
  const [showcaseModal, setShowcaseModal] = useState(null);

  const [tab, setTab] = useState('tanam');
  const [selectedPlot, setSelectedPlot] = useState(0);
  const [selectedSeed, setSelectedSeed] = useState('tomato');
  const [note, setNote] = useState('Tanam bibit, rawat Shiba penjaga, dan kunjungi kebun Sedulur 16!');
  const [nowMs, setNowMs] = useState(Date.now());
  const [plotFx, setPlotFx] = useState({});
  const [shibaState, setShibaState] = useState({
    left: SHIBA_HOME.left,
    top: SHIBA_HOME.top,
    mode: 'idle', // idle | running | barking | returning
    bubble: '',
    bubbleKind: 'bark'
  });

  const stageCenterRef = useRef(null);
  const farmFrameRef = useRef(null);
  const panRef = useRef({ x: 0, y: 0, minX: 0, maxX: 0, minY: 0, maxY: 0, custom: false });
  const shibaTimersRef = useRef([]);

  const clearShibaTimers = () => {
    shibaTimersRef.current.forEach((id) => clearTimeout(id));
    shibaTimersRef.current = [];
  };

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 15000);
    return () => {
      clearInterval(id);
      clearShibaTimers();
    };
  }, []);

  const triggerPlotFx = (idx, type) => {
    setPlotFx((prev) => ({ ...prev, [idx]: type }));
    setTimeout(() => {
      setPlotFx((prev) => {
        if (prev[idx] !== type) return prev;
        const next = { ...prev };
        delete next[idx];
        return next;
      });
    }, type === 'steal' ? 660 : 1050);
  };

  const showShibaBubble = (text, kind = 'bark') => {
    clearShibaTimers();
    setShibaState((prev) => ({
      ...prev,
      bubble: text,
      bubbleKind: kind,
      mode: kind === 'feed' ? 'idle' : 'barking'
    }));
    shibaTimersRef.current.push(
      setTimeout(() => {
        setShibaState((prev) => ({ ...prev, bubble: '', mode: 'idle' }));
      }, 1150)
    );
  };

  const sendShibaToPlot = (idx, msg = 'Guk! Guk!') => {
    const target = BED_POS[idx];
    if (!target) return;
    clearShibaTimers();
    const tx = parseFloat(target.left);
    const ty = parseFloat(target.top);
    const parkLeft = `${tx > 55 ? tx - 7.8 : tx + 7.8}%`;
    const parkTop = `${ty + 1.0}%`;

    setShibaState({ left: parkLeft, top: parkTop, mode: 'running', bubble: msg, bubbleKind: 'bark' });
    shibaTimersRef.current.push(
      setTimeout(() => {
        setShibaState((prev) => ({ ...prev, mode: 'barking' }));
      }, 540)
    );
    shibaTimersRef.current.push(
      setTimeout(() => {
        setShibaState((prev) => ({
          ...prev,
          left: SHIBA_HOME.left,
          top: SHIBA_HOME.top,
          mode: 'returning',
          bubble: ''
        }));
      }, 1600)
    );
    shibaTimersRef.current.push(
      setTimeout(() => {
        setShibaState({
          left: SHIBA_HOME.left,
          top: SHIBA_HOME.top,
          mode: 'idle',
          bubble: '',
          bubbleKind: 'bark'
        });
      }, 2180)
    );
  };

  const applyPan = useCallback(() => {
    const frame = farmFrameRef.current;
    if (!frame) return;
    const p = panRef.current;
    p.x = Math.max(p.minX, Math.min(p.maxX, p.x));
    p.y = Math.max(p.minY, Math.min(p.maxY, p.y));
    frame.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px)`;
  }, []);

  const fitCoverFrame = useCallback(() => {
    const box = stageCenterRef.current;
    const frame = farmFrameRef.current;
    if (!box || !frame) return;
    const bw = box.clientWidth;
    const bh = box.clientHeight;
    if (!bw || !bh) return;
    const unit = Math.max(bw / 16, bh / 9);
    const fw = Math.ceil(16 * unit);
    const fh = Math.ceil(9 * unit);
    frame.style.width = `${fw}px`;
    frame.style.height = `${fh}px`;
    const p = panRef.current;
    p.minX = Math.min(0, bw - fw);
    p.maxX = 0;
    p.minY = Math.min(0, bh - fh);
    p.maxY = 0;
    if (!p.custom) {
      const anchorX = bw / bh < 1.15 ? 0.44 : 0.485;
      p.x = bw < fw ? Math.round(bw * 0.5 - fw * anchorX) : 0;
      p.y = bh < fh ? Math.round((bh - fh) * 0.55) : 0;
    }
    applyPan();
  }, [applyPan]);

  useEffect(() => {
    if (!started || loading) return;
    fitCoverFrame();
    const box = stageCenterRef.current;
    const ro = box && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fitCoverFrame) : null;
    if (ro && box) ro.observe(box);
    window.addEventListener('resize', fitCoverFrame);
    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener('resize', fitCoverFrame);
    };
  }, [started, loading, fitCoverFrame]);

  const loadData = useCallback(async () => {
    if (!user?.nim) return;
    setLoading(true);
    try {
      const { data: existing, error } = await supabase
        .from('kebun_alumni')
        .select('*')
        .eq('nim', user.nim)
        .maybeSingle();
      if (error) throw error;

      let myRow = existing;
      if (!myRow) {
        const fresh = {
          nim: user.nim,
          nama: user.nama || user.nim,
          level: 1,
          exp: 0,
          coins: 500,
          mood: 80,
          guard_until: null,
          feeds_today: 0,
          last_feed_date: getTodayWibDate(),
          plots: createInitialPlots(),
          storage: [],
          gallery: [],
          showcase: null,
          missions: createInitialMissions(),
          missions_date: getTodayWibDate()
        };
        const { data: inserted, error: insErr } = await supabase
          .from('kebun_alumni')
          .upsert(fresh, { onConflict: 'nim' })
          .select('*')
          .single();
        if (insErr) throw insErr;
        myRow = inserted;
      }

      const feeds = normalizeFeedsForToday(myRow.feeds_today, myRow.last_feed_date);
      const missionsNorm = normalizeMissionsForToday(myRow.missions, myRow.missions_date);
      const normalized = {
        ...myRow,
        feeds_today: feeds.feedsToday,
        last_feed_date: feeds.lastFeedDate,
        missions: missionsNorm.missions,
        missions_date: missionsNorm.missionsDate,
        plots: Array.isArray(myRow.plots) && myRow.plots.length === 9 ? myRow.plots : createInitialPlots(),
        storage: Array.isArray(myRow.storage) ? myRow.storage : [],
        gallery: Array.isArray(myRow.gallery) ? myRow.gallery : []
      };
      setGarden(normalized);

      const { data: friendRows } = await supabase
        .from('kebun_alumni')
        .select('*')
        .neq('nim', user.nim)
        .order('level', { ascending: false })
        .limit(40);
      setFriends(friendRows || []);

      // Check steal cooldown map for past 24h
      const sinceIso = new Date(Date.now() - STEAL_COOLDOWN_MS).toISOString();
      const { data: mySteals } = await supabase
        .from('kebun_logs')
        .select('owner_nim, created_at')
        .eq('actor_nim', user.nim)
        .in('action', ['steal_ok', 'steal_bark'])
        .gte('created_at', sinceIso);
      const map = {};
      (mySteals || []).forEach((r) => {
        map[r.owner_nim] = true;
      });
      setAlreadyStoleMap(map);

      // Recap logs since last_recap_at
      const { data: incomingLogs } = await supabase
        .from('kebun_logs')
        .select('*')
        .eq('owner_nim', user.nim)
        .gt('created_at', myRow.last_recap_at || sinceIso)
        .order('created_at', { ascending: false })
        .limit(12);
      if (incomingLogs && incomingLogs.length > 0) {
        setRecapLogs(incomingLogs);
        setShowRecap(true);
      }
    } catch (err) {
      console.error('Gagal memuat kebun:', err);
      setNote('Gagal memuat kebun dari server. Coba muat ulang sebentar lagi.');
    } finally {
      setLoading(false);
    }
  }, [user?.nim, user?.nama]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const saveGardenPatch = async (patch) => {
    setGarden((prev) => (prev ? { ...prev, ...patch } : prev));
    const { error } = await supabase
      .from('kebun_alumni')
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq('nim', user.nim);
    if (error) console.error('Gagal menyimpan kebun:', error);
  };

  const addKlasemenPoints = async (pts) => {
    if (!pts || pts <= 0) return;
    try {
      const { data } = await supabase.from('alumni').select('skor_kebun').eq('nim', user.nim).maybeSingle();
      const next = Number(data?.skor_kebun || 0) + pts;
      await supabase.from('alumni').update({ skor_kebun: next }).eq('nim', user.nim);
    } catch (err) {
      console.error('Gagal update skor_kebun:', err);
    }
  };

  const bumpMission = (missions, id, amount = 1) =>
    missions.map((m) => (m.id === id ? { ...m, progress: Math.min(m.goal, (m.progress || 0) + amount) } : m));

  const visitingFriend = useMemo(
    () => (visitingNim ? friends.find((f) => f.nim === visitingNim) || null : null),
    [friends, visitingNim]
  );

  const openFriendGarden = async (friend) => {
    setVisitingNim(friend.nim);
    setNote(`Mengunjungi kebun ${friend.nama}. Klik langsung tanaman untuk memupuk atau mencuri.`);
    const { data: logs } = await supabase
      .from('kebun_logs')
      .select('*')
      .eq('owner_nim', friend.nim)
      .order('created_at', { ascending: false })
      .limit(8);
    setVisitLogs(logs || []);
  };

  const sundayBonus = isSundayWib(nowMs);
  const quietHours = isQuietHoursWib(nowMs);

  const handleFeedDog = async () => {
    if (!garden) return;
    if (garden.feeds_today >= DOG_MAX_FEEDS_PER_DAY) {
      showShibaBubble('Kenyang 2/2', 'feed');
      setNote(`Batas pakan Shiba hari ini sudah penuh (${garden.feeds_today}/${DOG_MAX_FEEDS_PER_DAY}).`);
      return;
    }
    if (garden.coins < DOG_FEED_COST) {
      showShibaBubble('Coin kurang', 'bark');
      setNote(`Coin belum cukup untuk memberi makan Shiba (${DOG_FEED_COST} Coin).`);
      return;
    }
    const baseMs =
      garden.guard_until && new Date(garden.guard_until).getTime() > Date.now()
        ? new Date(garden.guard_until).getTime()
        : Date.now();
    const nextGuard = new Date(baseMs + DOG_GUARD_MS).toISOString();
    const nextFeeds = garden.feeds_today + 1;
    const nextMood = Math.min(100, (garden.mood || 80) + 12);
    const nextCoins = garden.coins - DOG_FEED_COST;
    showShibaBubble('Siaga +4j!', 'feed');
    setNote(`Shiba Siaga +4 jam (${nextFeeds}/${DOG_MAX_FEEDS_PER_DAY} makan). Legenda & Mythic terkunci, lainnya 50% dihalau.`);
    await saveGardenPatch({
      coins: nextCoins,
      mood: nextMood,
      guard_until: nextGuard,
      feeds_today: nextFeeds,
      last_feed_date: getTodayWibDate()
    });
  };

  const handleUnlockPlot = async (idx) => {
    const plot = garden.plots[idx];
    if (!plot || plot.unlocked || garden.coins < plot.cost) return;
    const nextPlots = garden.plots.map((p, i) => (i === idx ? { ...p, unlocked: true } : p));
    setNote(`Petak #${idx + 1} berhasil dibuka!`);
    await saveGardenPatch({ coins: garden.coins - plot.cost, plots: nextPlots });
  };

  const handlePlant = async (idx) => {
    const seed = getSeedById(selectedSeed);
    if (!seed || garden.coins < seed.cost) {
      setNote('Coin belum cukup untuk membeli bibit ini.');
      return;
    }
    const now = Date.now();
    const nextPlots = garden.plots.map((p, i) =>
      i === idx
        ? {
            ...p,
            seedId: seed.id,
            plantedAt: now,
            readyAt: now + seed.mins * 60000,
            watered: false,
            fertilized: false,
            mutationId: null
          }
        : p
    );
    const nextMissions = bumpMission(garden.missions, 'm1', 1);
    setNote(`Menanam ${seed.name} (${seed.time}) di Petak #${idx + 1}.`);
    await saveGardenPatch({ coins: garden.coins - seed.cost, plots: nextPlots, missions: nextMissions });
  };

  const handleWater = async (idx) => {
    const plot = garden.plots[idx];
    if (!plot || !plot.seedId) return;
    const now = Date.now();
    const nextReady = plot.watered ? plot.readyAt : Math.min(plot.readyAt || now, Math.max(now, (plot.readyAt || now) - 5 * 60000));
    const rolled = !plot.mutationId && plot.watered === false ? rollMutationForPlot({ mood: garden.mood, fertilized: plot.fertilized }) : null;
    const nextPlots = garden.plots.map((p, i) =>
      i === idx
        ? { ...p, watered: true, readyAt: nextReady, mutationId: p.mutationId || (rolled ? rolled.id : null) }
        : p
    );
    triggerPlotFx(idx, 'fert');
    setNote(
      rolled
        ? `${getSeedById(plot.seedId)?.name} bermutasi menjadi ${rolled.label}!`
        : `Petak #${idx + 1} disiram! Waktu tunggu berkurang.`
    );
    await saveGardenPatch({ plots: nextPlots, missions: bumpMission(garden.missions, 'm3', 1) });
  };

  const handleHarvest = async (idx) => {
    const plot = garden.plots[idx];
    if (!plot || !plot.seedId || getPlotStage(plot, nowMs) !== 4) return;
    const seed = getSeedById(plot.seedId);
    const rolled = plot.mutationId ? getMutationById(plot.mutationId) : rollMutationForPlot({ mood: garden.mood, fertilized: plot.fertilized });
    const qty = sundayBonus ? 2 : 1;
    const nextStorage = addItemToStorage(garden.storage, seed.id, rolled ? rolled.id : null, 'Panen sendiri', qty);
    const nextExp = (garden.exp || 0) + seed.exp * qty;
    const nextLevel = computeLevelFromExp(nextExp);
    const nextGallery = [...garden.gallery];
    let bonusPts = 0;
    if (rolled && !nextGallery.some((g) => g.seedId === seed.id && g.mutationId === rolled.id)) {
      nextGallery.push({ seedId: seed.id, mutationId: rolled.id });
      bonusPts = 300;
    }
    const nextPlots = garden.plots.map((p, i) =>
      i === idx
        ? { ...p, seedId: null, plantedAt: null, readyAt: null, watered: false, fertilized: false, mutationId: null }
        : p
    );
    setNote(
      `Panen ${qty}× ${seed.name}${rolled ? ` ${rolled.label}` : ''}${sundayBonus ? ' (Bonus Minggu 2×!)' : ''} masuk ke Gudang.`
    );
    await saveGardenPatch({
      plots: nextPlots,
      storage: nextStorage,
      gallery: nextGallery,
      exp: nextExp,
      level: nextLevel,
      missions: bumpMission(garden.missions, 'm3', 1)
    });
    if (bonusPts > 0) await addKlasemenPoints(bonusPts);
    if (rolled) {
      setShowcaseModal({ seedId: seed.id, mutationId: rolled.id, ownerName: garden.nama });
    }
  };

  const handleVisitPlotClick = async (idx) => {
    if (!visitingFriend || !garden) return;
    const fPlots = Array.isArray(visitingFriend.plots) ? visitingFriend.plots : [];
    const plot = fPlots[idx];
    if (!plot || !plot.unlocked) {
      setNote('Petak ini masih terkunci.');
      return;
    }
    if (!plot.seedId) {
      setNote('Petak ini masih kosong.');
      return;
    }
    const seed = getSeedById(plot.seedId);
    const stage = getPlotStage(plot, nowMs);

    // Growing plant -> fertilize directly (+25 Coin)
    if (stage < 4) {
      if (plot.fertilized) {
        setNote(`${seed.name} ini sudah diberi pupuk.`);
        return;
      }
      const nextFPlots = fPlots.map((p, i) => (i === idx ? { ...p, fertilized: true, watered: true } : p));
      triggerPlotFx(idx, 'fert');
      setFriends((prev) => prev.map((f) => (f.nim === visitingFriend.nim ? { ...f, plots: nextFPlots } : f)));
      await supabase.from('kebun_alumni').update({ plots: nextFPlots, updated_at: new Date().toISOString() }).eq('nim', visitingFriend.nim);
      await supabase.from('kebun_logs').insert({
        owner_nim: visitingFriend.nim,
        actor_nim: user.nim,
        actor_nama: user.nama || user.nim,
        action: 'fertilize',
        plot_idx: idx,
        seed_id: seed.id,
        note: `${user.nama || user.nim} memberi pupuk ke ${seed.name} di Petak #${idx + 1}.`
      });
      await saveGardenPatch({
        coins: garden.coins + FERTILIZE_REWARD_COINS,
        missions: bumpMission(garden.missions, 'm2', 1)
      });
      setNote(`Memberi pupuk ke ${seed.name} milik ${visitingFriend.nama} (+${FERTILIZE_REWARD_COINS} Coin)!`);
      setVisitLogs((prev) => [{ id: `tmp-${Date.now()}`, note: `Kamu memberi pupuk ke ${seed.name} di Petak #${idx + 1}.` }, ...prev].slice(0, 8));
      return;
    }

    // Mature plant -> steal attempt with quiet hours & Shiba guard Opsi 1
    const fGuard = getGuardStatus(visitingFriend.guard_until, nowMs);
    const res = evaluateStealAttempt({
      plot,
      guardActive: fGuard.active,
      alreadyStoleToday: Boolean(alreadyStoleMap[visitingFriend.nim]),
      nowMs
    });

    if (res.status === 'quiet_hours') {
      setNote('Jam tenang (02:00–08:00 WIB): mencuri sementara nonaktif.');
      return;
    }
    if (res.status === 'cooldown') {
      setNote(`Kesempatan mencuri di kebun ${visitingFriend.nama} sudah habis (1/1 hari ini).`);
      return;
    }

    const fullLabel = res.mutation ? `${seed.name} ${res.mutation.label}` : seed.name;

    if (res.status === 'locked') {
      triggerPlotFx(idx, 'bark');
      sendShibaToPlot(idx, 'Guk! Terkunci!');
      setNote(`Shiba berlari menjaga! Tanaman ${res.mutation.label} terkunci penuh.`);
      await supabase.from('kebun_logs').insert({
        owner_nim: visitingFriend.nim,
        actor_nim: user.nim,
        actor_nama: user.nama || user.nim,
        action: 'steal_locked',
        plot_idx: idx,
        seed_id: seed.id,
        mutation_id: res.mutation.id,
        note: `Shiba menghalau pencurian ${fullLabel} di Petak #${idx + 1}.`
      });
      setVisitLogs((prev) => [{ id: `tmp-${Date.now()}`, note: `Shiba menjaga ${fullLabel} di Petak #${idx + 1}.` }, ...prev].slice(0, 8));
      return;
    }

    if (res.consumeQuota) {
      setAlreadyStoleMap((prev) => ({ ...prev, [visitingFriend.nim]: true }));
    }

    if (res.status === 'barked') {
      triggerPlotFx(idx, 'bark');
      sendShibaToPlot(idx, 'Guk! Guk!');
      setNote(`Digonggong Shiba! Pencurian ${fullLabel} gagal (kesempatan mencuri 1/1 terpakai).`);
      await supabase.from('kebun_logs').insert({
        owner_nim: visitingFriend.nim,
        actor_nim: user.nim,
        actor_nama: user.nama || user.nim,
        action: 'steal_bark',
        plot_idx: idx,
        seed_id: seed.id,
        mutation_id: res.mutation ? res.mutation.id : null,
        note: `Digonggong Shiba! Pencurian ${fullLabel} oleh ${user.nama || user.nim} gagal (1/1).`
      });
      setVisitLogs((prev) => [{ id: `tmp-${Date.now()}`, note: `Digonggong Shiba! Pencurian ${fullLabel} gagal (1/1).` }, ...prev].slice(0, 8));
      return;
    }

    // Steal success!
    triggerPlotFx(idx, 'steal');
    const nextStorage = addItemToStorage(
      garden.storage,
      seed.id,
      res.mutation ? res.mutation.id : null,
      `Hasil curian · ${visitingFriend.nama}`,
      1
    );
    const nextGallery = [...garden.gallery];
    if (res.mutation && !nextGallery.some((g) => g.seedId === seed.id && g.mutationId === res.mutation.id)) {
      nextGallery.push({ seedId: seed.id, mutationId: res.mutation.id });
    }
    const nextFPlots = fPlots.map((p, i) =>
      i === idx
        ? { ...p, seedId: null, plantedAt: null, readyAt: null, watered: false, fertilized: false, mutationId: null }
        : p
    );
    setNote(`${fullLabel} berhasil dicabut & masuk ke Gudang! (1/1 terpakai).`);
    setVisitLogs((prev) => [{ id: `tmp-${Date.now()}`, note: `Kamu mencuri ${fullLabel} dari Petak #${idx + 1}.` }, ...prev].slice(0, 8));
    await saveGardenPatch({ storage: nextStorage, gallery: nextGallery });
    setTimeout(async () => {
      setFriends((prev) => prev.map((f) => (f.nim === visitingFriend.nim ? { ...f, plots: nextFPlots } : f)));
      await supabase.from('kebun_alumni').update({ plots: nextFPlots, updated_at: new Date().toISOString() }).eq('nim', visitingFriend.nim);
    }, 640);
    await supabase.from('kebun_logs').insert({
      owner_nim: visitingFriend.nim,
      actor_nim: user.nim,
      actor_nama: user.nama || user.nim,
      action: 'steal_ok',
      plot_idx: idx,
      seed_id: seed.id,
      mutation_id: res.mutation ? res.mutation.id : null,
      note: `${user.nama || user.nim} mencuri 1 ${fullLabel} dari Petak #${idx + 1}.`
    });
  };

  const handleSellStorageItem = async (idx) => {
    const item = garden.storage[idx];
    if (!item) return;
    const gain = getItemSellPrice(item.seedId, item.mutationId);
    const nextStorage = garden.storage
      .map((it, i) => (i === idx ? { ...it, qty: it.qty - 1 } : it))
      .filter((it) => it.qty > 0);
    const seed = getSeedById(item.seedId);
    const mut = item.mutationId ? getMutationById(item.mutationId) : null;
    setNote(`Menjual ${seed ? seed.name : item.seedId}${mut ? ` ${mut.label}` : ''} (+${gain.toLocaleString('id-ID')} Coin).`);
    await saveGardenPatch({ coins: garden.coins + gain, storage: nextStorage });
  };

  const handlePinShowcase = async (seedId, mutationId) => {
    const seed = getSeedById(seedId);
    const mut = getMutationById(mutationId);
    await saveGardenPatch({ showcase: { seedId, mutationId } });
    setShowcaseModal(null);
    setNote(`Memamerkan ${seed?.name} ${mut?.label} di lencana ScoreBoard!`);
  };

  const handleClaimMission = async (missionId) => {
    const m = garden.missions.find((x) => x.id === missionId);
    if (!m || m.claimed || m.progress < m.goal) return;
    const reward = m.reward * (sundayBonus ? 2 : 1);
    const nextMissions = garden.missions.map((x) => (x.id === missionId ? { ...x, claimed: true } : x));
    await saveGardenPatch({ missions: nextMissions });
    await addKlasemenPoints(reward);
    setNote(`Klaim Quest "${m.label}" (+${reward} Poin klasemen${sundayBonus ? ' · Bonus Minggu 2×' : ''})!`);
  };

  const dismissRecap = async () => {
    setShowRecap(false);
    await supabase
      .from('kebun_alumni')
      .update({ last_recap_at: new Date().toISOString() })
      .eq('nim', user.nim);
  };

  // Drag-to-pan handlers
  const handlePointerDown = (e) => {
    if (e.target.closest('button')) return;
    const box = stageCenterRef.current;
    if (!box) return;
    panRef.current.dragging = true;
    panRef.current.custom = true;
    panRef.current.startX = e.clientX;
    panRef.current.startY = e.clientY;
    panRef.current.origX = panRef.current.x;
    panRef.current.origY = panRef.current.y;
    box.setPointerCapture(e.pointerId);
  };
  const handlePointerMove = (e) => {
    if (!panRef.current.dragging) return;
    panRef.current.x = panRef.current.origX + (e.clientX - panRef.current.startX);
    panRef.current.y = panRef.current.origY + (e.clientY - panRef.current.startY);
    applyPan();
  };
  const handlePointerUp = () => {
    panRef.current.dragging = false;
  };

  if (!started) {
    return (
      <div className="min-h-[100dvh] bg-[#F8F6F1] text-zinc-900 p-4 sm:p-6 md:p-8 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="max-w-5xl mx-auto">
          <nav aria-label="Navigasi kembali" className="mb-5 sm:mb-6 pb-4 border-b border-[#DED8CA] flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onBack}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#FFFDF9] border border-[#DED8CA] text-[#14532D] hover:bg-[#EFE9DC] font-bold text-sm transition-colors"
            >
              &larr; Kembali ke Beranda Perayaan
            </button>
            <div className="hidden sm:flex items-center gap-2.5 bg-[#FFFDF9] border border-[#DED8CA] px-3 py-1.5 rounded-xl">
              <PlayerAvatar config={avatarConfig} seed={user?.nim} className="w-7 h-7" alt={user?.nama || 'Peserta'} />
              <span className="text-xs font-bold text-zinc-800">{user?.nama || user?.nim}</span>
            </div>
          </nav>
          <main>
            <SoloGamePrepScreen
              title="Kebun Sedulur 16"
              subtitle="Rawat kebun 3×3 bergaya cat air bersama teman seangkatan Teknik Lingkungan 2016. Picu mutasi langka, jaga dengan Shiba, dan pamerkan hasil panenmu di ScoreBoard."
              artworkSrc="/games/kebun/kebun-prep-icon.webp"
              artworkAlt="Ilustrasi ikon Kebun Sedulur 16 dengan petak kebun, labu, tomat, gembor, koin, dan Shiba penjaga"
              artworkClassName="w-60 sm:w-72 md:w-full max-w-[290px] h-auto object-contain drop-shadow-[0_12px_18px_rgba(24,24,27,0.12)] select-none"
              stats={[
                { value: '3×3', label: 'Petak Kebun' },
                { value: '60×', label: 'Maks. Mutasi' },
                { value: '2×', label: 'Bonus Minggu' }
              ]}
              steps={[
                'Beli bibit di Lapak Bibit (makin mahal makin lama panen), tanam di petak kosong, lalu siram untuk mempercepat tumbuh dan memicu mutasi acak.',
                'Klik langsung Shiba di depan kandang untuk memberi makan (50 Coin, +4 jam Siaga, maks 2×/hari) agar tanaman Legenda & Mythic terkunci dari pencuri.',
                'Kunjungi kebun teman: klik tanaman tumbuh untuk memberi pupuk (+25 Coin), atau cabut tanaman matang (1×/24 jam, nonaktif 02:00–08:00 WIB) untuk masuk ke Gudang.'
              ]}
              scoringTiers={[
                { condition: 'Mutasi Kristal', points: '10× jual' },
                { condition: 'Mutasi Emas', points: '15× jual' },
                { condition: 'Mutasi Legenda', points: '30× jual' },
                { condition: 'Mutasi Mythic', points: '60× jual' },
                { condition: 'Mutasi Baru', points: '+300 poin' },
                { condition: 'Quest Harian', points: 's.d. +300/hr' }
              ]}
              scoringNote="Peluang mutasi dasar 10%, +5% jika mood Shiba >= 70%, dan +10% jika diberi pupuk teman (maks 25%). Bonus Hari Minggu menggandakan hasil panen serta hadiah Quest (2×)."
              startLabel="Mulai Berkebun"
              onStart={() => setStarted(true)}
              onBack={onBack}
            />
          </main>
        </div>
      </div>
    );
  }

  if (loading || !garden) {
    return (
      <div className="min-h-[100dvh] bg-[#FBF8F1] flex flex-col items-center justify-center gap-3 p-6 text-zinc-700">
        <span aria-hidden="true" className="w-8 h-8 border-2 border-[#DCD2C0] border-t-[#194A32] rounded-full animate-spin" />
        <p className="text-sm font-semibold">Membuka halaman Kebun Sedulur 16...</p>
      </div>
    );
  }

  const activeOwner = visitingFriend || garden;
  const activePlots = Array.isArray(activeOwner.plots) && activeOwner.plots.length === 9 ? activeOwner.plots : createInitialPlots();
  const activeGuard = getGuardStatus(activeOwner.guard_until, nowMs);
  const myGuard = getGuardStatus(garden.guard_until, nowMs);
  const totalStored = garden.storage.reduce((sum, it) => sum + (Number(it.qty) || 0), 0);
  const currentPlot = garden.plots[selectedPlot] || garden.plots[0];
  const currentPlotSeed = currentPlot.seedId ? getSeedById(currentPlot.seedId) : null;
  const currentPlotMut = currentPlot.mutationId ? getMutationById(currentPlot.mutationId) : null;
  const currentPlotStage = getPlotStage(currentPlot, nowMs);

  const shibaImgClass =
    shibaState.mode === 'running'
      ? 'kebun-shiba-hop'
      : shibaState.mode === 'returning'
      ? 'kebun-shiba-hop-left'
      : shibaState.mode === 'barking'
      ? 'kebun-shiba-shake'
      : '';

  return (
    <div className="kebun-root w-full h-[100dvh] grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_372px] bg-[#FBF8F1] text-[#1C1A17] overflow-hidden">
      {/* LEFT: Full-bleed Watercolor Farm Stage */}
      <section className="relative flex flex-col justify-between overflow-hidden bg-[#EAE2CE] min-h-0 h-[44dvh] lg:h-full">
        <header className="relative z-10 flex items-center justify-between gap-2 px-3 sm:px-5 py-2.5 border-b border-[#DCD2C0] bg-[#FBF8F1]/95">
          <div className="flex items-baseline gap-2 min-w-0">
            <button
              type="button"
              onClick={visitingFriend ? () => { setVisitingNim(null); setTab('tanam'); } : onBack}
              className="px-2.5 py-1.5 min-h-[34px] rounded-md border border-[#DCD2C0] bg-[#FBF8F1] hover:bg-[#F3ECE0] text-xs font-bold shrink-0"
            >
              {visitingFriend ? 'Kembali' : 'Portal'}
            </button>
            <h1 className="font-bold text-sm sm:text-lg truncate">
              {visitingFriend ? `Kebun ${visitingFriend.nama}` : `Kebun ${garden.nama}`}
            </h1>
            <span className="font-mono text-xs font-bold text-[#194A32] shrink-0">Lv. {activeOwner.level}</span>
          </div>
          {!visitingFriend && (
            <div className="flex items-center gap-2.5 font-mono text-xs font-bold tabular-nums shrink-0">
              <span className="text-[#A16207]">{garden.coins.toLocaleString('id-ID')} Coin</span>
              <span className="w-px h-3 bg-[#DCD2C0]" />
              <span>{garden.exp} EXP</span>
            </div>
          )}
        </header>

        <div
          ref={stageCenterRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="relative flex-1 min-h-0 overflow-hidden bg-[#9DBB8E] cursor-grab active:cursor-grabbing touch-none"
        >
          <div ref={farmFrameRef} className="absolute left-0 top-0 aspect-[16/9] overflow-hidden">
            <img
              src="/games/kebun/farm-bg-nodog.webp"
              alt="Halaman kebun Sedulur 16"
              className="absolute inset-0 w-full h-full object-cover pointer-events-none"
            />

            {/* 3x3 Soil Plots */}
            {activePlots.map((plot, idx) => {
              const pos = BED_POS[idx];
              const stage = getPlotStage(plot, nowMs);
              const mut = plot.mutationId ? getMutationById(plot.mutationId) : null;
              const isSelected = !visitingFriend && selectedPlot === idx;
              const fx = plotFx[idx] || '';
              let tagLabel = '';
              if (!plot.unlocked) tagLabel = visitingFriend ? 'Terkunci' : `Buka ${plot.cost}`;
              else if (plot.seedId) {
                if (mut) tagLabel = mut.label;
                else if (stage === 4) tagLabel = 'Panen';
                else tagLabel = formatRemainingTime((plot.readyAt || nowMs) - nowMs);
              }
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setSelectedPlot(idx);
                    if (visitingFriend) {
                      handleVisitPlotClick(idx);
                      return;
                    }
                    if (stage === 4) handleHarvest(idx);
                  }}
                  style={{ left: pos.left, top: pos.top }}
                  aria-label={`Petak ${idx + 1}`}
                  className="absolute w-[11.4%] h-[11.2%] -translate-x-1/2 -translate-y-1/2 border-0 bg-transparent p-0 cursor-pointer"
                >
                  {isSelected && (
                    <span className="absolute left-1/2 top-1/2 w-[78%] h-[76%] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-[#194A32]/85 bg-[#194A32]/10 pointer-events-none" />
                  )}
                  {plot.seedId && CROP_SPRITES[plot.seedId] && (
                    <img
                      src={CROP_SPRITES[plot.seedId]}
                      alt=""
                      style={{
                        animationDelay: `${(idx * -0.45).toFixed(2)}s`,
                        animationDuration: `${(3.2 + (idx % 4) * 0.38).toFixed(2)}s`
                      }}
                      className={`kebun-crop ${stage < 4 ? 'stage-sprout' : ''} ${mut ? `is-mutated ${mut.cls}` : ''} ${
                        fx === 'steal' ? 'is-plucking' : fx === 'fert' ? 'is-fertilizing' : ''
                      }`}
                    />
                  )}
                  {fx === 'fert' && (
                    <span className="absolute inset-0 pointer-events-none z-10">
                      <span className="kebun-fx-grain" style={{ '--fx': '-18px', background: '#86EFAC' }} />
                      <span className="kebun-fx-grain" style={{ '--fx': '0px', background: '#FDE047', animationDelay: '60ms' }} />
                      <span className="kebun-fx-grain" style={{ '--fx': '16px', background: '#4ADE80', animationDelay: '100ms' }} />
                      <span className="kebun-fx-toast bg-[#194A32]">Pupuk!</span>
                    </span>
                  )}
                  {fx === 'steal' && (
                    <span className="absolute inset-0 pointer-events-none z-10">
                      <span className="kebun-fx-toast bg-[#9E472A]">Dicabut!</span>
                    </span>
                  )}
                  {fx === 'bark' && (
                    <span className="absolute inset-0 pointer-events-none z-10">
                      <span className="kebun-fx-toast bg-[#991B1B] text-[#FEF3C7]">Digonggong!</span>
                    </span>
                  )}
                  {tagLabel && fx !== 'steal' && (
                    <span
                      style={
                        mut
                          ? {
                              background: mut.badgeBg,
                              borderColor: mut.id === 'mythic' ? '#FBBF24' : mut.solidBg || mut.badgeBg,
                              color: mut.textColor
                            }
                          : undefined
                      }
                      className={`absolute left-1/2 top-[94%] -translate-x-1/2 -translate-y-[30%] z-10 px-1.5 py-0.5 rounded font-mono text-[9.5px] font-bold whitespace-nowrap border pointer-events-none ${
                        mut
                          ? ''
                          : stage === 4
                          ? 'bg-[#194A32] border-[#194A32] text-[#FBF8F1]'
                          : 'bg-[#FBF8F1]/95 border-[#C8BC9F] text-[#1C1A17]'
                      }`}
                    >
                      {tagLabel}
                    </span>
                  )}
                </button>
              );
            })}

            {/* Moving Shiba Actor */}
            <button
              type="button"
              onClick={visitingFriend ? () => showShibaBubble('Guk! Jaga kebun!', 'bark') : handleFeedDog}
              style={{ left: shibaState.left, top: shibaState.top }}
              aria-label={visitingFriend ? 'Shiba penjaga kebun teman' : 'Klik Shiba untuk memberi makan'}
              className="kebun-shiba-actor absolute w-[7.5%] aspect-[96/120] -translate-x-1/2 -translate-y-1/2 border-0 bg-transparent p-0 z-20 cursor-pointer"
            >
              {shibaState.bubble && (
                <span
                  className={`absolute left-1/2 bottom-[calc(100%+4px)] -translate-x-1/2 px-2 py-0.5 rounded-full font-mono text-[10px] font-extrabold whitespace-nowrap border-2 shadow ${
                    shibaState.bubbleKind === 'feed'
                      ? 'bg-[#E5EFE8] border-[#194A32] text-[#194A32]'
                      : 'bg-[#FEF3C7] border-[#991B1B] text-[#7F1D1D]'
                  }`}
                >
                  {shibaState.bubble}
                </span>
              )}
              <img
                src="/games/kebun/shiba.webp"
                alt="Shiba penjaga"
                className={`w-full h-full object-contain drop-shadow ${shibaImgClass}`}
              />
            </button>

            {/* Shiba Status Badge */}
            <button
              type="button"
              onClick={visitingFriend ? undefined : handleFeedDog}
              style={{ left: '19.2%', top: '89.2%' }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 px-2 py-0.5 rounded font-mono text-[10px] font-bold whitespace-nowrap border z-20 shadow-sm ${
                activeGuard.active
                  ? 'bg-[#194A32] border-[#133B27] text-[#FBF8F1]'
                  : 'bg-[#FBF8F1]/95 border-[#C8BC9F] text-[#194A32]'
              } ${shibaState.mode === 'barking' ? 'kebun-dog-badge-bark' : ''}`}
            >
              {activeGuard.active ? `Shiba ${activeGuard.label}` : `Shiba · ${activeOwner.mood}%`}
            </button>
          </div>
        </div>

        <footer className="relative z-10 flex items-center justify-between gap-2 px-3 sm:px-5 py-2 border-t border-[#DCD2C0] bg-[#FBF8F1]/95 text-xs">
          <span className="font-semibold truncate">{note}</span>
          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`hidden sm:inline font-mono text-[11px] font-bold whitespace-nowrap ${
                sundayBonus ? 'px-2 py-0.5 rounded bg-[#194A32] text-[#FBF8F1]' : 'text-[#194A32]'
              }`}
            >
              {sundayBonus ? 'Bonus Minggu 2× Aktif!' : 'Minggu: 2× Panen & Quest'}
            </span>
            <button
              type="button"
              onClick={() => setShowHowTo(true)}
              className="min-h-[28px] px-2.5 py-1 rounded border border-[#DCD2C0] bg-[#FBF8F1] hover:bg-[#F3ECE0] text-[11px] font-bold"
            >
              Cara Bermain
            </button>
          </div>
        </footer>
      </section>

      {/* RIGHT: Journal Rail */}
      <aside className="flex flex-col h-[56dvh] lg:h-full min-h-0 bg-[#FBF8F1] border-t lg:border-t-0 lg:border-l border-[#DCD2C0]">
        <div className="grid grid-cols-4 border-b border-[#DCD2C0] px-2 shrink-0">
          {[
            { id: 'tanam', label: 'Kebun' },
            { id: 'misi', label: 'Quest' },
            { id: 'gudang', label: totalStored > 0 ? `Gudang (${totalStored})` : 'Gudang' },
            { id: 'teman', label: 'Teman' }
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`min-h-[46px] text-xs sm:text-sm font-bold border-b-2 transition-colors ${
                tab === t.id ? 'border-[#194A32] text-[#194A32]' : 'border-transparent text-[#5C5549]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto">
          {visitingFriend ? (
            <>
              <div className="p-4 bg-[#F3ECE0] border-b border-[#DCD2C0] space-y-2.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-bold text-base">Kebun {visitingFriend.nama}</span>
                  <span className={`font-mono text-xs font-bold ${activeGuard.active ? 'text-[#194A32]' : 'text-[#5C5549]'}`}>
                    {activeGuard.active ? `Shiba ${activeGuard.label}` : 'Shiba Santai'}
                  </span>
                </div>
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between px-2.5 py-1.5 rounded bg-[#FBF8F1] border border-[#DCD2C0]">
                    <span><strong>Belum panen</strong> · beri pupuk</span>
                    <span className="font-mono font-bold text-[#194A32]">+{FERTILIZE_REWARD_COINS} Coin</span>
                  </div>
                  <div className="flex justify-between px-2.5 py-1.5 rounded bg-[#FBF8F1] border border-[#DCD2C0]">
                    <span><strong>Sudah panen</strong> · boleh mencuri</span>
                    <span className={`font-mono font-bold ${alreadyStoleMap[visitingFriend.nim] ? 'text-[#5C5549]' : 'text-[#9E472A]'}`}>
                      {quietHours ? 'Jam tenang' : alreadyStoleMap[visitingFriend.nim] ? '1/1 · 24 jam' : '0/1 · Tersedia'}
                    </span>
                  </div>
                  {activeGuard.active && (
                    <div className="px-2.5 py-1.5 rounded bg-[#E5EFE8] border border-[#B7D3C0] text-[#194A32] text-[11px] leading-snug">
                      <strong>Shiba Siaga:</strong> Legenda &amp; Mythic terkunci. Lainnya peluang <strong>50%</strong> dihalau (kuota tetap terpakai).
                    </div>
                  )}
                </div>
              </div>
              <div className="px-4 py-2.5 flex justify-between items-baseline">
                <span className="font-bold text-sm">Log Kunjungan</span>
                <span className="font-mono text-[11px] text-[#5C5549]">Terbaru</span>
              </div>
              <div className="divide-y divide-[#DCD2C0] border-t border-[#DCD2C0]">
                {visitLogs.length === 0 ? (
                  <p className="px-4 py-3 text-xs text-[#5C5549]">Belum ada catatan kunjungan.</p>
                ) : (
                  visitLogs.map((l) => (
                    <div key={l.id} className="px-4 py-2.5 text-xs text-[#1C1A17]">
                      {l.note}
                    </div>
                  ))
                )}
              </div>
            </>
          ) : tab === 'tanam' ? (
            <>
              <div className="p-4 bg-[#F3ECE0] border-b border-[#DCD2C0] space-y-2.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-bold text-base">Petak #{currentPlot.idx + 1}</span>
                  <span className="font-mono text-xs font-bold text-[#194A32]">
                    {!currentPlot.unlocked
                      ? 'Terkunci'
                      : currentPlotSeed
                      ? `${currentPlotSeed.name}${currentPlotMut ? ` ${currentPlotMut.label}` : ''}`
                      : 'Tanah Kosong'}
                  </span>
                </div>
                <div className="flex gap-2">
                  {!currentPlot.unlocked ? (
                    <button
                      type="button"
                      disabled={garden.coins < currentPlot.cost}
                      onClick={() => handleUnlockPlot(currentPlot.idx)}
                      className="flex-1 min-h-[42px] px-3 rounded-lg bg-[#194A32] text-[#FBF8F1] text-xs font-bold disabled:opacity-45"
                    >
                      Buka Petak ({currentPlot.cost})
                    </button>
                  ) : currentPlotStage === 4 ? (
                    <button
                      type="button"
                      onClick={() => handleHarvest(currentPlot.idx)}
                      className="flex-1 min-h-[42px] px-3 rounded-lg bg-[#194A32] text-[#FBF8F1] text-xs font-bold"
                    >
                      Panen Sekarang{sundayBonus ? ' (2×)' : ''}
                    </button>
                  ) : currentPlot.seedId ? (
                    <button
                      type="button"
                      onClick={() => handleWater(currentPlot.idx)}
                      className="flex-1 min-h-[42px] px-3 rounded-lg bg-[#194A32] text-[#FBF8F1] text-xs font-bold"
                    >
                      Siram Tanaman
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={garden.coins < (getSeedById(selectedSeed)?.cost || 0)}
                      onClick={() => handlePlant(currentPlot.idx)}
                      className="flex-1 min-h-[42px] px-3 rounded-lg bg-[#194A32] text-[#FBF8F1] text-xs font-bold disabled:opacity-45"
                    >
                      Tanam Bibit Terpilih
                    </button>
                  )}
                  {currentPlotMut && (
                    <button
                      type="button"
                      onClick={() => setShowcaseModal({ seedId: currentPlot.seedId, mutationId: currentPlotMut.id, ownerName: garden.nama })}
                      className="min-h-[42px] px-3 rounded-lg border border-[#DCD2C0] bg-[#FBF8F1] text-xs font-bold"
                    >
                      Pamerkan
                    </button>
                  )}
                </div>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#DCD2C0]">
                  <div className="min-w-0">
                    <div className={`text-xs font-bold ${myGuard.active ? 'text-[#194A32]' : 'text-[#1C1A17]'}`}>
                      Penjaga Shiba · {myGuard.label}
                    </div>
                    <div className="font-mono text-[10.5px] text-[#5C5549]">
                      {garden.feeds_today}/{DOG_MAX_FEEDS_PER_DAY} makan · +4 jam · Mood {garden.mood}%
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={garden.feeds_today >= DOG_MAX_FEEDS_PER_DAY}
                    onClick={handleFeedDog}
                    className="min-h-[34px] px-2.5 rounded-md border border-[#DCD2C0] bg-[#FBF8F1] text-[11px] font-bold shrink-0 disabled:opacity-45"
                  >
                    {garden.feeds_today >= DOG_MAX_FEEDS_PER_DAY ? 'Penuh' : `Pakan (${DOG_FEED_COST})`}
                  </button>
                </div>
              </div>

              <div className="px-4 py-2.5 flex justify-between items-baseline">
                <span className="font-bold text-sm">Lapak Bibit</span>
                <span className="font-mono text-[11px] text-[#5C5549]">Makin mahal makin lama</span>
              </div>
              <div className="divide-y divide-[#DCD2C0] border-y border-[#DCD2C0]">
                {SEEDS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedSeed(s.id)}
                    className={`w-full px-4 py-2.5 flex items-center justify-between gap-2 text-left transition-colors ${
                      selectedSeed === s.id ? 'bg-[#E5EFE8] shadow-[inset_3px_0_0_#194A32]' : 'hover:bg-[#F3ECE0]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <img src={CROP_SPRITES[s.id]} alt="" className="w-8 h-8 object-contain shrink-0" />
                      <span className="min-w-0">
                        <span className="block text-xs sm:text-sm font-bold truncate">{s.name}</span>
                        <span className="block font-mono text-[10.5px] text-[#5C5549]">
                          {s.time} · Jual {s.sell} Coin · +{s.exp} EXP
                        </span>
                      </span>
                    </span>
                    <span className="font-mono text-xs font-bold text-[#A16207] shrink-0">{s.cost}</span>
                  </button>
                ))}
              </div>
            </>
          ) : tab === 'misi' ? (
            <>
              <div className="px-4 py-3 flex justify-between items-baseline">
                <span className="font-bold text-sm">Quest Harian</span>
                <span className="font-mono text-[11px] text-[#5C5549]">
                  {sundayBonus ? 'Bonus Minggu 2× Aktif!' : 'Maks +300 Poin/hari'}
                </span>
              </div>
              <div className="divide-y divide-[#DCD2C0] border-y border-[#DCD2C0]">
                {garden.missions.map((m) => {
                  const reward = m.reward * (sundayBonus ? 2 : 1);
                  const canClaim = !m.claimed && m.progress >= m.goal;
                  return (
                    <div key={m.id} className="px-4 py-3 space-y-2">
                      <div className="flex justify-between items-center gap-2">
                        <span className="text-xs font-bold">{m.label}</span>
                        <span className="font-mono text-[11px] text-[#5C5549]">
                          {m.progress}/{m.goal} · +{reward} Poin
                        </span>
                      </div>
                      <div className="h-1.5 rounded bg-[#F3ECE0] overflow-hidden">
                        <div
                          className="h-full bg-[#194A32]"
                          style={{ width: `${Math.min(100, Math.round((m.progress / m.goal) * 100))}%` }}
                        />
                      </div>
                      {canClaim && (
                        <button
                          type="button"
                          onClick={() => handleClaimMission(m.id)}
                          className="w-full min-h-[34px] rounded-md bg-[#194A32] text-[#FBF8F1] text-xs font-bold"
                        >
                          Klaim +{reward} Poin
                        </button>
                      )}
                      {m.claimed && <div className="font-mono text-[11px] text-[#194A32] font-bold">Sudah diklaim</div>}
                    </div>
                  );
                })}
              </div>
            </>
          ) : tab === 'gudang' ? (
            <>
              <div className="px-4 py-2.5 flex justify-between items-baseline">
                <span className="font-bold text-sm">Penyimpanan Panen</span>
                <span className="font-mono text-[11px] text-[#5C5549]">{totalStored} Item</span>
              </div>
              {garden.storage.length === 0 ? (
                <p className="px-4 py-3 text-xs text-[#5C5549] border-t border-[#DCD2C0]">
                  Gudang masih kosong. Panen sendiri atau cabut tanaman matang di kebun teman.
                </p>
              ) : (
                <div className="divide-y divide-[#DCD2C0] border-y border-[#DCD2C0]">
                  {garden.storage.map((it, idx) => {
                    const s = getSeedById(it.seedId);
                    const m = it.mutationId ? getMutationById(it.mutationId) : null;
                    const price = getItemSellPrice(it.seedId, it.mutationId);
                    return (
                      <div key={it.uid || idx} className="px-4 py-2.5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={CROP_SPRITES[it.seedId]}
                            alt=""
                            className={`w-8 h-8 object-contain shrink-0 ${m ? m.cls : ''}`}
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate">
                              {s ? s.name : it.seedId}
                              {m ? ` ${m.label}` : ''} ×{it.qty}
                            </div>
                            <div className="font-mono text-[10.5px] text-[#5C5549]">
                              {it.from} · {price.toLocaleString('id-ID')} Coin
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-1.5 shrink-0">
                          {m && (
                            <button
                              type="button"
                              onClick={() => setShowcaseModal({ seedId: it.seedId, mutationId: m.id, ownerName: garden.nama })}
                              className="min-h-[32px] px-2 rounded border border-[#DCD2C0] bg-[#FBF8F1] text-[11px] font-bold"
                            >
                              Pamer
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleSellStorageItem(idx)}
                            className="min-h-[32px] px-2.5 rounded bg-[#194A32] text-[#FBF8F1] text-[11px] font-bold"
                          >
                            Jual
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="px-4 py-2.5 flex justify-between items-baseline">
                <span className="font-bold text-sm">Galeri Mutasi</span>
                <span className="font-mono text-[11px] text-[#5C5549]">{garden.gallery.length} Ditemukan</span>
              </div>
              <div className="divide-y divide-[#DCD2C0] border-y border-[#DCD2C0]">
                {garden.gallery.length === 0 ? (
                  <p className="px-4 py-3 text-xs text-[#5C5549]">Belum ada mutasi ditemukan.</p>
                ) : (
                  garden.gallery.map((g, gi) => {
                    const s = getSeedById(g.seedId);
                    const m = getMutationById(g.mutationId);
                    if (!s || !m) return null;
                    return (
                      <div key={gi} className="px-4 py-2.5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img src={CROP_SPRITES[s.id]} alt="" className={`w-8 h-8 object-contain shrink-0 ${m.cls}`} />
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate">{s.name} {m.label}</div>
                            <div className="font-mono text-[10.5px] text-[#5C5549]">
                              {(s.sell * m.mult).toLocaleString('id-ID')} Coin
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowcaseModal({ seedId: s.id, mutationId: m.id, ownerName: garden.nama })}
                          className="min-h-[32px] px-2.5 rounded border border-[#DCD2C0] bg-[#FBF8F1] text-[11px] font-bold"
                        >
                          Pamer
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </>
          ) : (
            <>
              <div className="px-4 py-2.5 flex justify-between items-baseline">
                <span className="font-bold text-sm">Kebun Teman</span>
                <span className="font-mono text-[11px] text-[#5C5549]">Pupuk &amp; Comot</span>
              </div>
              <div className="divide-y divide-[#DCD2C0] border-y border-[#DCD2C0]">
                {friends.length === 0 ? (
                  <p className="px-4 py-3 text-xs text-[#5C5549]">Belum ada teman lain yang membuka kebun.</p>
                ) : (
                  friends.map((f) => {
                    const fg = getGuardStatus(f.guard_until, nowMs);
                    return (
                      <div key={f.nim} className="px-4 py-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate">{f.nama}</div>
                          <div className="font-mono text-[10.5px] text-[#5C5549]">
                            Lv. {f.level} · Shiba {fg.active ? fg.label : 'Santai'}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => openFriendGarden(f)}
                          className="min-h-[34px] px-3 rounded-md border border-[#DCD2C0] bg-[#FBF8F1] hover:bg-[#F3ECE0] text-xs font-bold shrink-0"
                        >
                          Kunjungi
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </>
          )}
        </div>
      </aside>

      {/* Showcase Card Modal */}
      {showcaseModal && (() => {
        const s = getSeedById(showcaseModal.seedId);
        const m = getMutationById(showcaseModal.mutationId);
        if (!s || !m) return null;
        const val = s.sell * m.mult;
        return (
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => { if (e.target === e.currentTarget) setShowcaseModal(null); }}
            className="fixed inset-0 z-50 bg-[#0F1C13]/70 flex items-center justify-center p-4"
          >
            <div className="w-full max-w-sm bg-[#FBF8F1] border border-[#DCD2C0] rounded-2xl p-5 text-center shadow-2xl">
              <div className="font-mono text-[11px] font-bold" style={{ color: m.solidBg || m.badgeBg }}>
                Pameran Kebun Sedulur 16
              </div>
              <h3 className="text-xl font-bold mt-1">{s.name} {m.label}</h3>
              <div className="w-36 h-36 mx-auto my-3 rounded-full bg-[#FEF3C7] border border-[#D6CBB6] flex items-center justify-center p-4">
                <img src={CROP_SPRITES[s.id]} alt="" className={`max-w-full max-h-full object-contain ${m.cls}`} />
              </div>
              <div className="font-mono text-xs font-bold">Nilai Jual {val.toLocaleString('id-ID')} Coin ({m.mult}×)</div>
              <p className="text-xs text-[#5C5549] mt-1">Milik {showcaseModal.ownerName} · Siap dibagikan ke grup angkatan</p>
              <div className="flex gap-2 mt-4">
                <button
                  type="button"
                  onClick={() => setShowcaseModal(null)}
                  className="flex-1 min-h-[40px] rounded-lg border border-[#DCD2C0] bg-[#FBF8F1] text-xs font-bold"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  onClick={() => downloadShowcasePng(s, m, showcaseModal.ownerName)}
                  className="flex-1 min-h-[40px] rounded-lg border border-[#DCD2C0] bg-[#FBF8F1] text-xs font-bold"
                >
                  Unduh PNG
                </button>
                <button
                  type="button"
                  onClick={() => handlePinShowcase(s.id, m.id)}
                  className="flex-1 min-h-[40px] rounded-lg bg-[#194A32] text-[#FBF8F1] text-xs font-bold"
                >
                  Pasang
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Cara Bermain Modal */}
      {showHowTo && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => { if (e.target === e.currentTarget) setShowHowTo(false); }}
          className="fixed inset-0 z-50 bg-[#0F1C13]/70 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-[#FBF8F1] border border-[#DCD2C0] rounded-2xl p-5 shadow-2xl space-y-3">
            <div>
              <div className="font-mono text-[11px] font-bold text-[#194A32]">Panduan Singkat</div>
              <h3 className="text-xl font-bold">Cara Bermain Kebun Sedulur 16</h3>
            </div>
            <div className="space-y-2 text-xs leading-relaxed">
              <div className="p-2.5 rounded-lg bg-[#F3ECE0] border border-[#DCD2C0]">
                <strong className="text-[#194A32]">Mutasi Acak:</strong> Kristal (<strong>10×</strong>), Emas (<strong>15×</strong>), Legenda (<strong>30×</strong>), Mythic (<strong>60×</strong>). Peluang dasar 10%, +5% mood Shiba &ge; 70%, +10% pupuk teman.
              </div>
              <div className="p-2.5 rounded-lg bg-[#F3ECE0] border border-[#DCD2C0]">
                <strong className="text-[#194A32]">Penjaga Shiba:</strong> Klik Shiba untuk memberi makan (50 Coin, <strong>+4 jam Siaga</strong>, maks 2×/hari). Legenda &amp; Mythic terkunci, lainnya <strong>50%</strong> dihalau (kuota 1/1 tetap terpakai).
              </div>
              <div className="p-2.5 rounded-lg bg-[#F3ECE0] border border-[#DCD2C0]">
                <strong className="text-[#194A32]">Kunjungan &amp; Jam Tenang:</strong> Klik tanaman belum panen untuk memberi pupuk (+25 Coin). Tanaman matang boleh dicuri (<strong>1×/24 jam</strong> per teman), nonaktif pukul <strong>02:00–08:00 WIB</strong>.
              </div>
              <div className="p-2.5 rounded-lg bg-[#F3ECE0] border border-[#DCD2C0]">
                <strong className="text-[#194A32]">Bonus Minggu:</strong> Setiap hari Minggu hasil panen &amp; hadiah Quest digandakan (<strong>2×</strong>).
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowHowTo(false)}
              className="w-full min-h-[42px] rounded-lg bg-[#194A32] text-[#FBF8F1] text-xs font-bold"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}

      {/* Recap Modal */}
      {showRecap && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => { if (e.target === e.currentTarget) dismissRecap(); }}
          className="fixed inset-0 z-50 bg-[#0F1C13]/70 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm bg-[#FBF8F1] border border-[#DCD2C0] rounded-2xl p-5 shadow-2xl space-y-3">
            <div>
              <div className="font-mono text-[11px] font-bold text-[#194A32]">Rekap Kunjungan</div>
              <h3 className="text-xl font-bold">Saat Kamu Pergi</h3>
            </div>
            <div className="space-y-1.5 max-h-56 overflow-y-auto text-xs">
              {recapLogs.map((l) => (
                <div key={l.id} className="p-2 rounded bg-[#F3ECE0] border border-[#DCD2C0]">
                  {l.note}
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={async () => { await dismissRecap(); await handleFeedDog(); }}
                className="flex-1 min-h-[40px] rounded-lg border border-[#DCD2C0] bg-[#FBF8F1] text-xs font-bold"
              >
                Pakan Shiba (50)
              </button>
              <button
                type="button"
                onClick={dismissRecap}
                className="flex-1 min-h-[40px] rounded-lg bg-[#194A32] text-[#FBF8F1] text-xs font-bold"
              >
                Oke, Lanjut
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
