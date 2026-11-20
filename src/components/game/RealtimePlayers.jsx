import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Billboard } from '@react-three/drei'
import * as THREE from 'three'
import { player } from '../../game/playerState'
import { useGameStore } from '../../store/gameStore'
import { multiplayerService } from '../../services/multiplayer'
import CapsuleCharacter from './CapsuleCharacter'

/**
 * 3D Floating Name Tag di atas Kapsul Pemain Asli (Real-Time Multiplayer).
 * Menggunakan Three.js Billboard + CanvasTexture native yang bebas crash dan tajam.
 */
function RemotePlayerNametag({ name, color = '#38bdf8', level = 1, gender = 'laki-laki' }) {
  const tex = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 400
    canvas.height = 110
    const ctx = canvas.getContext('2d')
    if (!ctx) return new THREE.Texture()

    ctx.clearRect(0, 0, 400, 110)

    // Background pill solid elegan
    ctx.fillStyle = 'rgba(15, 23, 42, 0.90)'
    ctx.beginPath()
    ctx.roundRect(10, 10, 380, 90, 45)
    ctx.fill()

    // Border berwarna khas kapsul pemain
    ctx.lineWidth = 5
    ctx.strokeStyle = color
    ctx.stroke()

    // Bulatan status online hijau
    ctx.fillStyle = '#22c55e'
    ctx.beginPath()
    ctx.arc(44, 55, 11, 0, Math.PI * 2)
    ctx.fill()

    // Teks Nama Pemain Asli
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 30px sans-serif'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText(name.slice(0, 13), 68, 44)

    // Subtitle Karakter & Level
    const genderLabel = gender === 'perempuan' ? 'Berjilbab' : 'Topi SD'
    ctx.fillStyle = color
    ctx.font = 'bold 20px sans-serif'
    ctx.fillText(`LV.${level} • ${genderLabel} • Teman Adab`, 68, 75)

    const t = new THREE.CanvasTexture(canvas)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [name, color, level, gender])

  useEffect(() => {
    return () => {
      tex.dispose()
    }
  }, [tex])

  return (
    <mesh position={[0, 2.35, 0]}>
      <planeGeometry args={[2.3, 0.68]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
  )
}

/** Representasi Kapsul Pemain Asli dengan interpolasi posisi halus 60 FPS tanpa re-render React */
function RemoteCapsule({ data }) {
  const groupRef = useRef()
  const currentPos = useRef(new THREE.Vector3(data.x, data.y, data.z))
  const targetPos = useRef(new THREE.Vector3(data.x, data.y, data.z))
  const phase = useRef(0)
  const [animState, setAnimState] = useState({
    crouchT: data.crouchT || 0,
    isJumping: Boolean(data.isJumping),
    isWalking: false,
  })
  const lastAnimRef = useRef({ crouchT: 0, isJumping: false, isWalking: false })

  useFrame((_, delta) => {
    const g = groupRef.current
    if (!g) return

    const latest = multiplayerService.getRemotePlayer(data.id) || data
    targetPos.current.set(latest.x ?? 0, latest.y ?? 0, latest.z ?? 0)
    const targetYaw = latest.yaw || 0

    // Interpolasi halus (lerp) eksponensial frame-rate independent
    const alpha = 1 - Math.exp(-15 * delta)
    currentPos.current.lerp(targetPos.current, alpha)
    g.position.copy(currentPos.current)
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, targetYaw, 14, delta)

    const dist = currentPos.current.distanceTo(targetPos.current)
    const isWalking = dist > 0.03
    const crouchT = latest.crouchT || 0
    const isJumping = Boolean(latest.isJumping)

    if (isWalking) {
      phase.current += delta * 10
    }

    // Hanya update state animasi jika status diskrit berubah
    const prev = lastAnimRef.current
    if (
      prev.isWalking !== isWalking ||
      prev.isJumping !== isJumping ||
      Math.abs(prev.crouchT - crouchT) > 0.1
    ) {
      lastAnimRef.current = { isWalking, isJumping, crouchT }
      setAnimState({ isWalking, isJumping, crouchT })
    }
  })

  const isGirl = String(data.gender).toLowerCase().includes('perempuan') || String(data.gender).toLowerCase().includes('girl')

  return (
    <group ref={groupRef} position={[data.x, data.y, data.z]}>
      {/* 3D Floating Name Tag di atas Kapsul */}
      <Billboard>
        <RemotePlayerNametag
          name={data.name}
          color={isGirl ? '#f43f5e' : '#0284c7'}
          level={data.level}
          gender={isGirl ? 'perempuan' : 'laki-laki'}
        />
      </Billboard>

      {/* 3D Kapsul Polos (Laki-laki Berpeci / Perempuan Berjilbab) */}
      <CapsuleCharacter
        gender={isGirl ? 'perempuan' : 'laki-laki'}
        color={isGirl ? '#f43f5e' : '#0284c7'}
        accentColor="#dc2626"
        crouchT={animState.crouchT}
        isJumping={animState.isJumping}
        isWalking={animState.isWalking}
        forwardTilt={animState.isWalking ? 0.08 : 0}
        runPhase={phase.current}
        shields={0}
      />
    </group>
  )
}

/**
 * Komponen Manajer Multiplayer Real-Time:
 * - Menyiarkan posisi pemain lokal secara berkala (66ms interval / ~15 FPS).
 * - Menangkap dan menampilkan pemain asli sesama pengguna yang terhubung secara real-time di room yang sama.
 */
export default function RealtimePlayers() {
  const playerName = useGameStore((s) => s.playerName)
  const playerGender = useGameStore((s) => s.playerGender)
  const currentLevel = useGameStore((s) => s.currentLevel)
  const [remotePlayers, setRemotePlayers] = useState([])

  // Dengarkan daftar pemain lain yang terhubung di room (koneksi dikelola di level App agar tidak putus saat ganti level)
  useEffect(() => {
    const unsubscribe = multiplayerService.subscribe((list) => {
      setRemotePlayers(list)
    })

    return () => {
      unsubscribe()
    }
  }, [])

  // Interval broadcast posisi 3D rutin (66ms ~ 15 FPS)
  useEffect(() => {
    const timer = setInterval(() => {
      const store = useGameStore.getState()
      const gStr = String(playerGender || 'boy').toLowerCase()
      const isGirl = gStr.includes('perempuan') || gStr.includes('girl')

      multiplayerService.broadcast({
        id: multiplayerService.myPeerId,
        name: playerName || (isGirl ? 'Aisyah' : 'Ahmad'),
        gender: isGirl ? 'perempuan' : 'laki-laki',
        position: [player?.x ?? 0, player?.y ?? 0, player?.z ?? 0],
        rotation: player?.yaw ?? 0,
        level: currentLevel,
        crouchT: player?.crouchT ?? 0,
        isJumping: (player?.y ?? 0) > 0.35,
        score: store.score ?? 0,
        progress: store.progress ?? 0,
        phase: store.phase ?? 'playing',
        result: store.result ?? null,
        elapsed: store.elapsed ?? 0,
        finishedAt: store.finishedAt ?? null,
      })
    }, 66)

    return () => clearInterval(timer)
  }, [playerName, playerGender, currentLevel])

  return (
    <group>
      {remotePlayers.map((p) => (
        <RemoteCapsule key={p.id} data={p} />
      ))}
    </group>
  )
}
