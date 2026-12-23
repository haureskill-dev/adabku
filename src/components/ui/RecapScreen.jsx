import { useEffect, useMemo, useState } from 'react'
import { CHECKPOINTS, RULES } from '../../config/track'
import { LEVELS_CONFIG } from '../../data/adab'
import { useGameStore } from '../../store/gameStore'
import { multiplayerService } from '../../services/multiplayer'
import { BigButton, Overlay, formatTime } from './primitives'
import AdabkuLogo from './AdabkuLogo'

function Stat({ icon, label, value }) {
  return (
    <div className="rounded-2xl bg-white p-3 text-center shadow-sm border border-slate-100">
      <div className="text-xl sm:text-2xl">{icon}</div>
      <div className="font-display text-xl sm:text-2xl font-extrabold tabular-nums text-ink">{value}</div>
      <div className="text-[11px] font-extrabold text-ink-soft">{label}</div>
    </div>
  )
}

/** Layar rekap akhir level & hasil permainan untuk 5 Level Adab */
export default function RecapScreen() {
  const s = useGameStore()
  const success = s.result === 'selesai'
  const isBest = s.best && s.best.score === s.score && s.score > 0
  const currentLevel = s.currentLevel
  const gameMode = s.gameMode
  const playerName = s.playerName || 'Ahmad'
  const levelInfo = LEVELS_CONFIG[currentLevel] || LEVELS_CONFIG[1]
  const [remotePlayers, setRemotePlayers] = useState([])

  useEffect(() => {
    if (gameMode !== 'multiplayer') return
    return multiplayerService.subscribe((list) => {
      setRemotePlayers(list)
    })
  }, [gameMode])

  const leaderboard = useMemo(() => {
    const entries = [
      {
        id: multiplayerService.myPeerId || 'self',
        name: playerName,
        level: currentLevel,
        score: s.score,
        elapsed: s.elapsed,
        progress: s.progress,
        result: s.result,
        finishedAt: s.finishedAt,
        isSelf: true,
      },
      ...remotePlayers.map((p) => ({
        id: p.id,
        name: p.name || 'Teman Adab',
        level: p.level || 1,
        score: p.score ?? 0,
        elapsed: p.elapsed ?? 0,
        progress: p.progress ?? 0,
        result: p.result ?? null,
        finishedAt: p.finishedAt ?? null,
        isSelf: false,
      })),
    ]

    entries.sort((a, b) => {
      const aWon = a.result === 'selesai'
      const bWon = b.result === 'selesai'
      if (aWon !== bWon) return aWon ? -1 : 1
      if (aWon && bWon) {
        const aTime = a.finishedAt ?? Number.MAX_SAFE_INTEGER
        const bTime = b.finishedAt ?? Number.MAX_SAFE_INTEGER
        if (aTime !== bTime) return aTime - bTime
        if (a.elapsed !== b.elapsed) return a.elapsed - b.elapsed
        return b.score - a.score
      }

      const aFailed = a.result === 'gagal'
      const bFailed = b.result === 'gagal'
      if (aFailed !== bFailed) return aFailed ? 1 : -1
      if (a.level !== b.level) return b.level - a.level
      if (a.progress !== b.progress) return b.progress - a.progress
      return b.score - a.score
    })

    return entries
  }, [playerName, currentLevel, s.score, s.elapsed, s.progress, s.result, s.finishedAt, remotePlayers])

  const myRankIndex = leaderboard.findIndex((e) => e.isSelf)
  const displayRank = myRankIndex >= 0 ? myRankIndex + 1 : s.rank
  const displayTotal = gameMode === 'multiplayer' ? leaderboard.length : s.totalRacers

  const hasNextLevel = currentLevel < 5 && success

  const goalIcons = {
    1: '🕌',
    2: '🏫',
    3: '🏡',
    4: '🌿',
    5: '🎯',
    6: '🏫',
  }

  const getSuccessMessage = () => {
    switch (currentLevel) {
      case 1:
        return 'Alhamdulillah, kamu sampai di Masjid!'
      case 2:
        return 'Alhamdulillah, kamu sampai di Rumah dengan adab mulia!'
      case 3:
        return 'Masya Allah, kamu tiba di Sekolah dengan selamat!'
      case 4:
        return 'Masya Allah, kamu tiba di Hutan Asri dengan menjaga kelestarian alam!'
      case 5:
        return 'Mubarak! Sumber Laser Berhasil Dipadamkan!'
      case 6:
        return 'Masya Allah! Semua Misi Adab SMAIT Al Hanif Putri Selesai!'
      default:
        return 'Alhamdulillah, misi berhasil diselesaikan!'
    }
  }

  return (
    <Overlay labelledBy="recap-title" transparentBackdrop={true} className="text-center max-w-lg border-3 border-emerald-400 bg-white shadow-2xl p-5 sm:p-7">
      {/* Header Logo Adabku Bulat Konsisten */}
      <div className="mb-3 flex items-center justify-center gap-2 border-b-2 border-slate-100 pb-2.5">
        <AdabkuLogo size="xs" />
        <span className="font-display text-base font-extrabold text-emerald-800">
          Adabku — Hasil Permainan
        </span>
      </div>

      <div className="text-5xl sm:text-6xl">{success ? goalIcons[currentLevel] || '🌱' : '🌱'}</div>

      <h2 id="recap-title" className="mt-2 font-display text-2xl sm:text-3xl leading-tight font-extrabold text-ink">
        {success ? getSuccessMessage() : 'Yuk, coba lagi!'}
      </h2>

      <p className="mt-1 text-xs sm:text-sm font-bold text-ink-soft">
        {success
          ? currentLevel === 5
            ? `Selamat ${playerName}! Daya sumber laser telah padam sepenuhnya berkat tembakan pistol air dan keteguhan adabmu.`
            : `Hebat ${playerName}! Kamu berhasil menyelesaikan tantangan adab ${levelInfo.name}.`
          : 'Perisai dan nyawamu habis. Tetap semangat mengamalkan adab baik!'}
      </p>

      {/* Kartu Skor & Peringkat */}
      <div className="mt-4 rounded-3xl bg-gradient-to-r from-amber-400 to-yellow-300 p-4 shadow-[0_5px_0_#d97706]">
        <div className="text-xs font-black uppercase text-amber-950/70">TOTAL SKOR ADAB</div>
        <div className="font-display text-4xl sm:text-5xl font-extrabold tabular-nums text-amber-950">
          {s.score}
        </div>

        <div className="mt-1.5 flex flex-wrap items-center justify-center gap-1.5 text-xs font-black text-amber-950">
          <span className="rounded-full bg-white/80 px-2.5 py-0.5 shadow-sm">
            🏷️ {playerName}
          </span>
          {currentLevel < 5 ? (
            gameMode === 'multiplayer' ? (
              <span className="rounded-full bg-white/80 px-2.5 py-0.5 shadow-sm">
                🏆 Juara {displayRank} dari {displayTotal} Pemain
              </span>
            ) : (
              <span className="rounded-full bg-white/80 px-2.5 py-0.5 shadow-sm">
                🏃 Mode Single Player
              </span>
            )
          ) : (
            <span className="rounded-full bg-white/80 px-2.5 py-0.5 shadow-sm">
              {gameMode === 'multiplayer'
                ? `🏆 Peringkat ${displayRank} dari ${displayTotal} Pemain`
                : `💧 Tembakan Air: ${s.waterHits} Kali`}
            </span>
          )}
        </div>

        {isBest && <div className="mt-1 text-xs font-extrabold text-emerald-900">✨ Rekor baru!</div>}
      </div>

      {/* Grid Statistik */}
      <div className="mt-3.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat icon="⏱️" label="Waktu Tempuh" value={formatTime(s.elapsed)} />
        <Stat icon="⚡" label="Laser Dihindari" value={s.dodged} />
        <Stat
          icon="📝"
          label={currentLevel === 6 ? 'Misi Selesai' : currentLevel === 5 ? 'Butiran Selesai' : 'Kuis Benar'}
          value={
            currentLevel === 6
              ? `${s.collectedMissions?.length ?? 0}/6`
              : currentLevel === 5
              ? `${s.collectedOrbs.length}/6`
              : `${s.quizCorrect}/${CHECKPOINTS.length}`
          }
        />
        <Stat icon="❤️" label="Nyawa Sisa" value={`${s.hearts}/${RULES.maxHearts}`} />
      </div>

      {/* Leaderboard Pemenang Multiplayer */}
      {gameMode === 'multiplayer' && (
        <div className="mt-3.5 rounded-2xl border-2 border-amber-300 bg-amber-50/70 p-3 text-left shadow-sm">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-display text-sm font-black text-amber-950">
              🏆 Leaderboard Pemenang ({s.roomCode})
            </span>
            <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-extrabold text-amber-800 border border-amber-200">
              {leaderboard.length} Pemain
            </span>
          </div>
          <div className="space-y-1.5 max-h-44 overflow-y-auto pr-0.5">
            {leaderboard.map((entry, idx) => {
              const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`
              const isWinner = idx === 0 && entry.result === 'selesai'
              const statusText =
                entry.result === 'selesai'
                  ? `Selesai • ${formatTime(entry.elapsed)}`
                  : entry.result === 'gagal'
                  ? 'Belum berhasil'
                  : `Sedang main • Lv.${entry.level} (${Math.round((entry.progress || 0) * 100)}%)`

              return (
                <div
                  key={entry.id}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-xs ${
                    isWinner
                      ? 'border-amber-400 bg-gradient-to-r from-amber-100 to-yellow-50 shadow-sm'
                      : entry.isSelf
                      ? 'border-emerald-400 bg-emerald-50'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-display text-base font-black w-6 text-center shrink-0">
                      {medal}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-display font-extrabold text-slate-900 truncate">
                          {entry.name}
                        </span>
                        {entry.isSelf && (
                          <span className="rounded-full bg-emerald-600 px-1.5 py-0.2 text-[9px] font-black text-white">
                            Kamu
                          </span>
                        )}
                        {isWinner && (
                          <span className="rounded-full bg-amber-500 px-1.5 py-0.2 text-[9px] font-black text-white">
                            👑 Pemenang Pertama
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] font-bold text-slate-500">{statusText}</div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-display font-black text-amber-900 tabular-nums">
                      ⭐ {entry.score}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Banner Level Terbuka */}
      {hasNextLevel && (
        <div className="mt-3.5 rounded-2xl border-2 border-emerald-400 bg-emerald-50 p-2.5 text-center shadow-sm">
          <div className="text-xs font-black text-emerald-800">
            🔓 ALHAMDULILLAH! LEVEL {currentLevel + 1} TELAH TERBUKA!
          </div>
          <p className="text-[10px] font-bold text-emerald-600 mt-0.5">
            Progresmu tersimpan otomatis. Kamu bisa lanjut sekarang atau memilihnya di menu utama.
          </p>
        </div>
      )}

      {/* Tombol Lanjut / Ulang */}
      <div className="mt-4 space-y-2">
        {hasNextLevel && (
          <BigButton
            id="next-level-button"
            variant="green"
            className="w-full text-lg shadow-emerald-700/30 py-3"
            onClick={s.nextLevel}
            autoFocus
          >
            Lanjut ke Level {currentLevel + 1} ▶
          </BigButton>
        )}

        <BigButton
          id="play-again-button"
          variant={hasNextLevel ? 'sky' : 'green'}
          className="w-full text-base"
          onClick={() => s.startGame(currentLevel)}
          autoFocus={!hasNextLevel}
        >
          ↺ {success && !hasNextLevel ? 'Mainkan Ulang Level Ini' : 'Ulangi Level Ini'}
        </BigButton>

        <BigButton
          id="back-to-menu-button"
          variant="white"
          className="w-full text-sm sm:text-base border-2 border-slate-200"
          onClick={() => s.returnToMenu(4)}
        >
          🏠 Kembali ke Menu Pilih Tema / Level
        </BigButton>
      </div>
    </Overlay>
  )
}
