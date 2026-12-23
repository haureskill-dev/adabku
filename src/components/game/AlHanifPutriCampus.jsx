import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Billboard } from '@react-three/drei'
import * as THREE from 'three'
import { AL_HANIF_MISSIONS } from '../../data/adab'
import { player } from '../../game/playerState'
import { useGameStore } from '../../store/gameStore'

const PALETTE = {
  peach: '#f3b197',
  peachDark: '#e69d81',
  blue: '#1d4ed8',
  blueDark: '#1e3a8a',
  lime: '#c2d645',
  terracotta: '#c84622',
  white: '#f8fafc',
  darkMetal: '#1e293b',
  glass: '#93c5fd',
  floorTile: '#e2e8f0',
  corridorTile: '#f1f5f9',
  wood: '#b45309',
  leafGreen: '#22c55e',
  leafDark: '#15803d',
  potBrown: '#78350f',
}

/** Membuat CanvasTexture papan nama / tulisan gedung */
function createSignTexture(title, subtitle, bg = '#ffffff', accent = '#be185d', textColor = '#0f172a') {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (!ctx) return new THREE.Texture()

  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 512, 256)

  ctx.strokeStyle = accent
  ctx.lineWidth = 14
  ctx.strokeRect(10, 10, 492, 236)

  ctx.fillStyle = accent
  ctx.fillRect(24, 24, 464, 58)

  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 28px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(title, 256, 53)

  ctx.fillStyle = textColor
  ctx.font = 'bold 30px sans-serif'
  const lines = subtitle.split('\n')
  lines.forEach((line, i) => {
    ctx.fillText(line, 256, 132 + i * 44)
  })

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/** Papan Budaya Mutu SHOLEHAH SMAIT Putri Al Hanif */
function createSholehahBoardTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 640
  const ctx = canvas.getContext('2d')
  if (!ctx) return new THREE.Texture()

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, 512, 640)
  ctx.strokeStyle = '#1e293b'
  ctx.lineWidth = 10
  ctx.strokeRect(8, 8, 496, 624)

  ctx.fillStyle = '#1e3a8a'
  ctx.font = 'bold 26px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('BUDAYA MUTU', 256, 48)
  ctx.fillStyle = '#0f172a'
  ctx.font = 'bold 30px sans-serif'
  ctx.fillText('SMAIT PUTRI AL HANIF', 256, 86)

  const items = [
    ['S', 'Senantiasa Berzikir', '#be185d'],
    ['H', 'Hati Ikhlas', '#16a34a'],
    ['O', 'Optimis Sukses', '#2563eb'],
    ['L', 'Lurus Aqidah', '#ea580c'],
    ['E', 'Istiqomah Belajar', '#0284c7'],
    ['H', 'Hafal Qur\'an', '#db2777'],
    ['A', 'Akhlak Mulia', '#0d9488'],
    ['H', 'Hargai Waktu', '#b91c1c'],
  ]

  items.forEach(([letter, label, color], idx) => {
    const y = 122 + idx * 62
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.roundRect(28, y, 456, 48, 12)
    ctx.fill()

    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 28px sans-serif'
    ctx.textAlign = 'left'
    ctx.fillText(`${letter}  •  ${label}`, 48, y + 33)
  })

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/** Label 3D Misi Eksplorasi di Atas Orb */
function MissionBadge3D({ title, zone }) {
  const tex = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 480
    canvas.height = 128
    const ctx = canvas.getContext('2d')
    if (!ctx) return new THREE.Texture()

    ctx.clearRect(0, 0, 480, 128)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)'
    ctx.beginPath()
    ctx.roundRect(10, 10, 460, 108, 28)
    ctx.fill()

    ctx.lineWidth = 5
    ctx.strokeStyle = '#10b981'
    ctx.stroke()

    ctx.fillStyle = '#34d399'
    ctx.font = 'bold 20px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(`📍 ${zone}`, 240, 44)

    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 24px sans-serif'
    ctx.fillText(title.slice(0, 32), 240, 86)

    const t = new THREE.CanvasTexture(canvas)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [title, zone])

  useEffect(() => () => tex.dispose(), [tex])

  return (
    <mesh position={[0, 1.45, 0]}>
      <planeGeometry args={[2.7, 0.75]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
  )
}

/** Unit Outdoor AC & Tanaman Pot di Balkon */
function BalconyAC({ position }) {
  return (
    <group position={position}>
      <mesh castShadow>
        <boxGeometry args={[0.75, 0.52, 0.34]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.4} />
      </mesh>
      <mesh position={[-0.1, 0, 0.18]}>
        <circleGeometry args={[0.18, 16]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
    </group>
  )
}

function PottedPlant({ position, scale = 1 }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.18, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.13, 0.36, 12]} />
        <meshStandardMaterial color={PALETTE.potBrown} roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.52, 0]} castShadow>
        <dodecahedronGeometry args={[0.32, 0]} />
        <meshStandardMaterial color={PALETTE.leafGreen} roughness={0.7} />
      </mesh>
      <mesh position={[0.14, 0.45, 0.1]} castShadow>
        <dodecahedronGeometry args={[0.2, 0]} />
        <meshStandardMaterial color={PALETTE.leafDark} roughness={0.7} />
      </mesh>
    </group>
  )
}

/** Pagar Besi Hitam Balkon Lantai 2 & 3 */
function BalconyRailing({ length = 6, position = [0, 0, 0], rotationY = 0 }) {
  const barCount = Math.max(4, Math.floor(length / 0.35))
  return (
    <group position={position} rotation-y={rotationY}>
      {/* Palang Atas & Bawah */}
      <mesh position={[0, 0.95, 0]}>
        <boxGeometry args={[length, 0.06, 0.06]} />
        <meshStandardMaterial color={PALETTE.darkMetal} metalness={0.4} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.12, 0]}>
        <boxGeometry args={[length, 0.05, 0.05]} />
        <meshStandardMaterial color={PALETTE.darkMetal} metalness={0.4} roughness={0.5} />
      </mesh>
      {/* Jeruji Vertikal */}
      {Array.from({ length: barCount }, (_, i) => {
        const offsetX = -length / 2 + 0.18 + (i * (length - 0.36)) / (barCount - 1)
        return (
          <mesh key={i} position={[offsetX, 0.53, 0]}>
            <boxGeometry args={[0.035, 0.84, 0.035]} />
            <meshStandardMaterial color={PALETTE.darkMetal} metalness={0.4} roughness={0.5} />
          </mesh>
        )
      })}
    </group>
  )
}

/** Jendela & Pintu Kelas (Tampak Koridor) */
function ClassroomFacadeBay({ x, y, z, openDoor = false }) {
  return (
    <group position={[x, y, z]}>
      {/* Jendela Ganda */}
      <group position={[-1.1, 1.55, 0]}>
        <mesh>
          <boxGeometry args={[1.8, 1.35, 0.14]} />
          <meshStandardMaterial color={PALETTE.white} />
        </mesh>
        <mesh position={[-0.42, 0, 0.02]}>
          <boxGeometry args={[0.72, 1.1, 0.16]} />
          <meshStandardMaterial color={PALETTE.glass} roughness={0.15} metalness={0.2} />
        </mesh>
        <mesh position={[0.42, 0, 0.02]}>
          <boxGeometry args={[0.72, 1.1, 0.16]} />
          <meshStandardMaterial color={PALETTE.glass} roughness={0.15} metalness={0.2} />
        </mesh>
      </group>

      {/* Pintu (Terbuka di Lantai 1 agar bisa masuk) */}
      {!openDoor ? (
        <group position={[1.2, 1.15, 0]}>
          <mesh>
            <boxGeometry args={[1.05, 2.3, 0.16]} />
            <meshStandardMaterial color={PALETTE.white} />
          </mesh>
          <mesh position={[0, -0.05, 0.02]}>
            <boxGeometry args={[0.85, 2.05, 0.18]} />
            <meshStandardMaterial color="#e2e8f0" />
          </mesh>
        </group>
      ) : (
        /* Kusen Pintu Terbuka */
        <group position={[1.2, 1.15, 0]}>
          <mesh position={[-0.55, 0, 0]}>
            <boxGeometry args={[0.12, 2.35, 0.2]} />
            <meshStandardMaterial color={PALETTE.white} />
          </mesh>
          <mesh position={[0.55, 0, 0]}>
            <boxGeometry args={[0.12, 2.35, 0.2]} />
            <meshStandardMaterial color={PALETTE.white} />
          </mesh>
          <mesh position={[0, 1.15, 0]}>
            <boxGeometry args={[1.22, 0.15, 0.2]} />
            <meshStandardMaterial color={PALETTE.white} />
          </mesh>
        </group>
      )}
    </group>
  )
}

/** Perabot Dalam Ruang Kelas (Meja, Kursi, Papan Tulis) */
function ClassroomInterior({ centerX, zCenter, isTahfidz = false }) {
  return (
    <group position={[centerX, 0, zCenter]}>
      {/* Lantai Keramik Kelas */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.02, 0]} receiveShadow>
        <planeGeometry args={[9.2, 5.8]} />
        <meshStandardMaterial color={isTahfidz ? '#bbf7d0' : '#f8fafc'} roughness={0.5} />
      </mesh>

      {/* Papan Tulis Hijau di Dinding Belakang */}
      <mesh position={[0, 1.75, -2.75]}>
        <boxGeometry args={[3.8, 1.4, 0.08]} />
        <meshStandardMaterial color="#14532d" roughness={0.6} />
      </mesh>
      <mesh position={[0, 1.75, -2.78]}>
        <boxGeometry args={[4.0, 1.56, 0.06]} />
        <meshStandardMaterial color={PALETTE.wood} />
      </mesh>

      {isTahfidz ? (
        /* Sajadah / Karpet & Rak Al-Qur'an di Ruang Tahfidz */
        <>
          {[-2.2, 0, 2.2].map((rx) => (
            <mesh key={rx} position={[rx, 0.04, 0.2]}>
              <boxGeometry args={[1.5, 0.03, 2.6]} />
              <meshStandardMaterial color="#059669" roughness={0.9} />
            </mesh>
          ))}
          <mesh position={[3.6, 0.9, -2.3]} castShadow>
            <boxGeometry args={[1.2, 1.8, 0.5]} />
            <meshStandardMaterial color={PALETTE.wood} />
          </mesh>
        </>
      ) : (
        /* Meja & Kursi Siswi (2 baris x 2 kolom) */
        [-2.0, 1.6].map((dx) =>
          [-0.6, 1.1].map((dz) => (
            <group key={`${dx}-${dz}`} position={[dx, 0, dz]}>
              {/* Meja */}
              <mesh position={[0, 0.72, 0]} castShadow>
                <boxGeometry args={[1.2, 0.08, 0.65]} />
                <meshStandardMaterial color="#d97706" roughness={0.6} />
              </mesh>
              <mesh position={[-0.5, 0.36, 0]}>
                <boxGeometry args={[0.06, 0.72, 0.55]} />
                <meshStandardMaterial color="#475569" />
              </mesh>
              <mesh position={[0.5, 0.36, 0]}>
                <boxGeometry args={[0.06, 0.72, 0.55]} />
                <meshStandardMaterial color="#475569" />
              </mesh>
              {/* Kursi */}
              <mesh position={[0, 0.44, 0.55]} castShadow>
                <boxGeometry args={[0.55, 0.07, 0.45]} />
                <meshStandardMaterial color="#b45309" />
              </mesh>
              <mesh position={[0, 0.74, 0.75]} castShadow>
                <boxGeometry args={[0.55, 0.55, 0.06]} />
                <meshStandardMaterial color="#b45309" />
              </mesh>
            </group>
          )),
        )
      )}
    </group>
  )
}

/**
 * Dunia 3D Eksplorasi Kampus Putri SMAIT Al Hanif Cilegon:
 * - Gedung L-Shape 3 Lantai (Peach, Biru Royal, Hijau Lime, Terakota, Pagar Hitam, Tanaman Pot, AC, Kanopi).
 * - Lantai 1 koridor & 3 ruangan terbuka yang dapat dimasuki langsung.
 * - Bebas laser & bebas makhluk bernyawa.
 * - Mendukung Multiplayer & 6 Misi Adab interaktif.
 */
export default function AlHanifPutriCampus() {
  const collectedMissions = useGameStore((s) => s.collectedMissions)
  const elapsedRef = useRef(0)
  const lastPushRef = useRef(-1)
  const orbRefs = useRef({})

  const yayasanSignTex = useMemo(
    () =>
      createSignTexture(
        'YAYASAN AL HANIF',
        'KOTA CILEGON\nKampus Putri',
        '#ffffff',
        '#be185d',
        '#831843',
      ),
    [],
  )
  const smaitSignTex = useMemo(
    () =>
      createSignTexture(
        'SMAIT PUTRI AL HANIF',
        'Sekolah Islam Terpadu\nBerakhlak Mulia',
        '#e0f2fe',
        '#0284c7',
        '#0c4a6e',
      ),
    [],
  )
  const misiSignTex = useMemo(
    () =>
      createSignTexture(
        'MISI SEKOLAH',
        'Membentuk Generasi\nSHOLEHAH & Berprestasi',
        '#ffffff',
        '#15803d',
        '#14532d',
      ),
    [],
  )
  const sholehahTex = useMemo(() => createSholehahBoardTexture(), [])

  useEffect(() => {
    elapsedRef.current = 0
    lastPushRef.current = -1
    return () => {
      yayasanSignTex.dispose()
      smaitSignTex.dispose()
      misiSignTex.dispose()
      sholehahTex.dispose()
    }
  }, [yayasanSignTex, smaitSignTex, misiSignTex, sholehahTex])

  useFrame((state, rawDelta) => {
    const store = useGameStore.getState()
    if (store.phase !== 'playing') return

    const dt = Math.min(rawDelta, 0.05)
    elapsedRef.current += dt

    const tick = Math.floor(elapsedRef.current * 5)
    if (tick !== lastPushRef.current) {
      lastPushRef.current = tick
      store.setClock(elapsedRef.current, store.collectedMissions.length / AL_HANIF_MISSIONS.length)
    }

    // Animasi rotasi orb misi & deteksi pemain mendekat
    const t = state.clock.elapsedTime
    for (const mission of AL_HANIF_MISSIONS) {
      if (store.collectedMissions.includes(mission.id)) continue

      const mesh = orbRefs.current[mission.id]
      if (mesh) {
        mesh.rotation.y = t * 1.4
        mesh.position.y = 1.25 + Math.sin(t * 2.5 + mission.x) * 0.14
      }

      const dist = Math.hypot((player?.x ?? 0) - mission.x, (player?.z ?? 0) - mission.z)
      if (dist < 2.1) {
        store.openAlHanifMission(mission.id)
        break
      }
    }
  })

  // Posisi pilar biru utama sayap kanan
  const bluePillarXs = [-11.5, -1.5, 8.5, 19.2]
  // Posisi pilar kuning-hijau sekunder
  const limePillarXs = [-6.5, 3.5, 13.8]

  return (
    <group>
      {/* 1. LANTAI HALAMAN & TAMAN KAMPUS */}
      <mesh rotation-x={-Math.PI / 2} position={[2, 0, 4]} receiveShadow>
        <planeGeometry args={[52, 52]} />
        <meshStandardMaterial color={PALETTE.floorTile} roughness={0.85} />
      </mesh>
      {/* Halaman Paving Abu Terang di Tengah */}
      <mesh rotation-x={-Math.PI / 2} position={[3, 0.01, 5]} receiveShadow>
        <planeGeometry args={[30, 22]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.8} />
      </mesh>
      {/* Koridor Lantai 1 (Sepanjang depan kelas) */}
      <mesh rotation-x={-Math.PI / 2} position={[4, 0.02, -5.2]} receiveShadow>
        <planeGeometry args={[32, 3.2]} />
        <meshStandardMaterial color={PALETTE.corridorTile} roughness={0.6} />
      </mesh>

      {/* 2. SAYAP KANAN UTAMA (3 LANTAI, x: -12..20, z: -4..-13) */}
      <group>
        {/* Dinding Belakang Gedung */}
        <mesh position={[4, 5.6, -12.8]} castShadow receiveShadow>
          <boxGeometry args={[32, 11.2, 0.4]} />
          <meshStandardMaterial color={PALETTE.peach} roughness={0.7} />
        </mesh>
        {/* Dinding Samping Kanan */}
        <mesh position={[19.8, 5.6, -8.4]} castShadow receiveShadow>
          <boxGeometry args={[0.4, 11.2, 9]} />
          <meshStandardMaterial color={PALETTE.peach} roughness={0.7} />
        </mesh>
        {/* Atap Utama */}
        <mesh position={[4, 11.35, -8.4]} castShadow>
          <boxGeometry args={[32.6, 0.4, 9.4]} />
          <meshStandardMaterial color={PALETTE.peachDark} roughness={0.7} />
        </mesh>

        {/* Dinding Sekat Antar Ruangan Lantai 1 (Dengan Pintu Terbuka di Koridor z=-6.5) */}
        {/* Sekat antara Ruang A & B (x = -2) */}
        <mesh position={[-2, 1.8, -9.6]} castShadow>
          <boxGeometry args={[0.25, 3.6, 6.2]} />
          <meshStandardMaterial color={PALETTE.peach} />
        </mesh>
        {/* Sekat antara Ruang B & Tahfidz (x = 8) */}
        <mesh position={[8, 1.8, -9.6]} castShadow>
          <boxGeometry args={[0.25, 3.6, 6.2]} />
          <meshStandardMaterial color={PALETTE.peach} />
        </mesh>

        {/* Dinding Depan Kelas Lantai 1 (z = -6.5) dengan Celah Pintu Lebar (x = -6.5, x = 3.0, x = 13.5) */}
        {/* Segmen dinding antara pintu */}
        {[
          [-10.2, 3.4],
          [-2.0, 5.0],
          [8.0, 5.2],
          [17.6, 4.2],
        ].map(([wx, wLen], i) => (
          <mesh key={i} position={[wx, 1.8, -6.5]} castShadow receiveShadow>
            <boxGeometry args={[wLen, 3.6, 0.28]} />
            <meshStandardMaterial color={PALETTE.peach} roughness={0.7} />
          </mesh>
        ))}

        {/* Dinding Depan Kelas Lantai 2 & 3 (z = -6.5) */}
        <mesh position={[4, 7.2, -6.5]} castShadow receiveShadow>
          <boxGeometry args={[31.8, 7.2, 0.28]} />
          <meshStandardMaterial color={PALETTE.peach} roughness={0.7} />
        </mesh>

        {/* Fasad Jendela & Pintu per Lantai (3 Bay) */}
        {[-6.5, 3.2, 13.5].map((bx) => (
          <group key={bx}>
            <ClassroomFacadeBay x={bx} y={0} z={-6.36} openDoor={true} />
            <ClassroomFacadeBay x={bx} y={3.6} z={-6.36} />
            <ClassroomFacadeBay x={bx} y={7.2} z={-6.36} />
          </group>
        ))}

        {/* Interior 3 Ruangan Lantai 1 yang Bisa Dimasuki */}
        <ClassroomInterior centerX={-6.8} zCenter={-9.6} />
        <ClassroomInterior centerX={3.0} zCenter={-9.6} />
        <ClassroomInterior centerX={13.8} zCenter={-9.6} isTahfidz={true} />

        {/* Balkon Lantai 2 & Lantai 3 (z = -4.0 s/d -6.5) + Lis Terakota + Pagar Hitam */}
        {[3.6, 7.2].map((floorY, fIdx) => (
          <group key={fIdx} position={[0, floorY, 0]}>
            {/* Lantai/Langit-langit Balkon Putih */}
            <mesh position={[4, 0.08, -5.2]} castShadow receiveShadow>
              <boxGeometry args={[32, 0.22, 2.7]} />
              <meshStandardMaterial color={PALETTE.white} />
            </mesh>
            {/* Lis Terakota Merah-Oranye di Tepi Balkon */}
            <mesh position={[4, 0.08, -3.82]}>
              <boxGeometry args={[32, 0.3, 0.14]} />
              <meshStandardMaterial color={PALETTE.terracotta} roughness={0.6} />
            </mesh>
            {/* Pagar Besi Hitam Memanjang */}
            <BalconyRailing length={31.2} position={[4, 0.22, -3.9]} />

            {/* Unit AC & Tanaman Pot di Balkon */}
            {[-9.2, -3.8, 0.8, 6.2, 11.2, 16.5].map((ax) => (
              <BalconyAC key={ax} position={[ax, 2.45, -6.18]} />
            ))}
            {[-8.0, -4.5, 1.5, 5.5, 11.8, 17.2].map((px) => (
              <PottedPlant key={px} position={[px, 0.2, -4.25]} scale={0.85} />
            ))}
          </group>
        ))}

        {/* Pilar Utama Biru Royal (Twin-Grooved) */}
        {bluePillarXs.map((px) => (
          <group key={px} position={[px, 5.75, -3.85]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.95, 11.5, 0.65]} />
              <meshStandardMaterial color={PALETTE.blue} roughness={0.5} />
            </mesh>
            {/* Alur tengah khas pilar biru Al Hanif */}
            <mesh position={[0, 0, 0.33]}>
              <boxGeometry args={[0.14, 11.4, 0.04]} />
              <meshStandardMaterial color={PALETTE.blueDark} />
            </mesh>
          </group>
        ))}

        {/* Pilar Sekunder Kuning-Hijau Lime */}
        {limePillarXs.map((px) => (
          <mesh key={px} position={[px, 5.5, -3.95]} castShadow>
            <boxGeometry args={[0.45, 11.0, 0.35]} />
            <meshStandardMaterial color={PALETTE.lime} roughness={0.5} />
          </mesh>
        ))}

        {/* Kanopi Koridor Lantai 1 (z = -1.6 s/d -3.8) + Bendera Merah Putih Kecil */}
        <group position={[4, 3.05, -2.7]}>
          <mesh rotation-x={0.18} castShadow>
            <boxGeometry args={[31.4, 0.08, 2.4]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.3} roughness={0.4} transparent opacity={0.88} />
          </mesh>
          {/* Tiang penyangga kanopi */}
          {[-10, -3, 4, 11, 18].map((kx) => (
            <mesh key={kx} position={[kx - 4, -1.55, 1.05]}>
              <cylinderGeometry args={[0.05, 0.05, 3.0, 8]} />
              <meshStandardMaterial color="#475569" metalness={0.5} />
            </mesh>
          ))}
          {/* Hiasan lis merah-putih di tepi kanopi */}
          <mesh position={[0, -0.22, 1.15]}>
            <boxGeometry args={[31.2, 0.14, 0.04]} />
            <meshStandardMaterial color="#dc2626" />
          </mesh>
        </group>
      </group>

      {/* 3. SAYAP KIRI KAMPUS (3 LANTAI, x: -18..-12, z: -4..14) */}
      <group>
        <mesh position={[-15, 5.6, 5]} castShadow receiveShadow>
          <boxGeometry args={[6, 11.2, 18]} />
          <meshStandardMaterial color={PALETTE.peach} roughness={0.7} />
        </mesh>
        {/* Lis Kuning-Hijau Lime Sayap Kiri */}
        <mesh position={[-11.95, 5.6, 13.8]} castShadow>
          <boxGeometry args={[0.45, 11.2, 0.5]} />
          <meshStandardMaterial color={PALETTE.lime} />
        </mesh>
        <mesh position={[-11.95, 3.6, 5]}>
          <boxGeometry args={[0.2, 0.35, 18]} />
          <meshStandardMaterial color={PALETTE.lime} />
        </mesh>
        <mesh position={[-11.95, 7.2, 5]}>
          <boxGeometry args={[0.2, 0.35, 18]} />
          <meshStandardMaterial color={PALETTE.lime} />
        </mesh>
        {/* Pagar Balkon Sayap Kiri */}
        <BalconyRailing length={7.5} position={[-11.9, 3.8, 0]} rotationY={Math.PI / 2} />
        <BalconyRailing length={7.5} position={[-11.9, 7.4, 0]} rotationY={Math.PI / 2} />

        {/* Papan Nama "YAYASAN AL HANIF KOTA CILEGON" */}
        <mesh position={[-11.88, 6.2, 10.5]} rotation-y={Math.PI / 2}>
          <planeGeometry args={[5.2, 2.4]} />
          <meshStandardMaterial map={yayasanSignTex} />
        </mesh>

        {/* Banner "SMAIT PUTRI AL HANIF" di Lantai 1 Sayap Kiri */}
        <mesh position={[-11.88, 1.9, 10.5]} rotation-y={Math.PI / 2}>
          <planeGeometry args={[4.8, 2.4]} />
          <meshStandardMaterial map={smaitSignTex} />
        </mesh>
      </group>

      {/* 4. PAPAN MISI & PAPAN BUDAYA MUTU SHOLEHAH DI HALAMAN */}
      {/* Papan MISI di Dinding Koridor */}
      <mesh position={[-2.0, 1.85, -6.32]}>
        <planeGeometry args={[1.6, 1.3]} />
        <meshStandardMaterial map={misiSignTex} />
      </mesh>

      {/* Papan Berdiri BUDAYA MUTU SHOLEHAH di Halaman Depan */}
      <group position={[6.5, 0, 2.8]} rotation-y={-0.35}>
        <mesh position={[-0.9, 1.1, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 2.2, 8]} />
          <meshStandardMaterial color="#1e3a8a" />
        </mesh>
        <mesh position={[0.9, 1.1, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 2.2, 8]} />
          <meshStandardMaterial color="#1e3a8a" />
        </mesh>
        <mesh position={[0, 1.45, 0]} castShadow>
          <boxGeometry args={[2.0, 2.4, 0.1]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
        <mesh position={[0, 1.45, 0.06]}>
          <planeGeometry args={[1.9, 2.3]} />
          <meshStandardMaterial map={sholehahTex} />
        </mesh>
      </group>

      {/* 5. TAMAN HIJAU HALAMAN DEPAN (Bebas Makhluk Bernyawa) */}
      {[
        [-9.5, 1.2],
        [-7.5, 1.5],
        [9.5, 1.4],
        [12.5, 1.5],
        [15.5, 1.2],
        [17.5, 4.5],
      ].map(([tx, tz], i) => (
        <group key={i} position={[tx, 0, tz]}>
          <PottedPlant position={[0, 0, 0]} scale={1.35} />
        </group>
      ))}

      {/* Pohon Palem Halaman */}
      {[-9.5, 15.8].map((px) => (
        <group key={px} position={[px, 0, 7.5]}>
          <mesh position={[0, 1.8, 0]} castShadow>
            <cylinderGeometry args={[0.14, 0.22, 3.6, 10]} />
            <meshStandardMaterial color="#78350f" roughness={0.9} />
          </mesh>
          <mesh position={[0, 3.7, 0]} castShadow>
            <dodecahedronGeometry args={[1.15, 0]} />
            <meshStandardMaterial color="#16a34a" roughness={0.75} />
          </mesh>
          <mesh position={[0.6, 3.4, 0.4]} castShadow>
            <dodecahedronGeometry args={[0.75, 0]} />
            <meshStandardMaterial color="#22c55e" roughness={0.75} />
          </mesh>
          <mesh position={[-0.6, 3.4, -0.3]} castShadow>
            <dodecahedronGeometry args={[0.75, 0]} />
            <meshStandardMaterial color="#15803d" roughness={0.75} />
          </mesh>
        </group>
      ))}

      {/* 6. 6 ORB MISI ADAB EKSPLORASI (TANPA LASER!) */}
      {AL_HANIF_MISSIONS.map((mission) => {
        const done = collectedMissions.includes(mission.id)
        if (done) return null

        return (
          <group
            key={mission.id}
            position={[mission.x, 1.25, mission.z]}
            ref={(el) => (orbRefs.current[mission.id] = el)}
          >
            <Billboard>
              <MissionBadge3D title={mission.title} zone={mission.zone} />
            </Billboard>
            <mesh castShadow>
              <octahedronGeometry args={[0.45, 0]} />
              <meshStandardMaterial
                color="#10b981"
                emissive="#059669"
                emissiveIntensity={0.6}
                roughness={0.2}
                metalness={0.2}
              />
            </mesh>
            <mesh rotation-x={Math.PI / 2}>
              <torusGeometry args={[0.72, 0.05, 12, 32]} />
              <meshBasicMaterial color="#fbbf24" />
            </mesh>
          </group>
        )
      })}
    </group>
  )
}
