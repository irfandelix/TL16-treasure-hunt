import React, { useState, useEffect, useRef, useCallback } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useRoomConnection } from '../lib/useRoomConnection';
import PlayerAvatar from './PlayerAvatar';
import StoryShareButton from './StoryShareButton';
import InviteLinkButton from './InviteLinkButton';
import RoomStatusScreen from './RoomStatusScreen';
import SoloGamePrepScreen from './SoloGamePrepScreen';
import { getLocalAvatarConfig } from '../lib/avatarHelper';
import { checkShouldSkipRoomScoring } from '../lib/earlyAccess';
import { cleanupFinishedRooms, isFinishedRoomExpired } from '../lib/roomCleanup';
import {
  computePawnMovePlan,
  normalizeTilePos
} from '../lib/monopoliMotion';
import MonopoliIsoScene from './MonopoliIsoScene';
import MonopoliGameHud from './MonopoliGameHud';
import MonopoliActionModals from './MonopoliActionModals';
import {
  isMonopoliSoundEnabled,
  setMonopoliSoundEnabled,
  playDiceTick,
  playPawnHop,
  playCashGain,
  playCashLoss,
  playBuildPop,
  playSirenAlert
} from '../lib/monopoliSfx';

const BOARD_DATA = [
  { id: 0,  name: "START",               type: "corner",   side: 0 },
  { id: 1,  name: "Lapangan Rektorat",   type: "property", price: 60,  rent: 10,  color: "bg-sky-500",    side: 1 },
  { id: 2,  name: "Dana Umum",           type: "event",    side: 1 },
  { id: 3,  name: "Taman TL",            type: "property", price: 80,  rent: 15,  color: "bg-sky-500",    side: 1 },
  { id: 4,  name: "Loket UKT",           type: "tax",      price: 100, side: 1 },
  { id: 5,  name: "Digital Printing",    type: "property", price: 100, rent: 20,  color: "bg-sky-600",    side: 1 },
  { id: 6,  name: "Embung Tambakboyo",   type: "property", price: 110, rent: 22,  color: "bg-sky-600",    side: 1 },
  { id: 7,  name: "Taman Barat",         type: "property", price: 120, rent: 25,  color: "bg-sky-600",    side: 1 },
  { id: 8,  name: "Auditorium",          type: "property", price: 120, rent: 25,  color: "bg-sky-600",    side: 1 },
  { id: 9,  name: "Hutan Pinus",         type: "property", price: 150, rent: 30,  color: "bg-sky-700",    side: 1 },
  { id: 10, name: "RUANG INTEROGASI",    type: "corner",   side: 0 },
  { id: 11, name: "RM Anggrek",          type: "property", price: 180, rent: 40,  color: "bg-pink-500",   side: 2 },
  { id: 12, name: "Lab Lingkungan",      type: "tod",      side: 2 },
  { id: 13, name: "Kontrakan TL 1",      type: "property", price: 200, rent: 50,  color: "bg-pink-500",   side: 2 },
  { id: 14, name: "Kesempatan",          type: "event",    side: 2 },
  { id: 15, name: "Taman Kuliner",       type: "property", price: 220, rent: 60,  color: "bg-pink-600",   side: 2 },
  { id: 16, name: "Secangkir Jawa",      type: "property", price: 240, rent: 70,  color: "bg-pink-600",   side: 2 },
  { id: 17, name: "Perpus Pusat",        type: "property", price: 250, rent: 75,  color: "bg-pink-600",   side: 2 },
  { id: 18, name: "Gumuk Pasir",         type: "property", price: 260, rent: 80,  color: "bg-pink-700",   side: 2 },
  { id: 19, name: "RRI Pro 2",           type: "property", price: 280, rent: 90,  color: "bg-pink-700",   side: 2 },
  { id: 20, name: "SEKRE HIMPUNAN",      type: "corner",   side: 0 },
  { id: 21, name: "Kontrakan TL 2",      type: "property", price: 300, rent: 110, color: "bg-yellow-500", side: 3 },
  { id: 22, name: "Dana Umum",           type: "event",    side: 3 },
  { id: 23, name: "Parkiran Perpus",     type: "property", price: 320, rent: 120, color: "bg-yellow-500", side: 3 },
  { id: 24, name: "Lab Lingkungan",      type: "tod",      side: 3 },
  { id: 25, name: "Bali",                type: "property", price: 350, rent: 130, color: "bg-yellow-600", side: 3 },
  { id: 26, name: "Lapangan Bola",       type: "property", price: 380, rent: 140, color: "bg-yellow-600", side: 3 },
  { id: 27, name: "Lokasi KKN",          type: "property", price: 390, rent: 145, color: "bg-yellow-600", side: 3 },
  { id: 28, name: "Ruang Kelas A",       type: "property", price: 400, rent: 150, color: "bg-yellow-700", side: 3 },
  { id: 29, name: "Ruang Kelas B",       type: "property", price: 420, rent: 160, color: "bg-yellow-700", side: 3 },
  { id: 30, name: "TITIP ABSEN",         type: "corner",   side: 0 },
  { id: 31, name: "Kontrakan TL 3",      type: "property", price: 450, rent: 200, color: "bg-green-500",  side: 4 },
  { id: 32, name: "Kesempatan",          type: "event",    side: 4 },
  { id: 33, name: "Perpustakaan TL",     type: "property", price: 480, rent: 220, color: "bg-green-500",  side: 4 },
  { id: 34, name: "Ruang Dosen",         type: "tax",      price: 200, side: 4 },
  { id: 35, name: "Ruang Sidang",        type: "property", price: 500, rent: 250, color: "bg-green-600",  side: 4 },
  { id: 36, name: "Neon Box TL",         type: "property", price: 520, rent: 280, color: "bg-green-600",  side: 4 },
  { id: 37, name: "Malam Pelepasan",     type: "property", price: 550, rent: 300, color: "bg-green-600",  side: 4 },
  { id: 38, name: "Hal. Perpus",         type: "tax",      price: 250, side: 4 },
  { id: 39, name: "Halaman TL",          type: "property", price: 600, rent: 400, color: "bg-green-700",  side: 4 },
];

const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const PLAYER_COLOR_OPTIONS = [
  { id: 'bg-red-500', label: 'Merah', textClass: 'text-white' },
  { id: 'bg-blue-500', label: 'Biru', textClass: 'text-white' },
  { id: 'bg-green-500', label: 'Hijau', textClass: 'text-slate-950' },
  { id: 'bg-yellow-400', label: 'Kuning', textClass: 'text-slate-950' },
  { id: 'bg-purple-500', label: 'Ungu', textClass: 'text-white' },
  { id: 'bg-pink-500', label: 'Merah Muda', textClass: 'text-white' },
];

export default function MonopoliBoard({ myAvatarConfig = null, initialRoomCode = '', onBack }) {
  const [hasPassedPrep, setHasPassedPrep] = useState(() => Boolean(initialRoomCode));
  const [appState, setAppState] = useState('lobby');
  const [currentRoom, setCurrentRoom] = useState(null);
  const [joinCode, setJoinCode] = useState('');
  const [roomIssue, setRoomIssue] = useState(null);
  const autoJoinedRef = useRef(false);
  const [currentUser, setCurrentUser] = useState({ nim: '', nama: '', points: 0 });
  const [players, setPlayers] = useState([]);
  const [playerAvatars, setPlayerAvatars] = useState({});
  const [myState, setMyState] = useState(null);
  const [properties, setProperties] = useState([]);
  const [myAnimPos, setMyAnimPos] = useState(null);
  const [playerAnimPos, setPlayerAnimPos] = useState({});
  const [pawnMotion, setPawnMotion] = useState({});
  const [stepHighlight, setStepHighlight] = useState(null);

  const [journeyLog, setJourneyLog] = useState([]);
  const [journeyIdx, setJourneyIdx] = useState(0);
  const journeyTimer = useRef(null);
  const prevRemotePosRef = useRef({});
  const remoteTimersRef = useRef({});
  const clearPawnMotionTimerRef = useRef({});
  const stepHighlightTimerRef = useRef(null);

  const [isRolling, setIsRolling] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const isAnimatingRef = useRef(false);
  const [dice, setDice] = useState([1, 1]);
  const [todBank, setTodBank] = useState({ truth: [], dare: [] });
  const [eventsBank, setEventsBank] = useState([]);
  const [showToD, setShowToD] = useState(false);
  const [isSpinning, setIsSpinning] = useState(false);
  const [spinningText, setSpinningText] = useState('SIAP?');
  const [todType, setTodType] = useState('');
  const [todQuestion, setTodQuestion] = useState('');
  const intervalRef = useRef(null);
  const isTransacting = useRef(false);
  const hasSelectedColor = useRef(false);

  const [showEventCard, setShowEventCard] = useState(false);
  const [activeCard, setActiveCard] = useState({ title: '', text: '' });
  const [showBuyModal, setShowBuyModal] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [showAssetsModal, setShowAssetsModal] = useState(false);
  const [activeTile, setActiveTile] = useState(null);
  const [activeProp, setActiveProp] = useState(null);
  const [showColorModal, setShowColorModal] = useState(false);
  const [selectedInfo, setSelectedInfo] = useState(null);
  const [activeRooms, setActiveRooms] = useState([]);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [rollCooldownSec, setRollCooldownSec] = useState(0);

  const [cameraMode, setCameraMode] = useState('follow');
  const [focusPlayerNim, setFocusPlayerNim] = useState('');
  const [focusTileOverride, setFocusTileOverride] = useState(null);
  const [focusStamp, setFocusStamp] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(() => isMonopoliSoundEnabled());
  const [activeEmotes, setActiveEmotes] = useState({});
  const [cashFloat, setCashFloat] = useState(null);
  const [eventToast, setEventToast] = useState(null);
  const [opponentActivity, setOpponentActivity] = useState(null);
  const [popBuildTileId, setPopBuildTileId] = useState(null);

  const emoteChannelRef = useRef(null);
  const lastEmoteSentRef = useRef(0);
  const emoteTimersRef = useRef({});
  const prevCashRef = useRef(null);
  const cashFloatTimerRef = useRef(null);
  const prevLastMsgRef = useRef(undefined);
  const eventToastTimerRef = useRef(null);
  const opponentActivityTimerRef = useRef(null);
  const popBuildTimerRef = useRef(null);

  const triggerEventToast = useCallback((text, kind = 'info') => {
    if (!text) return;
    if (eventToastTimerRef.current) clearTimeout(eventToastTimerRef.current);
    setEventToast({ text, kind, ts: Date.now() + Math.random() });
    eventToastTimerRef.current = setTimeout(() => setEventToast(null), 3000);
  }, []);

  const triggerBuildPop = useCallback((tileId) => {
    playBuildPop();
    if (popBuildTimerRef.current) clearTimeout(popBuildTimerRef.current);
    setPopBuildTileId(tileId);
    popBuildTimerRef.current = setTimeout(() => setPopBuildTileId(null), 480);
  }, []);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => setMonopoliSoundEnabled(!prev));
  }, []);

  const applyIncomingEmote = useCallback((payload) => {
    if (!payload?.nim || !payload?.label) return;
    const { nim, id, label, color, ts } = payload;
    setActiveEmotes((prev) => ({ ...prev, [nim]: { id, label, color, ts: ts || Date.now() } }));
    if (emoteTimersRef.current[nim]) clearTimeout(emoteTimersRef.current[nim]);
    emoteTimersRef.current[nim] = setTimeout(() => {
      setActiveEmotes((prev) => {
        if (!prev[nim]) return prev;
        const next = { ...prev };
        delete next[nim];
        return next;
      });
    }, 2400);
  }, []);

  const sendEmote = useCallback(
    (emote) => {
      if (!emote || !currentUser.nim) return;
      const now = Date.now();
      if (now - lastEmoteSentRef.current < 1500) return;
      lastEmoteSentRef.current = now;
      const payload = {
        nim: currentUser.nim,
        id: emote.id,
        label: emote.label,
        color: emote.color,
        ts: now
      };
      if (emoteChannelRef.current) {
        emoteChannelRef.current
          .send({ type: 'broadcast', event: 'emote', payload })
          .then((res) => {
            if (res !== 'ok') applyIncomingEmote(payload);
          })
          .catch(() => {
            applyIncomingEmote(payload);
          });
      } else {
        applyIncomingEmote(payload);
      }
    },
    [currentUser.nim, applyIncomingEmote]
  );

  useEffect(() => {
    if (appState !== 'game' || !currentRoom?.id) return;
    const ch = supabase
      .channel(`monopoli_emote:${currentRoom.id}`, {
        config: { broadcast: { self: true } }
      })
      .on('broadcast', { event: 'emote' }, ({ payload }) => {
        applyIncomingEmote(payload);
      })
      .subscribe();
    emoteChannelRef.current = ch;
    return () => {
      emoteChannelRef.current = null;
      supabase.removeChannel(ch);
      Object.values(emoteTimersRef.current).forEach((id) => clearTimeout(id));
      emoteTimersRef.current = {};
      setActiveEmotes({});
    };
  }, [appState, currentRoom?.id, applyIncomingEmote]);

  useEffect(() => {
    if (appState !== 'game') {
      prevCashRef.current = null;
      return;
    }
    const curCash = myState?.cash;
    if (typeof curCash !== 'number') return;
    if (prevCashRef.current === null) {
      prevCashRef.current = curCash;
      return;
    }
    const delta = curCash - prevCashRef.current;
    prevCashRef.current = curCash;
    if (!delta) return;

    const isGain = delta > 0;
    setCashFloat({
      text: `${isGain ? '+' : '-'}Rp ${Math.abs(delta)}k`,
      kind: isGain ? 'gain' : 'loss',
      ts: Date.now() + Math.random()
    });
    if (isGain) playCashGain();
    else playCashLoss();

    if (cashFloatTimerRef.current) clearTimeout(cashFloatTimerRef.current);
    cashFloatTimerRef.current = setTimeout(() => setCashFloat(null), 1950);
  }, [appState, myState?.cash]);

  useEffect(() => {
    if (appState !== 'game') {
      prevLastMsgRef.current = undefined;
      return;
    }
    if (!myState) return;
    const msg = myState.last_message || '';
    if (prevLastMsgRef.current === undefined) {
      prevLastMsgRef.current = msg;
      return;
    }
    if (!msg || msg === prevLastMsgRef.current) return;
    prevLastMsgRef.current = msg;

    const lower = msg.toLowerCase();
    const kind = lower.includes('interogasi') || lower.includes('hukuman')
      ? 'alert'
      : lower.includes('terima sewa') || lower.includes('cair') || lower.includes('dapat dana')
      ? 'gain'
      : lower.includes('bayar') || lower.includes('denda')
      ? 'loss'
      : 'info';
    triggerEventToast(msg, kind);
  }, [appState, myState, triggerEventToast]);

  useEffect(() => {
    if (rollCooldownSec <= 0) return;
    const t = setTimeout(() => setRollCooldownSec((prev) => Math.max(0, prev - 1)), 1000);
    return () => clearTimeout(t);
  }, [rollCooldownSec]);

  useEffect(() => {
    const nims = players.map(p => p.nim).filter(Boolean);
    if (nims.length === 0) return;

    let active = true;
    const fetchAvatars = async () => {
      try {
        const { data, error } = await supabase
          .from('alumni')
          .select('nim, avatar_config')
          .in('nim', nims);
        if (!active || error || !data) return;

        const nextMap = {};
        data.forEach((row) => {
          if (row.avatar_config) nextMap[row.nim] = row.avatar_config;
        });
        setPlayerAvatars(prev => ({ ...prev, ...nextMap }));
      } catch {
        // Abaikan jika kolom avatar_config belum tersedia di database
      }
    };
    fetchAvatars();
    return () => {
      active = false;
    };
  }, [players]);

  const getPlayerAvatarConfig = (nim) => {
    if (nim === currentUser.nim) {
      return myAvatarConfig || getLocalAvatarConfig(nim) || playerAvatars[nim] || null;
    }
    return playerAvatars[nim] || null;
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (showAssetsModal) setShowAssetsModal(false);
      if (showUpgradeModal) setShowUpgradeModal(false);
      if (showBuyModal) setShowBuyModal(false);
      if (showEventCard) setShowEventCard(false);
      if (showToD && todQuestion) {
        setShowToD(false);
        setTodType('');
        setTodQuestion('');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showAssetsModal, showUpgradeModal, showBuyModal, showEventCard, showToD, todQuestion]);

  useEffect(() => {
    const initUser = async () => {
      const nim = localStorage.getItem('user_nim');
      const TABEL_ALUMNI = 'alumni';

      if (nim) {
        const { data: user } = await supabase.from(TABEL_ALUMNI).select('*').eq('nim', nim).single();

        if (user) {
          const currentPts = user.skor_monopoli || 0;
          setCurrentUser({
            nim: user.nim,
            nama: user.nama,
            points: currentPts
          });

          // Sinkronkan ke monopoli_users agar constraint foreign key monopoli_players_nim_fkey terpenuhi
          await supabase.from('monopoli_users').upsert(
            [{ nim: user.nim, nama: user.nama, points: currentPts }],
            { onConflict: 'nim' }
          );

          const savedRoomId = localStorage.getItem(`monopoli_room_${user.nim}`);
          if (savedRoomId && !initialRoomCode) {
            const { data: savedRoom } = await supabase
              .from('monopoli_rooms')
              .select('*')
              .eq('id', savedRoomId)
              .single();
            const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
            if (savedRoom && new Date(savedRoom.last_active) >= oneHourAgo) {
              const { data: inRoomPlayer } = await supabase
                .from('monopoli_players')
                .select('*')
                .match({ room_id: savedRoomId, nim: user.nim })
                .single();
              if (inRoomPlayer) {
                hasSelectedColor.current = Boolean(inRoomPlayer.color);
                setCurrentRoom(savedRoom);
                setAppState(
                  savedRoom.status === 'finished'
                    ? 'result'
                    : savedRoom.status === 'playing'
                    ? 'game'
                    : 'room'
                );
              } else {
                localStorage.removeItem(`monopoli_room_${user.nim}`);
              }
            } else {
              localStorage.removeItem(`monopoli_room_${user.nim}`);
            }
          }
        } else {
          alert("NIM tidak ditemukan di database alumni!");
        }
      }

      const { data: t } = await supabase.from('monopoli_tod').select('*');
      if (t) setTodBank({ truth: t.filter(x => x.tipe === 'TRUTH').map(x => x.pertanyaan), dare: t.filter(x => x.tipe === 'DARE').map(x => x.pertanyaan) });
      const { data: e } = await supabase.from('monopoli_events').select('*');
      if (e) setEventsBank(e);
    };
    initUser();
  }, []);

  const cleanupExpiredFinishedRooms = useCallback(async () => {
    await cleanupFinishedRooms('monopoli');
  }, []);

  const fetchActiveRooms = useCallback(async () => {
    setLoadingRooms(true);
    await cleanupExpiredFinishedRooms();

    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { data: roomsData } = await supabase
      .from('monopoli_rooms')
      .select('id, status, last_active')
      .neq('status', 'finished')
      .gte('last_active', oneHourAgo)
      .order('last_active', { ascending: false });

    if (roomsData && roomsData.length > 0) {
      const roomIds = roomsData.map(r => r.id);
      const { data: roomPlayers } = await supabase
        .from('monopoli_players')
        .select('room_id, nim, nama')
        .in('room_id', roomIds);

      const enriched = roomsData.map(r => ({
        ...r,
        players: (roomPlayers || []).filter(p => p.room_id === r.id)
      }));
      setActiveRooms(enriched);
    } else {
      setActiveRooms([]);
    }
    setLoadingRooms(false);
  }, [cleanupExpiredFinishedRooms]);

  useEffect(() => {
    if (appState !== 'result' || !currentRoom?.id) return;
    const finishedAt = currentRoom.last_active ? new Date(currentRoom.last_active).getTime() : Date.now();
    const remainingMs = Math.max(0, finishedAt + 30 * 60 * 1000 - Date.now());

    const timer = setTimeout(async () => {
      const roomId = currentRoom.id;
      await supabase.from('monopoli_properties').delete().eq('room_id', roomId);
      await supabase.from('monopoli_players').delete().eq('room_id', roomId);
      await supabase.from('monopoli_rooms').delete().eq('id', roomId);
      setAppState('lobby');
      setCurrentRoom(null);
      setMyState(null);
      setPlayers([]);
      setProperties([]);
    }, remainingMs);

    return () => clearTimeout(timer);
  }, [appState, currentRoom?.id, currentRoom?.last_active]);

  useEffect(() => {
    if (appState !== 'lobby') return;
    fetchActiveRooms();
    const iv = setInterval(fetchActiveRooms, 6000);
    return () => clearInterval(iv);
  }, [appState, fetchActiveRooms]);

  const createRoom = async () => {
    const newCode = Math.floor(1000 + Math.random() * 9000).toString();
    await supabase.from('monopoli_rooms').insert([{ id: newCode, status: 'waiting', last_active: new Date() }]);
    joinRoom(newCode);
  };

  const joinRoom = async (code) => {
    const rCode = (code || joinCode).trim();
    if (!rCode) return alert('Masukkan kode ruangan 4 angka terlebih dahulu!');
    if (!currentUser.nim) return alert('Data profil belum siap, silakan muat ulang halaman.');
    setRoomIssue(null);

    const { data: room } = await supabase.from('monopoli_rooms').select('*').eq('id', rCode).single();
    if (!room) {
      setRoomIssue({ status: 'not_found', code: rCode });
      return;
    }
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    if (new Date(room.last_active) < oneHourAgo) {
      setRoomIssue({ status: 'expired', code: rCode });
      return;
    }
    if (room.status === 'finished') {
      if (isFinishedRoomExpired('monopoli', room)) {
        await cleanupFinishedRooms('monopoli');
        setRoomIssue({ status: 'not_found', code: rCode });
        return;
      }
      setRoomIssue({ status: 'finished', code: rCode });
      return;
    }
    const { data: ep } = await supabase.from('monopoli_players').select('*').eq('room_id', rCode);
    const existingPlayers = ep || [];
    if (existingPlayers.length >= 6 && !existingPlayers.find(p => p.nim === currentUser.nim)) {
      setRoomIssue({ status: 'full', code: rCode });
      return;
    }

    // Pastikan NIM terdaftar di monopoli_users sebelum insert ke monopoli_players
    await supabase.from('monopoli_users').upsert(
      [{ nim: currentUser.nim, nama: currentUser.nama, points: currentUser.points || 0 }],
      { onConflict: 'nim' }
    );

    await supabase.from('monopoli_players')
      .delete()
      .eq('nim', currentUser.nim)
      .neq('room_id', rCode);

    const myExistingRecord = existingPlayers.find(p => p.nim === currentUser.nim);
    if (!myExistingRecord) {
      hasSelectedColor.current = false;
      const { error: insertError } = await supabase
        .from('monopoli_players')
        .insert([{ room_id: rCode, nim: currentUser.nim, nama: currentUser.nama }]);

      if (insertError) {
        return alert('Gagal bergabung ke ruangan: ' + insertError.message);
      }
    } else {
      hasSelectedColor.current = Boolean(myExistingRecord.color);
    }

    setSelectedInfo(null);
    localStorage.setItem(`monopoli_room_${currentUser.nim}`, rCode);
    setCurrentRoom(room);
    setAppState(room.status === 'playing' ? 'game' : 'room');
  };

  useEffect(() => {
    if (!initialRoomCode || autoJoinedRef.current || !currentUser.nim || appState !== 'lobby') return;
    autoJoinedRef.current = true;
    setJoinCode(initialRoomCode);
    joinRoom(initialRoomCode);
  }, [initialRoomCode, currentUser.nim, appState]);

  const startGame = async () => {
    if (players.length < 4) { if (!window.confirm('Pemain kurang dari 4 orang. Lanjutkan mulai permainan?')) return; }
    await supabase.from('monopoli_rooms').update({ status: 'playing', last_active: new Date() }).eq('id', currentRoom.id);
    setAppState('game');
  };

  const prefersReducedMotion = () =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const clearAllMotionTimers = useCallback(() => {
    Object.values(remoteTimersRef.current).forEach((list) => {
      if (Array.isArray(list)) list.forEach((id) => clearTimeout(id));
    });
    remoteTimersRef.current = {};
    Object.values(clearPawnMotionTimerRef.current).forEach((id) => clearTimeout(id));
    clearPawnMotionTimerRef.current = {};
    if (stepHighlightTimerRef.current) {
      clearTimeout(stepHighlightTimerRef.current);
      stepHighlightTimerRef.current = null;
    }
  }, []);

  const flashTileHighlight = useCallback((tileId, kind = 'step') => {
    if (prefersReducedMotion()) return;
    const normalized = normalizeTilePos(tileId);
    setStepHighlight({ tileId: normalized, kind, tick: Date.now() + Math.random() });
    if (stepHighlightTimerRef.current) clearTimeout(stepHighlightTimerRef.current);
    stepHighlightTimerRef.current = setTimeout(
      () => setStepHighlight(null),
      kind === 'land' ? 500 : 280
    );
  }, []);

  const triggerPawnStep = useCallback(
    (nim, nextPos, mode = 'step') => {
      if (!nim) return;
      const normalized = normalizeTilePos(nextPos);
      setPlayerAnimPos((prev) => ({ ...prev, [nim]: normalized }));
      if (prefersReducedMotion()) return;

      setPawnMotion((prev) => ({
        ...prev,
        [nim]: { mode, tick: (prev[nim]?.tick || 0) + 1 }
      }));
      flashTileHighlight(normalized, 'step');

      if (clearPawnMotionTimerRef.current[nim]) {
        clearTimeout(clearPawnMotionTimerRef.current[nim]);
      }
      clearPawnMotionTimerRef.current[nim] = setTimeout(
        () => {
          setPawnMotion((prev) => {
            if (!prev[nim]) return prev;
            const next = { ...prev };
            delete next[nim];
            return next;
          });
        },
        mode === 'swoop' ? 550 : 230
      );
    },
    [flashTileHighlight]
  );

  const animateRemotePlayer = useCallback(
    (nim, fromPos, toPos) => {
      const plan = computePawnMovePlan(fromPos, toPos);
      if (Array.isArray(remoteTimersRef.current[nim])) {
        remoteTimersRef.current[nim].forEach((id) => clearTimeout(id));
      }
      remoteTimersRef.current[nim] = [];

      if (plan.mode === 'none' || prefersReducedMotion()) {
        setPlayerAnimPos((prev) => ({ ...prev, [nim]: normalizeTilePos(toPos) }));
        return;
      }

      if (plan.mode === 'swoop') {
        triggerPawnStep(nim, toPos, 'swoop');
        const landId = setTimeout(() => flashTileHighlight(toPos, 'land'), 520);
        remoteTimersRef.current[nim] = [landId];
        return;
      }

      const timers = [];
      plan.steps.forEach((stepPos, idx) => {
        const id = setTimeout(() => {
          triggerPawnStep(nim, stepPos, 'step');
          if (idx === plan.steps.length - 1) {
            const landId = setTimeout(() => flashTileHighlight(stepPos, 'land'), 180);
            timers.push(landId);
          }
        }, idx * 215);
        timers.push(id);
      });
      remoteTimersRef.current[nim] = timers;
    },
    [flashTileHighlight, triggerPawnStep]
  );

  const exitGame = async () => {
    hasSelectedColor.current = false;
    setSelectedInfo(null);
    clearInterval(intervalRef.current);
    clearAllMotionTimers();
    prevRemotePosRef.current = {};
    prevCashRef.current = null;
    prevLastMsgRef.current = undefined;
    setCashFloat(null);
    setEventToast(null);
    setOpponentActivity(null);
    setPopBuildTileId(null);
    setCameraMode('follow');
    setFocusPlayerNim('');
    setFocusTileOverride(null);
    setPlayerAnimPos({});
    setPawnMotion({});
    setStepHighlight(null);
    if (currentUser.nim) {
      localStorage.removeItem(`monopoli_room_${currentUser.nim}`);
    }

    if (!currentRoom) {
      setAppState('lobby');
      return;
    }

    await supabase.from('monopoli_players')
      .delete()
      .match({ nim: currentUser.nim, room_id: currentRoom.id });

    const { data: sisaPemain } = await supabase.from('monopoli_players')
      .select('nim')
      .eq('room_id', currentRoom.id);

    if (!sisaPemain || sisaPemain.length === 0) {
      await supabase.from('monopoli_properties').delete().eq('room_id', currentRoom.id);
      await supabase.from('monopoli_rooms').delete().eq('id', currentRoom.id);
    }

    setAppState('lobby');
    setCurrentRoom(null);
    setMyState(null);
    setPlayers([]);
    setProperties([]);
  };

  const loadGameData = useCallback(async () => {
    if (isTransacting.current || !currentRoom) return;
    const { data: room } = await supabase.from('monopoli_rooms').select('*').eq('id', currentRoom.id).single();
    if (!room) {
      if (currentUser.nim) localStorage.removeItem(`monopoli_room_${currentUser.nim}`);
      const missingCode = currentRoom.id;
      clearAllMotionTimers();
      prevRemotePosRef.current = {};
      setPlayerAnimPos({});
      setPawnMotion({});
      setCurrentRoom(null);
      setMyState(null);
      setPlayers([]);
      setProperties([]);
      setAppState('lobby');
      setRoomIssue({ status: 'cancelled', code: missingCode });
      return;
    }
    setCurrentRoom(room);
    if (room.status === 'finished') setAppState('result');
    else if (room.status === 'playing') setAppState('game');
    const { data: p } = await supabase.from('monopoli_players').select('*').eq('room_id', currentRoom.id);
    const { data: prop } = await supabase.from('monopoli_properties').select('*').eq('room_id', currentRoom.id);
    if (p) {
      setPlayers(p);
      const initialPosSync = {};
      p.forEach((pl) => {
        if (!pl?.nim || pl.nim === currentUser.nim) return;
        const targetPos = normalizeTilePos(pl.pos ?? 0);
        const prevPos = prevRemotePosRef.current[pl.nim];
        if (prevPos === undefined) {
          prevRemotePosRef.current[pl.nim] = targetPos;
          initialPosSync[pl.nim] = targetPos;
        } else if (prevPos !== targetPos) {
          prevRemotePosRef.current[pl.nim] = targetPos;
          animateRemotePlayer(pl.nim, prevPos, targetPos);
          const tileName = BOARD_DATA[targetPos]?.name || `Petak #${targetPos}`;
          setOpponentActivity({
            nim: pl.nim,
            nama: String(pl.nama || 'Teman').split(' ')[0],
            tileId: targetPos,
            tileName,
            ts: Date.now()
          });
          if (opponentActivityTimerRef.current) clearTimeout(opponentActivityTimerRef.current);
          opponentActivityTimerRef.current = setTimeout(() => setOpponentActivity(null), 6000);
        }
      });
      if (Object.keys(initialPosSync).length > 0) {
        setPlayerAnimPos((prev) => ({ ...initialPosSync, ...prev }));
      }
      const me = p.find(x => x.nim === currentUser.nim);
      if (!isAnimatingRef.current && !isTransacting.current) {
        setMyState(me);
        if (me) {
          const myPos = normalizeTilePos(me.pos ?? 0);
          setMyAnimPos(myPos);
          setPlayerAnimPos((prev) => ({ ...prev, [me.nim]: myPos }));
        }
      }
      if (me && !me.color && !hasSelectedColor.current && appState === 'game' && !me.is_bankrupt) setShowColorModal(true);
    }
    if (prop && !isTransacting.current) setProperties(prop);
  }, [currentRoom, appState, currentUser.nim, animateRemotePlayer, clearAllMotionTimers]);

  const { connectionStatus } = useRoomConnection({
    channelName: currentRoom?.id ? `monopoli_presence:${currentRoom.id}` : '',
    nim: currentUser.nim,
    enabled: Boolean(appState !== 'lobby' && currentRoom?.id && currentUser.nim),
    onSync: loadGameData
  });

  useEffect(() => {
    if (appState === 'lobby' || !currentRoom) return;

    loadGameData();

    const roomSub = supabase.channel(`rooms:${currentRoom.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'monopoli_rooms', filter: `id=eq.${currentRoom.id}` }, () => {
        loadGameData();
      }).subscribe();

    const playersSub = supabase.channel(`players:${currentRoom.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'monopoli_players', filter: `room_id=eq.${currentRoom.id}` }, () => {
        loadGameData();
      }).subscribe();

    const propSub = supabase.channel(`props:${currentRoom.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'monopoli_properties', filter: `room_id=eq.${currentRoom.id}` }, () => {
        loadGameData();
      }).subscribe();

    return () => {
      supabase.removeChannel(roomSub);
      supabase.removeChannel(playersSub);
      supabase.removeChannel(propSub);
    };
  }, [currentRoom?.id, appState, loadGameData]);

  useEffect(
    () => () => {
      clearInterval(journeyTimer.current);
      clearInterval(intervalRef.current);
      clearAllMotionTimers();
      if (eventToastTimerRef.current) clearTimeout(eventToastTimerRef.current);
      if (cashFloatTimerRef.current) clearTimeout(cashFloatTimerRef.current);
      if (opponentActivityTimerRef.current) clearTimeout(opponentActivityTimerRef.current);
      if (popBuildTimerRef.current) clearTimeout(popBuildTimerRef.current);
      Object.values(emoteTimersRef.current).forEach((id) => clearTimeout(id));
    },
    [clearAllMotionTimers]
  );

  const updateRoomActivity = async () => {
    if (!currentRoom) return;
    await supabase.from('monopoli_rooms').update({ last_active: new Date() }).eq('id', currentRoom.id);
  };

  const startJourney = (steps) => {
    clearInterval(journeyTimer.current);
    setJourneyLog(steps);
    setJourneyIdx(0);
    let i = 0;
    journeyTimer.current = setInterval(() => {
      i++;
      setJourneyIdx(i);
      if (i >= steps.length - 1) clearInterval(journeyTimer.current);
    }, 220);
  };

  const selectColor = async (c) => {
    const takenByOther = players.some(p => p.nim !== currentUser.nim && p.color === c);
    if (takenByOther) return alert('Warna ini sudah dipilih pemain lain!');

    isTransacting.current = true;
    hasSelectedColor.current = true;
    setShowColorModal(false);

    setPlayers(prev => prev.map(p => p.nim === currentUser.nim ? { ...p, color: c } : p));
    if (myState) setMyState(prev => ({ ...prev, color: c }));

    await supabase.from('monopoli_players')
      .update({ color: c })
      .match({ nim: currentUser.nim, room_id: currentRoom.id });

    isTransacting.current = false;
    loadGameData();
  };

  const [isTrialSession, setIsTrialSession] = useState(false);

  useEffect(() => {
    if (appState !== 'result' || players.length === 0) return;
    let active = true;
    checkShouldSkipRoomScoring('monopoli', players.map((p) => p.nim)).then((skip) => {
      if (active) setIsTrialSession(skip);
    });
    return () => {
      active = false;
    };
  }, [appState, players]);

  const givePoints = async (nim, amount) => {
    const roomNims = players.map((p) => p.nim);
    if (!roomNims.includes(nim)) roomNims.push(nim);
    const shouldSkip = await checkShouldSkipRoomScoring('monopoli', roomNims);
    if (shouldSkip) {
      setIsTrialSession(true);
      return;
    }

    const TABEL_ALUMNI = 'alumni';
    let updatedScore = null;

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const { data: u } = await supabase.from(TABEL_ALUMNI).select('skor_monopoli').eq('nim', nim).single();
      const currentScore = u?.skor_monopoli ?? 0;
      const nextScore = currentScore + amount;
      const { data: saved } = await supabase
        .from(TABEL_ALUMNI)
        .update({ skor_monopoli: nextScore })
        .eq('nim', nim)
        .eq('skor_monopoli', currentScore)
        .select('skor_monopoli');

      if (saved && saved.length > 0) {
        updatedScore = nextScore;
        break;
      }
    }

    if (updatedScore !== null) {
      await supabase.from('monopoli_users').update({ points: updatedScore }).eq('nim', nim);
      if (nim === currentUser.nim) {
        setCurrentUser(prev => ({ ...prev, points: updatedScore }));
      }
    }
  };

  const declareBankrupt = async () => {
    if (!window.confirm('Yakin menyerah? Semua aset propertimu akan dilepas!')) return;
    isTransacting.current = true;
    const active = players.filter(p => !p.is_bankrupt);
    const rank = active.length;
    const pts = rank === 2 ? 1500 : rank === 3 ? 750 : 0;
    await supabase.from('monopoli_players').update({ is_bankrupt: true, rank }).match({ nim: currentUser.nim, room_id: currentRoom.id });
    await supabase.from('monopoli_properties').delete().match({ owner_nim: currentUser.nim, room_id: currentRoom.id });
    if (pts > 0) await givePoints(currentUser.nim, pts);
    if (active.length === 2) {
      const winner = active.find(p => p.nim !== currentUser.nim);
      await supabase.from('monopoli_players').update({ rank: 1 }).match({ nim: winner.nim, room_id: currentRoom.id });
      await givePoints(winner.nim, 3000);
      await supabase.from('monopoli_rooms').update({ status: 'finished', last_active: new Date() }).eq('id', currentRoom.id);
    }
    updateRoomActivity(); isTransacting.current = false; loadGameData();
  };

  const handleAutomaticBankrupt = async () => {
    isTransacting.current = true;
    const active = players.filter(p => !p.is_bankrupt);
    const rank = active.length;
    const pts = rank === 2 ? 1500 : rank === 3 ? 750 : 0;

    await supabase.from('monopoli_players')
      .update({ is_bankrupt: true, rank, cash: 0, last_message: 'Kalah karena saldo minus!' })
      .match({ nim: currentUser.nim, room_id: currentRoom.id });

    await supabase.from('monopoli_properties')
      .delete()
      .match({ owner_nim: currentUser.nim, room_id: currentRoom.id });

    if (pts > 0) await givePoints(currentUser.nim, pts);

    if (active.length === 2) {
      const winner = active.find(p => p.nim !== currentUser.nim);
      await supabase.from('monopoli_players')
        .update({ rank: 1 })
        .match({ nim: winner.nim, room_id: currentRoom.id });
      await givePoints(winner.nim, 3000);
      await supabase.from('monopoli_rooms')
        .update({ status: 'finished', last_active: new Date() })
        .eq('id', currentRoom.id);
    }
    updateRoomActivity();
    isTransacting.current = false;
    loadGameData();
  };

  const buyProperty = async () => {
    if (!myState || !activeTile) return;
    if (myState.cash < activeTile.price) return alert('Saldo tidak mencukupi!');
    if (properties.some(p => p.tile_id === activeTile.id)) return alert('Properti ini sudah dimiliki pemain!');

    isTransacting.current = true;
    const newCash = myState.cash - activeTile.price;
    const { data: insertedProp, error: buyError } = await supabase
      .from('monopoli_properties')
      .insert([{ room_id: currentRoom.id, tile_id: activeTile.id, owner_nim: currentUser.nim, upgrade_level: 0 }])
      .select()
      .single();

    if (buyError) {
      isTransacting.current = false;
      return alert('Gagal membeli properti: ' + buyError.message);
    }

    if (insertedProp) {
      setProperties(prev => [...prev, insertedProp]);
    }
    setMyState(prev => ({ ...prev, cash: newCash }));
    await supabase.from('monopoli_players').update({ cash: newCash }).match({ nim: currentUser.nim, room_id: currentRoom.id });
    triggerBuildPop(activeTile.id);
    triggerEventToast(`Berhasil membeli ${activeTile.name}!`, 'gain');
    updateRoomActivity();
    setShowBuyModal(false);
    isTransacting.current = false;
    loadGameData();
  };

  const upgradeProperty = async () => {
    if (!activeProp || activeProp.upgrade_level >= 5) return alert('Sudah mencapai level Apartemen maksimal!');
    const cost = Math.floor(activeTile.price * 0.5);
    if (!myState || myState.cash < cost) return alert('Saldo tidak mencukupi!');
    isTransacting.current = true;
    const newCash = myState.cash - cost;
    const newLevel = (activeProp.upgrade_level || 0) + 1;
    const matchFilter = activeProp.id
      ? { id: activeProp.id, room_id: currentRoom.id }
      : { tile_id: activeProp.tile_id, owner_nim: currentUser.nim, room_id: currentRoom.id };

    setProperties(prev => prev.map(p => (p.id ? p.id === activeProp.id : p.tile_id === activeProp.tile_id) ? { ...p, upgrade_level: newLevel } : p));
    setMyState(prev => ({ ...prev, cash: newCash }));
    await supabase.from('monopoli_properties').update({ upgrade_level: newLevel }).match(matchFilter);
    await supabase.from('monopoli_players').update({ cash: newCash }).match({ nim: currentUser.nim, room_id: currentRoom.id });
    triggerBuildPop(activeTile.id);
    triggerEventToast(
      `${activeTile.name} naik ke ${newLevel >= 5 ? 'Apartemen' : `Rumah Lvl ${newLevel}`}!`,
      'gain'
    );
    updateRoomActivity();
    setShowUpgradeModal(false);
    isTransacting.current = false;
    loadGameData();
  };

  const sellProperty = async (prop, e) => {
    e.stopPropagation();
    isTransacting.current = true;
    const tile = BOARD_DATA.find(t => t.id === prop.tile_id);
    const sellPrice = Math.floor(tile.price * 0.75);
    const newCash = myState.cash + sellPrice;
    const matchFilter = prop.id
      ? { id: prop.id, room_id: currentRoom.id }
      : { tile_id: prop.tile_id, owner_nim: currentUser.nim, room_id: currentRoom.id };

    setProperties(prev => prev.filter(p => (prop.id ? p.id !== prop.id : p.tile_id !== prop.tile_id)));
    setMyState(prev => ({ ...prev, cash: newCash }));
    await supabase.from('monopoli_properties').delete().match(matchFilter);
    await supabase.from('monopoli_players').update({ cash: newCash }).match({ nim: currentUser.nim, room_id: currentRoom.id });
    triggerEventToast(`${tile.name} dijual (+Rp ${sellPrice}k)`, 'info');
    updateRoomActivity();
    isTransacting.current = false;
    loadGameData();
  };

  const handleTileClick = (tile) => {
    const prop = properties.find(p => p.tile_id === tile.id);
    const owner = players.find(pl => pl.nim === prop?.owner_nim);
    setSelectedInfo({ ...tile, prop, owner });
  };

  const handleSelectTileFromDrawer = (tile) => {
    handleTileClick(tile);
    setFocusTileOverride(tile.id);
    setCameraMode('free');
    setFocusStamp((s) => s + 1);
  };

  const startSpin = (type) => {
    clearInterval(intervalRef.current);
    setTodType(type); setIsSpinning(true);
    const bank = type === 'TRUTH' ? todBank.truth : todBank.dare;
    intervalRef.current = setInterval(() => {
      playDiceTick();
      setSpinningText(bank[Math.floor(Math.random() * bank.length)]);
    }, 80);
  };
  const stopSpin = () => {
    clearInterval(intervalRef.current);
    setIsSpinning(false);
    setTodQuestion(spinningText);
    playBuildPop();
  };

  const hasPendingActionModal = showBuyModal || showUpgradeModal || showEventCard || showToD || showColorModal;

  const rollDice = async () => {
    if (isRolling || isAnimating || !myState || myState.is_bankrupt || rollCooldownSec > 0 || hasPendingActionModal) return;

    setFocusPlayerNim(currentUser.nim);
    setFocusTileOverride(null);
    setCameraMode('follow');

    if (myState.skip_turn > 0) {
      const sisaHukuman = myState.skip_turn - 1;
      const pesan = "Giliran dilewati! Sisa hukuman: " + sisaHukuman;

      setMyState(prev => ({ ...prev, skip_turn: sisaHukuman, last_message: pesan }));
      await supabase.from('monopoli_players')
        .update({ skip_turn: sisaHukuman, last_message: pesan })
        .match({ nim: currentUser.nim, room_id: currentRoom.id });

      updateRoomActivity();
      return;
    }

    setIsRolling(true);
    let counter = 0;
    const iv = setInterval(() => {
      counter++;
      playDiceTick();
      setDice([Math.floor(Math.random() * 6) + 1, Math.floor(Math.random() * 6) + 1]);
      if (counter >= 12) { clearInterval(iv); finishRoll(); }
    }, 75);
  };

  const evaluateNonEventTile = async (tile, currentCash, messages) => {
    let cashAfter = currentCash;
    let landedPos = tile.id;

    if (tile.id === 30) {
      landedPos = 10;
      playSirenAlert();
      setMyAnimPos(10);
      triggerPawnStep(currentUser.nim, 10, 'swoop');
      if (!prefersReducedMotion()) {
        await sleep(540);
        flashTileHighlight(10, 'land');
      }
      messages.push('Ketahuan titip absen! Masuk Ruang Interogasi.');
    } else if (tile.type === 'tod') {
      setShowToD(true);
      messages.push(`Berhenti di ${tile.name} (Truth or Dare).`);
    } else if (tile.type === 'tax') {
      cashAfter -= tile.price;
      messages.push(`Bayar ${tile.name} Rp ${tile.price}k`);
    } else if (tile.type === 'property') {
      const ownerRecord = properties.find(p => p.tile_id === tile.id);
      if (!ownerRecord) {
        setActiveTile(tile);
        setShowBuyModal(true);
        messages.push(`Mendarat di ${tile.name}`);
      } else if (ownerRecord.owner_nim === currentUser.nim) {
        setActiveTile(tile);
        setActiveProp(ownerRecord);
        setShowUpgradeModal(true);
        messages.push(`Singgah di propertimu: ${tile.name}`);
      } else {
        const mult = ownerRecord.upgrade_level >= 5 ? 5 : (1 + (ownerRecord.upgrade_level || 0) * 0.5);
        const rent = Math.floor(tile.rent * mult);
        cashAfter -= rent;

        let creditedOwnerName = 'pemilik';
        let ownerNewCash = null;
        for (let attempt = 0; attempt < 3; attempt += 1) {
          const { data: ownerData } = await supabase
            .from('monopoli_players')
            .select('cash, nama')
            .match({ nim: ownerRecord.owner_nim, room_id: currentRoom.id })
            .single();

          if (!ownerData) break;
          creditedOwnerName = ownerData.nama?.split(' ')[0] || 'pemilik';
          const prevCash = ownerData.cash ?? 0;
          const nextOwnerCash = prevCash + rent;
          const { data: updatedOwner } = await supabase
            .from('monopoli_players')
            .update({
              cash: nextOwnerCash,
              last_message: `Terima sewa ${tile.name} Rp ${rent}k dari ${currentUser.nama.split(' ')[0]}!`
            })
            .match({ nim: ownerRecord.owner_nim, room_id: currentRoom.id })
            .eq('cash', prevCash)
            .select('cash');

          if (updatedOwner && updatedOwner.length > 0) {
            ownerNewCash = nextOwnerCash;
            break;
          }
        }

        if (ownerNewCash !== null) {
          setPlayers(prev => prev.map(p => p.nim === ownerRecord.owner_nim ? { ...p, cash: ownerNewCash } : p));
        }

        messages.push(`Bayar sewa ${tile.name} Rp ${rent}k ke ${creditedOwnerName}!`);
      }
    }

    return { cashAfter, landedPos };
  };

  const finishRoll = async () => {
    const d1 = Math.floor(Math.random() * 6) + 1;
    const d2 = Math.floor(Math.random() * 6) + 1;
    setDice([d1, d2]); setIsRolling(false); setIsAnimating(true); isAnimatingRef.current = true;

    const reducedMotion = prefersReducedMotion();
    const totalSteps = d1 + d2;
    const startPos = myState.pos || 0;
    let animPos = startPos;
    const steps = [];
    for (let i = 0; i < totalSteps; i++) {
      animPos = (animPos + 1) % 40;
      steps.push(animPos);
    }
    startJourney(steps);

    animPos = startPos;
    for (let i = 0; i < totalSteps; i++) {
      animPos = (animPos + 1) % 40;
      playPawnHop(i);
      setMyAnimPos(animPos);
      triggerPawnStep(currentUser.nim, animPos, 'step');
      if (!reducedMotion) await sleep(215);
    }
    if (!reducedMotion) {
      flashTileHighlight(animPos, 'land');
      await sleep(140);
    }

    let finalPos = animPos;
    let newCash = myState.cash;
    const messages = [];

    // Bonus melewati atau berhenti di START setelah menyelesaikan satu putaran penuh
    let startBonusPaidThisTurn = startPos + totalSteps >= 40;
    if (startBonusPaidThisTurn) {
      newCash += 200;
      messages.push('KRS-an cair +Rp 200k!');
    }

    const tile = BOARD_DATA[finalPos];

    if (tile.type === 'event') {
      const pool = eventsBank.filter(e => (tile.name.includes('Dana') ? e.tipe === 'DANA_UMUM' : e.tipe === 'KESEMPATAN') && e.side === tile.side);
      if (pool.length > 0) {
        const card = pool[Math.floor(Math.random() * pool.length)];
        setActiveCard({ title: tile.name, text: card.teks });
        setShowEventCard(true);

        let updatedSkip = myState.skip_turn || 0;
        let movedToNewTile = false;

        switch (card.action_type) {
          case 'MUNDUR': {
            const backSteps = [];
            let cursor = finalPos;
            for (let i = 0; i < card.action_value; i++) {
              cursor = (cursor - 1 + 40) % 40;
              backSteps.push(cursor);
            }
            if (backSteps.length > 0) startJourney(backSteps);
            for (let bIdx = 0; bIdx < backSteps.length; bIdx += 1) {
              const stepPos = backSteps[bIdx];
              finalPos = stepPos;
              playPawnHop(bIdx);
              setMyAnimPos(finalPos);
              triggerPawnStep(currentUser.nim, finalPos, 'step');
              if (!reducedMotion) await sleep(215);
            }
            if (!reducedMotion) flashTileHighlight(finalPos, 'land');
            messages.push(`Mundur ${card.action_value} langkah ke ${BOARD_DATA[finalPos].name}!`);
            movedToNewTile = true;
            break;
          }
          case 'BAYAR':
            newCash -= card.action_value;
            messages.push(`Bayar denda Rp ${card.action_value}k!`);
            break;
          case 'DAPAT':
            newCash += card.action_value;
            messages.push(`Dapat dana Rp ${card.action_value}k!`);
            break;
          case 'KE_START':
            finalPos = 0;
            setMyAnimPos(0);
            triggerPawnStep(currentUser.nim, 0, 'swoop');
            if (!reducedMotion) {
              await sleep(540);
              flashTileHighlight(0, 'land');
            }
            if (!startBonusPaidThisTurn) {
              newCash += 200;
              startBonusPaidThisTurn = true;
              messages.push('Kembali ke START (+Rp 200k)!');
            } else {
              messages.push('Kembali ke START!');
            }
            break;
          case 'TELEPORT':
            finalPos = normalizeTilePos(card.action_value);
            setMyAnimPos(finalPos);
            triggerPawnStep(currentUser.nim, finalPos, 'swoop');
            if (!reducedMotion) {
              await sleep(540);
              flashTileHighlight(finalPos, 'land');
            }
            messages.push(`Pindah ke ${BOARD_DATA[finalPos]?.name || 'petak ' + finalPos}!`);
            movedToNewTile = true;
            break;
          case 'SKIP_TURN':
            updatedSkip += card.action_value;
            messages.push('Kena hukuman lewati 1 giliran!');
            break;
        }

        if (updatedSkip > 0) {
          setMyState(prev => ({ ...prev, skip_turn: updatedSkip }));
          await supabase.from('monopoli_players').update({ skip_turn: updatedSkip }).match({ nim: currentUser.nim, room_id: currentRoom.id });
        }

        if (movedToNewTile && BOARD_DATA[finalPos]) {
          const destResult = await evaluateNonEventTile(BOARD_DATA[finalPos], newCash, messages);
          newCash = destResult.cashAfter;
          finalPos = destResult.landedPos;
        }
      }
    } else {
      const tileResult = await evaluateNonEventTile(tile, newCash, messages);
      newCash = tileResult.cashAfter;
      finalPos = tileResult.landedPos;
    }

    const finalMessage = messages.join(' • ');

    if (newCash < 0) {
      alert('Saldo kamu bernilai negatif! Kamu dinyatakan bangkrut.');
      await handleAutomaticBankrupt();
      setIsAnimating(false);
      isAnimatingRef.current = false;
      return;
    }

    setMyState(prev => ({ ...prev, pos: finalPos, cash: newCash, last_message: finalMessage }));
    await supabase.from('monopoli_players').update({ pos: finalPos, cash: newCash, last_message: finalMessage }).match({ nim: currentUser.nim, room_id: currentRoom.id });
    updateRoomActivity();
    setRollCooldownSec(6);
    setIsAnimating(false);
    isAnimatingRef.current = false;
  };

  const getDisplayPos = (player) => {
    if (player.nim === currentUser.nim) {
      return normalizeTilePos(
        isAnimating ? (myAnimPos ?? myState?.pos ?? 0) : (myState?.pos ?? player.pos ?? 0)
      );
    }
    return normalizeTilePos(playerAnimPos[player.nim] ?? player.pos ?? 0);
  };

  if (roomIssue) {
    return (
      <RoomStatusScreen
        gameName="Monopoli TL16"
        status={roomIssue.status}
        roomCode={roomIssue.code}
        onBackToLobby={() => {
          setRoomIssue(null);
          setJoinCode('');
          setAppState('lobby');
        }}
        onBackHome={onBack}
      />
    );
  }

  if (appState === 'lobby' && !hasPassedPrep && !initialRoomCode) {
    return (
      <div className="py-4 sm:py-6 px-2 sm:px-4">
        <SoloGamePrepScreen
          title="Monopoli TL 2016"
          subtitle="Kelilingi 40 petak kenangan kampus memakai bidak karaktermu, bangun properti kontrakan, dan hadapi tantangan Truth or Dare bareng teman seangkatan."
          artworkSrc="/games/monopoli.webp"
          artworkAlt="Ilustrasi papan Monopoli TL 2016"
          stats={[
            { value: '2-6', label: 'Pemain' },
            { value: '40', label: 'Petak Kampus' },
            { value: '+3.000', label: 'Poin Juara 1' }
          ]}
          steps={[
            'Buka ruangan baru atau masukkan kode ruangan teman untuk berkumpul di meja permainan.',
            'Lempar dadu bergantian, beli properti kosong, dan tingkatkan hingga level 5 supaya uang sewanya makin tinggi.',
            'Hadapi kartu Dana Umum, Kesempatan, dan Truth or Dare, lalu bertahan paling akhir tanpa bangkrut.'
          ]}
          scoringTiers={[
            { condition: 'Juara #1', points: '+3.000 poin' },
            { condition: 'Juara #2', points: '+1.500 poin' },
            { condition: 'Juara #3', points: '+750 poin' }
          ]}
          scoringNote="Poin klasemen dicatat otomatis saat jadwal resmi terbuka (sesi uji coba tidak mengubah klasemen)."
          startLabel="Masuk ke Lobi Monopoli"
          onStart={() => setHasPassedPrep(true)}
          onBack={onBack}
        />
      </div>
    );
  }

  if (appState === 'lobby') {
    return (
      <div className="w-full max-w-4xl mx-auto py-4 sm:py-6 px-2 sm:px-4 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          <div className="w-full bg-[#FFFDF9] p-6 sm:p-8 rounded-2xl border border-[#DED8CA] text-center shadow-sm">
            <div className="flex justify-center mb-3">
              <PlayerAvatar
                config={getPlayerAvatarConfig(currentUser.nim)}
                seed={currentUser.nim}
                className="w-16 h-16 border-2 border-zinc-900"
                alt={currentUser.nama}
              />
            </div>
            <h1 className="text-3xl font-bold text-zinc-900 mb-2">Monopoli UPN TL 2016</h1>
            <p className="text-zinc-700 mb-6 text-sm">
              Halo, <span className="font-bold text-zinc-900">{currentUser.nama}</span>!
              <span className="block text-emerald-800 font-mono font-bold mt-1">
                Total Poin Monopoli: {currentUser.points}
              </span>
            </p>
            <button
              type="button"
              onClick={createRoom}
              className="w-full min-h-[48px] py-3.5 px-6 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold rounded-xl text-base mb-5 transition-colors"
            >
              Buat Ruangan Baru
            </button>
            <div className="flex items-center gap-2 mb-4">
              <div className="flex-1 h-px bg-[#E7DFCE]"></div>
              <span className="text-stone-600 text-xs font-mono font-bold">ATAU GABUNG KODE</span>
              <div className="flex-1 h-px bg-[#E7DFCE]"></div>
            </div>
            <label htmlFor="monopoli-join-code" className="sr-only">
              Kode Ruangan Monopoli
            </label>
            <input
              id="monopoli-join-code"
              type="text"
              placeholder="KODE 4 ANGKA"
              value={joinCode}
              onChange={e => setJoinCode(e.target.value)}
              className="w-full min-h-[48px] p-3.5 bg-[#FAF6EE] border border-[#C7BDA8] rounded-xl text-center text-xl font-mono font-bold tracking-widest mb-4 focus:border-green-800 text-stone-900 placeholder:text-stone-500 placeholder:font-sans placeholder:text-sm placeholder:tracking-normal"
              maxLength={4}
            />
            <button
              type="button"
              onClick={() => joinRoom()}
              className="w-full min-h-[48px] py-3.5 px-6 bg-green-900 hover:bg-green-800 text-white font-bold rounded-xl text-base transition-colors"
            >
              Masuk ke Ruangan
            </button>
          </div>

          <div className="w-full bg-[#FFFDF9] p-6 sm:p-8 rounded-2xl border border-[#DED8CA]">
            <div className="flex items-center justify-between gap-2 pb-4 mb-4 border-b border-[#DED8CA]">
              <div>
                <h2 className="text-xl font-bold text-stone-900">Ruangan Aktif</h2>
                <p className="text-xs text-stone-600">Pilih ruangan yang sedang dibuka untuk langsung bergabung.</p>
              </div>
              <button
                type="button"
                onClick={fetchActiveRooms}
                disabled={loadingRooms}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#FAF6EE] hover:bg-[#F3EDE0] border border-[#DED6C6] text-xs font-bold text-stone-800 transition-colors shrink-0"
              >
                {loadingRooms ? 'Memuat...' : 'Segarkan'}
              </button>
            </div>

            {activeRooms.length === 0 ? (
              <div className="bg-[#FAF6EE] border border-[#DED6C6] rounded-xl p-6 text-center">
                <p className="text-sm font-semibold text-stone-800 mb-1">Belum ada ruangan aktif</p>
                <p className="text-xs text-stone-600">
                  Klik <strong>Buat Ruangan Baru</strong> di samping untuk membuka meja permainan.
                </p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
                {activeRooms.map((room) => {
                  const isFull = room.players.length >= 6 && !room.players.some(p => p.nim === currentUser.nim);
                  const isJoined = room.players.some(p => p.nim === currentUser.nim);
                  return (
                    <div
                      key={room.id}
                      className="bg-[#FAF6EE] border border-[#DED6C6] rounded-xl p-4 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-mono font-bold text-base text-stone-900">
                            #{room.id}
                          </span>
                          <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                            room.status === 'playing'
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-green-100 text-green-900'
                          }`}>
                            {room.status === 'playing' ? 'Sedang Bermain' : 'Menunggu'}
                          </span>
                        </div>
                        <p className="text-xs text-stone-600 font-mono">
                          {room.players.length}/6 Pemain
                          {room.players.length > 0 && ` • ${room.players.map(p => p.nama.split(' ')[0]).join(', ')}`}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={isFull}
                        onClick={() => joinRoom(room.id)}
                        className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold transition-colors shrink-0 ${
                          isFull
                            ? 'bg-[#E5DFD2] text-zinc-700'
                            : 'bg-[#14532D] hover:bg-[#166534] text-white'
                        }`}
                      >
                        {isJoined ? 'Lanjutkan' : isFull ? 'Penuh' : 'Gabung'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <section aria-labelledby="mono-guide-heading" className="bg-[#FFFDF9] rounded-2xl border border-[#DED8CA] overflow-hidden">
          <div className="px-6 py-4 bg-[#FAF6EE] border-b border-[#DED8CA] flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="mono-guide-heading" className="text-lg font-bold text-zinc-900">
              Cara Main dan Isi Papan Monopoli TL 2016
            </h2>
            <span className="text-xs text-zinc-600">
              2 sampai 6 pemain per ruangan (40 petak kenangan kampus)
            </span>
          </div>

          <div className="divide-y divide-[#EDE6D8] text-sm text-zinc-700">
            <div className="px-6 py-4 flex flex-col sm:flex-row sm:items-start gap-1.5 sm:gap-5">
              <strong className="sm:w-52 shrink-0 text-zinc-900">Properti Kampus (28 Petak)</strong>
              <p className="leading-relaxed">
                Kelilingi tempat kenangan kuliah mulai dari Lapangan Rektorat, Taman TL, Kontrakan TL 1 sampai 3, RM Anggrek, sampai Halaman TL. Kalau mampir di petak kosong, kamu bisa membelinya. Mampir lagi di properti sendiri bisa ditingkatkan sampai level 5 (biaya setengah harga beli) biar uang sewanya naik hingga 5 kali lipat. Saat saldo mepet, properti juga bisa dijual kembali seharga 75 persen dari harga beli.
              </p>
            </div>
            <div className="px-6 py-4 flex flex-col sm:flex-row sm:items-start gap-1.5 sm:gap-5">
              <strong className="sm:w-52 shrink-0 text-zinc-900">4 Petak Sudut</strong>
              <p className="leading-relaxed">
                <strong>START</strong> memberi bonus KRS-an +Rp 200k tiap selesai satu putaran penuh. <strong>Sekre Himpunan</strong> jadi tempat singgah aman tanpa bayar. Hati-hati kalau berhenti di <strong>Titip Absen</strong>, kamu langsung digiring ke <strong>Ruang Interogasi</strong>.
              </p>
            </div>
            <div className="px-6 py-4 flex flex-col sm:flex-row sm:items-start gap-1.5 sm:gap-5">
              <strong className="sm:w-52 shrink-0 text-zinc-900">Petak Kejutan, Pajak, &amp; ToD</strong>
              <p className="leading-relaxed">
                <strong>Dana Umum</strong> dan <strong>Kesempatan</strong> membuka kartu acak (bisa dapat uang, kena denda, atau disuruh mundur). <strong>Loket UKT</strong>, <strong>Ruang Dosen</strong>, dan <strong>Hal. Perpus</strong> memotong biaya pajak. Berhenti di <strong>Lab Lingkungan (ToD)</strong> berarti waktunya terima tantangan Truth or Dare bareng teman satu ruangan.
              </p>
            </div>
            <div className="px-6 py-4 flex flex-col sm:flex-row sm:items-start gap-1.5 sm:gap-5">
              <strong className="sm:w-52 shrink-0 text-zinc-900">Cara Menang &amp; Poin</strong>
              <p className="leading-relaxed">
                Pemain yang saldonya habis atau minus dinyatakan bangkrut dan semua propertinya kembali bebas. Pemain yang bertahan paling akhir jadi pemenang. Hadiah klasemen: <strong>Juara #1 +3.000 poin</strong>, <strong>Juara #2 +1.500 poin</strong>, dan <strong>Juara #3 +750 poin</strong> (kecuali saat mode uji coba).
              </p>
            </div>
          </div>
        </section>
      </div>
    );
  }

  if (appState === 'room') {
    return (
      <div className="flex flex-col items-center justify-center w-full min-h-[75vh] p-4">
        <div className="w-full max-w-md bg-white p-8 rounded-2xl border border-[#DED6C6] text-center shadow-md">
          <p className="text-amber-700 font-mono font-bold mb-2 uppercase text-xs tracking-wider">
            Kode Ruangan Monopoli
          </p>
          <h1 className="text-5xl font-mono font-bold text-stone-900 tracking-widest mb-4 bg-[#FAF6EE] py-4 rounded-xl border border-[#DED6C6]">
            {currentRoom.id}
          </h1>
          <InviteLinkButton gameKey="monopoli" roomCode={currentRoom.id} className="w-full mb-6" />
          <h2 className="text-left font-bold text-green-800 text-sm mb-3">
            Pemain Bergabung ({players.length}/6):
          </h2>
          <div className="flex flex-col gap-2 mb-6 max-h-48 overflow-y-auto pr-1">
            {players.map(p => (
              <div key={p.nim} className="bg-slate-50 p-3 rounded-xl flex items-center gap-3 border border-slate-200">
                <PlayerAvatar
                  config={getPlayerAvatarConfig(p.nim)}
                  seed={p.nim}
                  className="w-9 h-9 border border-slate-300"
                  alt={p.nama}
                />
                <span className="font-semibold text-sm text-slate-900">
                  {p.nama} {p.nim === currentUser.nim ? <span className="text-amber-700">(Kamu)</span> : ''}
                </span>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={startGame}
            className="w-full min-h-[48px] py-3.5 px-6 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold rounded-xl text-base shadow-md transition-colors"
          >
            Mulai Permainan
          </button>
          <button
            type="button"
            onClick={exitGame}
            className="w-full min-h-[46px] mt-3 py-3 px-6 bg-[#FAF6EE] hover:bg-rose-50 text-rose-700 border border-rose-300 font-bold rounded-xl text-sm transition-colors"
          >
            {players.length <= 1 ? 'Batalkan Ruangan' : 'Keluar dari Ruangan'}
          </button>
        </div>
      </div>
    );
  }

  if (appState === 'result') {
    const myResult = players.find(p => p.nim === currentUser.nim);
    const isWinner = myResult?.rank === 1;

    return (
      <div className="flex flex-col items-center justify-center w-full min-h-[75vh] p-4">
        <div className={`w-full max-w-md bg-white p-8 rounded-2xl border ${isWinner ? 'border-emerald-500/60' : 'border-amber-400/60'} text-center shadow-md`}>
          
          <h1 className={`text-3xl font-bold mb-2 ${isWinner ? 'text-green-800' : 'text-amber-700'}`}>
            {isWinner ? 'Selamat, Kamu Juara!' : 'Permainan Selesai'}
          </h1>
          
          {isWinner ? (
            <p className="text-stone-800 mb-6 text-sm leading-relaxed">
              Kamu bertahan sebagai penguasa properti kampus dan mendapatkan <span className="font-mono font-bold text-green-800">+3000 Poin</span>!
            </p>
          ) : (
            <p className="text-stone-600 mb-6 text-sm">Hasil Peringkat & Poin Pertandingan</p>
          )}

          <div className="flex flex-col gap-3 mb-6 text-left">
            {[...players].sort((a,b) => (a.rank || 99) - (b.rank || 99)).map(p => (
              <div key={p.nim} className={`p-4 rounded-xl flex justify-between items-center border ${p.rank === 1 ? 'bg-[#FAF6EE] border-amber-400' : 'bg-[#FAF6EE] border-[#DED6C6]'}`}>
                <span className="font-bold text-base text-stone-900">
                  #{p.rank || '-'} {p.nama}
                  {p.nim === currentUser.nim && <span className="text-stone-600 text-xs ml-1.5">(Kamu)</span>}
                </span>
                <span className={`font-mono font-bold text-base ${p.rank === 1 ? 'text-amber-700' : 'text-green-800'}`}>
                  +{p.rank === 1 ? 3000 : p.rank === 2 ? 1500 : p.rank === 3 ? 750 : 0} Poin
                </span>
              </div>
            ))}
          </div>
          
          <p className="text-xs text-stone-600 mb-4 leading-relaxed">
            {isTrialSession
              ? 'Mode Uji Coba (Early Access): poin sesi ini tidak dimasukkan ke database penilaian klasemen.'
              : 'Poin permainan sudah tersimpan permanen ke klasemen. Riwayat ruangan ini akan dihapus otomatis setelah 30 menit.'}
          </p>

          <div className="flex flex-col gap-3">
            <StoryShareButton
              label="Bagikan Hasil Sesi ke IG Story"
              variant="primary"
              className="w-full"
              getPayload={() => {
                const sorted = [...players].sort((a, b) => (a.rank || 99) - (b.rank || 99));
                const winner = sorted[0];
                return {
                  variant: 'session',
                  badge: 'MONOPOLI TL16',
                  name: currentUser.nama,
                  subtitle: `Ruang ${currentRoom?.room_code || '-'}  |  ${sorted.length} Pemain`,
                  nim: currentUser.nim,
                  avatarConfig: getPlayerAvatarConfig(currentUser.nim),
                  accent: isWinner ? '#B45309' : '#14532D',
                  ringColor: isWinner ? '#D97706' : '#14532D',
                  scoreText: isWinner ? 'JUARA SESI MONOPOLI!' : `PERINGKAT #${myResult?.rank || '-'}`,
                  scoreLabel: winner ? `Pemenang sesi: ${winner.nama}` : 'Sesi Monopoli TL16 Selesai',
                  sessionTitle: 'PEMAIN DI RUANGAN INI',
                  sessionPlayers: sorted.map((p, idx) => {
                    const rank = p.rank || idx + 1;
                    const pts = rank === 1 ? 3000 : rank === 2 ? 1500 : rank === 3 ? 750 : 0;
                    return {
                      rank: `#${rank}`,
                      nama: p.nama,
                      meta: p.status === 'bankrupt' ? 'Bangkrut' : `Kas Rp ${p.cash || 0}k`,
                      scoreText: pts > 0 ? `+${pts} Poin` : 'Peserta',
                      isMe: p.nim === currentUser.nim
                    };
                  }),
                  filename: `monopoli-tl16-${currentRoom?.room_code || 'sesi'}.png`,
                  shareTitle: 'Hasil Sesi Monopoli TL16',
                  shareText: `Baru selesai main Monopoli TL16 bareng ${sorted.length} teman angkatan!`
                };
              }}
            />

            <button
              type="button"
              onClick={exitGame}
              className="w-full min-h-[48px] py-3.5 px-6 bg-amber-400 hover:bg-amber-300 font-bold rounded-xl text-base text-slate-950 transition-colors"
            >
              Kembali ke Ruang Utama
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeFocusNim = focusPlayerNim || currentUser.nim;
  const focusedPlayer = players.find((p) => p.nim === activeFocusNim) || null;
  const myDisplayPos = normalizeTilePos(
    isAnimating ? (myAnimPos ?? myState?.pos ?? 0) : (myState?.pos ?? 0)
  );
  const focusTileId =
    cameraMode === 'free' && focusTileOverride !== null
      ? focusTileOverride
      : focusedPlayer
      ? getDisplayPos(focusedPlayer)
      : myDisplayPos;

  const handleFocusPlayer = (nim) => {
    const isMe = nim === currentUser.nim;
    setFocusPlayerNim(nim);
    setFocusTileOverride(null);
    setCameraMode(isMe ? 'follow' : 'free');
    setFocusStamp((s) => s + 1);
  };

  const handleRefocusMe = () => {
    setFocusPlayerNim(currentUser.nim);
    setFocusTileOverride(null);
    setCameraMode('follow');
  };

  const handleToggleOverview = () => {
    setFocusTileOverride(null);
    setCameraMode((prev) => (prev === 'overview' ? 'follow' : 'overview'));
    if (cameraMode === 'overview') {
      setFocusPlayerNim(currentUser.nim);
    }
  };

  const handlePeekOpponent = (activity) => {
    if (!activity) return;
    setFocusPlayerNim(activity.nim);
    setFocusTileOverride(activity.tileId);
    setCameraMode('free');
    setFocusStamp((s) => s + 1);
  };

  const handleCameraModeChange = (nextMode) => {
    setCameraMode(nextMode);
    if (nextMode === 'follow') {
      setFocusPlayerNim(currentUser.nim);
      setFocusTileOverride(null);
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto pb-8">
      <MonopoliIsoScene
        boardData={BOARD_DATA}
        players={players}
        properties={properties}
        currentNim={currentUser.nim}
        getDisplayPos={getDisplayPos}
        pawnMotion={pawnMotion}
        selectedTileId={selectedInfo?.id ?? null}
        stepHighlight={stepHighlight}
        popBuildTileId={popBuildTileId}
        activeEmotes={activeEmotes}
        cashFloat={cashFloat}
        cameraMode={cameraMode}
        focusTileId={focusTileId}
        focusStamp={focusStamp}
        onCameraModeChange={handleCameraModeChange}
        onSelectTile={handleTileClick}
      >
        <MonopoliGameHud
          roomId={currentRoom?.id || ''}
          connectionStatus={connectionStatus}
          boardData={BOARD_DATA}
          players={players}
          properties={properties}
          currentUser={currentUser}
          myState={myState}
          getPlayerAvatarConfig={getPlayerAvatarConfig}
          getDisplayPos={getDisplayPos}
          focusPlayerNim={activeFocusNim}
          cameraMode={cameraMode}
          onFocusPlayer={handleFocusPlayer}
          onRefocusMe={handleRefocusMe}
          onToggleOverview={handleToggleOverview}
          soundEnabled={soundEnabled}
          onToggleSound={toggleSound}
          onSendEmote={sendEmote}
          activeEmotes={activeEmotes}
          opponentActivity={opponentActivity}
          onPeekOpponent={handlePeekOpponent}
          eventToast={eventToast}
          selectedInfo={selectedInfo}
          onSelectTile={handleSelectTileFromDrawer}
          onCloseSelectedTile={() => setSelectedInfo(null)}
          onBuySelectedTile={(tile) => {
            setSelectedInfo(null);
            setActiveTile(tile);
            setShowBuyModal(true);
          }}
          onOpenAssets={() => setShowAssetsModal(true)}
          onDeclareBankrupt={declareBankrupt}
          dice={dice}
          isRolling={isRolling}
          isAnimating={isAnimating}
          journeyIdx={journeyIdx}
          journeyTotal={journeyLog.length}
          rollCooldownSec={rollCooldownSec}
          hasPendingActionModal={hasPendingActionModal}
          onRollDice={rollDice}
        />

        <MonopoliActionModals
          boardData={BOARD_DATA}
          players={players}
          properties={properties}
          currentUser={currentUser}
          myState={myState}
          playerColorOptions={PLAYER_COLOR_OPTIONS}
          showColorModal={showColorModal}
          onSelectColor={selectColor}
          showAssetsModal={showAssetsModal}
          onCloseAssets={() => setShowAssetsModal(false)}
          onSellProperty={sellProperty}
          showUpgradeModal={showUpgradeModal}
          onCloseUpgrade={() => setShowUpgradeModal(false)}
          onUpgradeProperty={upgradeProperty}
          showBuyModal={showBuyModal}
          onCloseBuy={() => setShowBuyModal(false)}
          onBuyProperty={buyProperty}
          activeTile={activeTile}
          activeProp={activeProp}
          showToD={showToD}
          todType={todType}
          todQuestion={todQuestion}
          isSpinning={isSpinning}
          spinningText={spinningText}
          onStartSpin={startSpin}
          onStopSpin={stopSpin}
          onCloseToD={() => {
            setShowToD(false);
            setTodType('');
            setTodQuestion('');
          }}
          showEventCard={showEventCard}
          activeCard={activeCard}
          onCloseEventCard={() => setShowEventCard(false)}
        />
      </MonopoliIsoScene>
    </div>
  );
}
