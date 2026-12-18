# Sidang Dosen Killer 2.5D Redesign (Opsi 1)

## Goal
Replace the 4 plain full-screen overlays (`LayarMalam`, `LayarDiskusi`, `LayarVoting`, `LayarEksekusi`) in **Sidang Dosen Killer** with an antislop-compliant **2.5D Lecture Hall Amphitheater** stage paired with a flush-docked **Editorial Sidang Rail**, Monopoli-style sculpted blank pawns, Among Us-style Skip Voting + Vote Tally Reveal, and a grounded aisle walk-out DO animation through the `KELUAR` doorway.

## Scope & Constraints
- **Zero Supabase schema changes:** Keep `dosen_killer_state`, `mahasiswa_roles`, `dosen_killer_chat`, and `alumni.skor_werewolf` untouched.
  - Store `'__SKIP__'` in `mahasiswa_roles.target_voting` for Skip votes.
  - Retain `target_voting` throughout `EKSEKUSI` so every client renders the live Among Us tally board; clear `target_voting: null, siap_skip: false` on `EKSEKUSI -> MALAM/SELESAI`.
- **Zero new dependencies:** Pure React 19, inline SVG 2.5D amphitheater, Tailwind CSS v4, Web Audio API SFX, and CSS keyframes.
- **Scale 6 to 100 players:**
  - `<= 8` players: 8-seat 2-tier amphitheater (4 front, 4 rear), exact approved prototype geometry (`viewBox="0 0 708 468"`, pawn scale `1.12`, 92px door flush on floor = 72% pawn-to-door ratio).
  - `9..12` players: 12-seat 2-tier amphitheater (6 front, 6 rear, slightly tighter scale `0.94` so zero badge collisions).
  - `13..100` players: Dynamic 12-seat spotlight (always includes self, active DO victim, recent speakers/voters, remaining living players) + searchable full roster in the Sidang rail.
- **Visual & Accessibility Craft (Antislop + DESIGN.md):**
  - Warm Paper & Ink (`#FFFDF9`, `#F6F0E4`, `#1C1917`, `#14532D`, `#9F1239`, `#B45309`) for Day phases (`PAGI`, `DISKUSI`, `VOTING`, `EKSEKUSI`), switching to Night Classroom (`#0B1913`, `#11231B`, `#F5EFE4`) during `MALAM`.
  - Exact Monopoli sculpted blank pawn silhouette (`PawnFigureSvg` geometry) with matte academic palette per NIM.
  - Grounded DO animation: gavel strike on podium -> sliding `KELUAR` door opens -> pawn walks smoothly along front aisle into the open doorway (clipped cleanly behind the doorframe via `<clipPath>`) -> flat `DO · E` seal lands on their empty desk -> door shuts. Respects `prefers-reduced-motion`.
  - All interactive controls >= 44px, WCAG AA contrast >= 4.5:1, zero uppercase eyebrow kickers, zero decorative emojis, zero floating SaaS cards.

## Architecture
1. `src/lib/dosenKillerLogic.js`: Pure, unit-tested game logic:
   - `SKIP_VOTE_VALUE = '__SKIP__'`
   - `DK_ROLE_META` (5 roles + `PENONTON`)
   - `getDkPawnPalette(nim, index)`
   - `computeVoteTally(players)` (handles player votes, `'__SKIP__'`, tie vs skip-wins-on-tie, ejected player even after coordinator flips `is_hidup: false`)
   - `selectStageSeats(players, { myNim, victimNim, recentSpeakerNims, maxSeats })`
   - `findAnnouncedVictimNim(announcement, players)`
   - `getPlayerShortName(nama, isMe)` & `getPlayerInitials(nama)`
2. `src/lib/dosenKillerSfx.js`: SSR-safe Web Audio synthesizer (`playGavelKnock`, `playStampThud`, `playNightBell`, `playMorningChime`, `playVoteLock`, mute toggle).
3. `src/components/DosenKillerStage25D.jsx`: Full-bleed 2.5D amphitheater SVG stage, top/bottom editorial plaques, mute toggle, Role Card button, clickable desks, and grounded aisle walk-out animation.
4. `src/components/DosenKillerSidangRail.jsx`: Flush-docked right rail (bottom sheet on mobile) covering `MALAM` (target picker + DK secret broadcast chat), `PAGI` (morning dossier), `DISKUSI` (live `dosen_killer_chat` + `Siap Voting` bar + Intel 3-candidate dossier), `VOTING` (confirm `Ya, Pilih / Batal` + `Lewati Voting (Skip)` + `Sudah Pilih` badges + search filter), and `EKSEKUSI` (Among Us `Rekap Suara Sidang` + verdict stamp).
5. `src/components/DosenKillerGame.jsx`: Replaces `LayarMalam`/`LayarDiskusi`/`LayarVoting`/`LayarEksekusi` with the unified 2.5D arena + Role Reveal modal while preserving Prep Screen, Room Create/Join, Lobby, `SELESAI` + `StoryShareButton`, presence coordinator election, and disconnected auto-bot. Removes the 4 obsolete `Layar*.jsx` files.
