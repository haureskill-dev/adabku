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

/** Membuat CanvasTexture papan nama / tulisan gedung dengan auto-fit lebar + opsi logo kiri/kanan */
function createSignTexture(
  title,
  subtitle,
  bg = '#ffffff',
  accent = '#be185d',
  textColor = '#0f172a',
  leftLogoSrc = null,
  rightLogoSrc = null,
) {
  const canvas = document.createElement('canvas')
  canvas.width = 640
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (!ctx) return new THREE.Texture()

  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 640, 256)

  ctx.strokeStyle = accent
  ctx.lineWidth = 14
  ctx.strokeRect(10, 10, 620, 236)

  ctx.fillStyle = accent
  ctx.fillRect(24, 24, 592, 56)

  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 26px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(title, 320, 52, 430)

  ctx.fillStyle = textColor
  const lines = subtitle.split('\n')
  const fontSize = lines.length > 2 ? 24 : 28
  ctx.font = `bold ${fontSize}px sans-serif`
  lines.forEach((line, i) => {
    const startY = lines.length > 2 ? 116 : 132
    ctx.fillText(line, 320, startY + i * 40, 570)
  })

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace

  if (typeof Image !== 'undefined') {
    if (leftLogoSrc) {
      const imgL = new Image()
      imgL.src = leftLogoSrc
      imgL.onload = () => {
        ctx.drawImage(imgL, 26, 20, 62, 62)
        tex.needsUpdate = true
      }
    }
    if (rightLogoSrc) {
      const imgR = new Image()
      imgR.src = rightLogoSrc
      imgR.onload = () => {
        ctx.drawImage(imgR, 552, 20, 62, 62)
        tex.needsUpdate = true
      }
    }
  }

  return tex
}

/** Papan Budaya Mutu SHOLIHAH SMAIT Putri Al Hanif (Sesuai Asli) */
function createSholihahBoardTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 660
  const ctx = canvas.getContext('2d')
  if (!ctx) return new THREE.Texture()

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, 512, 660)
  ctx.strokeStyle = '#1e3a8a'
  ctx.lineWidth = 12
  ctx.strokeRect(8, 8, 496, 644)

  ctx.fillStyle = '#1e3a8a'
  ctx.font = 'bold 22px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('BUDAYA MUTU', 256, 44)
  ctx.fillStyle = '#0f172a'
  ctx.font = 'bold 28px sans-serif'
  ctx.fillText('SMAIT PUTRI AL HANIF', 256, 80)

  const items = [
    ['S', 'Senantiasa Berzikir', '#be185d'],
    ['H', 'Hati Ikhlas', '#16a34a'],
    ['O', 'Optimis Sukses', '#2563eb'],
    ['L', 'Lurus Aqidah', '#ea580c'],
    ['I', 'Istiqomah Belajar', '#0284c7'],
    ['H', 'Hafal Qur\'an', '#db2777'],
    ['A', 'Akhlak Mulia', '#0d9488'],
    ['H', 'Hargai Waktu', '#b91c1c'],
  ]

  items.forEach(([letter, label, color], idx) => {
    const y = 112 + idx * 65
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.roundRect(32, y, 448, 50, 25)
    ctx.fill()

    // Lingkaran huruf di kiri seperti papan asli
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(60, y + 25, 19, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = color
    ctx.font = 'bold 24px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(letter, 60, y + 26)

    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 25px sans-serif'
    ctx.textAlign = 'left'
    ctx.fillText(label, 94, y + 26)
  })

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace

  // Tambahkan logo sekolah kecil di pojok kanan atas papan Budaya Mutu
  if (typeof Image !== 'undefined') {
    const img = new Image()
    img.src = '/logo-alhanif.png'
    img.onload = () => {
      ctx.drawImage(img, 424, 18, 66, 66)
      tex.needsUpdate = true
    }
  }

  return tex
}

/** Label 3D Misi Eksplorasi di Atas Orb (ASCII bersih tanpa karakter rusak) */
function MissionBadge3D({ title, zone }) {
  const tex = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 128
    const ctx = canvas.getContext('2d')
    if (!ctx) return new THREE.Texture()

    ctx.clearRect(0, 0, 512, 128)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)'
    ctx.beginPath()
    ctx.roundRect(10, 10, 492, 108, 28)
    ctx.fill()

    ctx.lineWidth = 5
    ctx.strokeStyle = '#10b981'
    ctx.stroke()

    ctx.fillStyle = '#34d399'
    ctx.font = 'bold 20px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(`[ ${zone} ]`, 256, 44, 460)

    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 23px sans-serif'
    ctx.fillText(title.slice(0, 34), 256, 86, 460)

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

/** Unit Outdoor AC di Atas Kanopi Kecil / Lis Balkon */
function BalconyAC({ position }) {
  return (
    <group position={position}>
      {/* Dudukan Kanopi Kecil / Bracket AC */}
      <mesh position={[0, -0.28, -0.05]}>
        <boxGeometry args={[0.92, 0.08, 0.5]} />
        <meshStandardMaterial color={PALETTE.terracotta} roughness={0.6} />
      </mesh>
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

/** Jam Digital LED Merah di Depan Gedung SMAIT Al Hanif (Bergantian "Selamat Datang" & Jam Real-Time Berkedip) */
function RedDigitalClock({ position = [3.5, 3.3, -3.72] }) {
  const { canvas, ctx, tex } = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 768
    c.height = 160
    const context = c.getContext('2d')
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    return { canvas: c, ctx: context, tex: t }
  }, [])

  const lastDrawRef = useRef(-1)

  useEffect(() => () => tex.dispose(), [tex])

  useFrame((state) => {
    if (!ctx) return
    // Update setiap 0.5 detik agar titik dua (:) berkedip dan teks berganti mulus
    const halfSec = Math.floor(state.clock.elapsedTime * 2)
    if (halfSec === lastDrawRef.current) return
    lastDrawRef.current = halfSec

    const showClock = Math.floor(state.clock.elapsedTime / 3.5) % 2 === 1
    const blinkOn = halfSec % 2 === 0

    ctx.fillStyle = '#09090b'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // Bingkai LED tipis
    ctx.strokeStyle = '#7f1d1d'
    ctx.lineWidth = 6
    ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8)

    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'

    if (!showClock) {
      ctx.shadowColor = '#ef4444'
      ctx.shadowBlur = 16
      ctx.fillStyle = '#ff2a2a'
      ctx.font = 'bold 34px monospace'
      ctx.fillText('SELAMAT DATANG DI', canvas.width / 2, 54)
      ctx.font = 'bold 44px monospace'
      ctx.fillText('SMAIT AL HANIF', canvas.width / 2, 108)
    } else {
      const now = new Date()
      const hh = String(now.getHours()).padStart(2, '0')
      const mm = String(now.getMinutes()).padStart(2, '0')
      const ss = String(now.getSeconds()).padStart(2, '0')
      const sep = blinkOn ? ':' : ' '

      ctx.shadowColor = '#ef4444'
      ctx.shadowBlur = 18
      ctx.fillStyle = '#ff2a2a'
      ctx.font = 'bold 74px monospace'
      ctx.fillText(`${hh}${sep}${mm}${sep}${ss}`, canvas.width / 2, 74)
      ctx.font = 'bold 20px monospace'
      ctx.fillStyle = '#fca5a5'
      ctx.fillText('WIB - SMAIT PUTRI AL HANIF CILEGON', canvas.width / 2, 132)
    }

    tex.needsUpdate = true
  })

  return (
    <group position={position}>
      <mesh castShadow>
        <boxGeometry args={[4.4, 0.96, 0.16]} />
        <meshStandardMaterial color="#18181b" roughness={0.5} metalness={0.4} />
      </mesh>
      <mesh position={[0, 0, 0.09]}>
        <planeGeometry args={[4.2, 0.84]} />
        <meshBasicMaterial map={tex} />
      </mesh>
    </group>
  )
}

/** Tangga Pojokan Gedung SMA 3 Tingkat (Lt 1 -> Lt 2 -> Lt 3 -> Rooftop) + Atap Penutup Tangga Rooftop */
function CornerStaircase({ position, mirrorX = false }) {
  const dir = mirrorX ? -1 : 1
  const flights = [
    { startX: 0, startY: 0, height: 3.6, z: 1.2, sign: -dir },
    { startX: -dir * 3.0, startY: 3.6, height: 3.6, z: 0.0, sign: dir },
    { startX: 0, startY: 7.2, height: 4.35, z: -1.2, sign: -dir },
  ]

  return (
    <group position={position}>
      {flights.map((f, fIdx) => {
        const steps = 10
        const dx = (f.sign * 3.0) / steps
        const dy = f.height / steps
        return (
          <group key={fIdx}>
            {Array.from({ length: steps }, (_, i) => (
              <group
                key={i}
                position={[f.startX + dx * (i + 0.5), f.startY + dy * (i + 0.5), f.z]}
              >
                <mesh castShadow receiveShadow>
                  <boxGeometry args={[Math.abs(dx) + 0.04, dy, 0.92]} />
                  <meshStandardMaterial color="#94a3b8" roughness={0.7} />
                </mesh>
                <mesh position={[0, dy / 2 + 0.005, 0.28]} rotation-x={-Math.PI / 2}>
                  <planeGeometry args={[0.14, 0.14]} />
                  <meshBasicMaterial color="#16a34a" />
                </mesh>
                <mesh position={[0, dy / 2 + 0.005, -0.28]} rotation-x={-Math.PI / 2}>
                  <planeGeometry args={[0.14, 0.14]} />
                  <meshBasicMaterial color="#dc2626" />
                </mesh>
              </group>
            ))}
          </group>
        )
      })}

      {/* Atap Penutup Tangga di Rooftop (y = 14.1) */}
      <group position={[-dir * 1.5, 11.55, -0.6]}>
        <mesh position={[0, 2.5, 0]} castShadow>
          <boxGeometry args={[3.6, 0.18, 3.6]} />
          <meshStandardMaterial color={PALETTE.peachDark} />
        </mesh>
        {[
          [-1.6, -1.6],
          [1.6, -1.6],
          [-1.6, 1.6],
          [1.6, 1.6],
        ].map(([px, pz], i) => (
          <mesh key={i} position={[px, 1.25, pz]}>
            <boxGeometry args={[0.18, 2.5, 0.18]} />
            <meshStandardMaterial color={PALETTE.blue} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

/** Area Parkir Motor Siswa di Belakang Sekolah (Tanpa Makhluk Bernyawa) */
function StudentMotoParking({ position = [15, 0, -18.5] }) {
  return (
    <group position={position}>
      {/* Lantai Semen Parkiran */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.02, 0]} receiveShadow>
        <planeGeometry args={[9.5, 5.2]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.9} />
      </mesh>
      {/* Kanopi Parkir Motor */}
      <mesh position={[0, 2.55, 0]} castShadow>
        <boxGeometry args={[9.6, 0.12, 5.4]} />
        <meshStandardMaterial color="#1e40af" roughness={0.5} />
      </mesh>
      {[
        [-4.5, -2.3],
        [4.5, -2.3],
        [-4.5, 2.3],
        [4.5, 2.3],
      ].map(([px, pz], i) => (
        <mesh key={i} position={[px, 1.25, pz]}>
          <cylinderGeometry args={[0.06, 0.06, 2.5, 8]} />
          <meshStandardMaterial color="#334155" />
        </mesh>
      ))}
      {/* Deretan Motor Siswi Sederhana */}
      {[-3.2, -1.6, 0, 1.6, 3.2].map((mx, idx) => (
        <group key={mx} position={[mx, 0, 0.2]}>
          <mesh position={[0, 0.3, 0.45]} rotation-z={Math.PI / 2}>
            <cylinderGeometry args={[0.26, 0.26, 0.12, 12]} />
            <meshStandardMaterial color="#0f172a" />
          </mesh>
          <mesh position={[0, 0.3, -0.45]} rotation-z={Math.PI / 2}>
            <cylinderGeometry args={[0.26, 0.26, 0.12, 12]} />
            <meshStandardMaterial color="#0f172a" />
          </mesh>
          <mesh position={[0, 0.65, 0]} castShadow>
            <boxGeometry args={[0.32, 0.35, 1.2]} />
            <meshStandardMaterial color={idx % 2 === 0 ? '#0284c7' : '#e11d48'} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.95, 0.42]}>
            <boxGeometry args={[0.55, 0.08, 0.1]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/** Saung Kayu / Bambu di Sisi Kiri Halaman */
function WoodenSaung({ position }) {
  return (
    <group position={position}>
      {/* Lantai Kayu */}
      <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.6, 0.4, 2.6]} />
        <meshStandardMaterial color="#92400e" roughness={0.85} />
      </mesh>
      {/* 4 Tiang Bambu */}
      {[
        [-1.1, -1.1],
        [1.1, -1.1],
        [-1.1, 1.1],
        [1.1, 1.1],
      ].map(([tx, tz], i) => (
        <mesh key={i} position={[tx, 1.25, tz]} castShadow>
          <cylinderGeometry args={[0.07, 0.08, 2.1, 8]} />
          <meshStandardMaterial color="#78350f" />
        </mesh>
      ))}
      {/* Atap Limas Saung */}
      <mesh position={[0, 2.65, 0]} rotation-y={Math.PI / 4} castShadow>
        <coneGeometry args={[2.2, 1.1, 4]} />
        <meshStandardMaterial color="#713f12" roughness={0.95} />
      </mesh>
    </group>
  )
}

/** Papan Label Ruangan di Sayap Kanan (Kantor Guru, BK, Toilet, TU, Kepsek, Lajnah) */
function RoomLabelSign({ label, position, rotationY = -Math.PI / 2 }) {
  const tex = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 384
    c.height = 96
    const ctx = c.getContext('2d')
    if (!ctx) return new THREE.Texture()
    ctx.fillStyle = '#1e3a8a'
    ctx.fillRect(0, 0, 384, 96)
    ctx.strokeStyle = '#fbbf24'
    ctx.lineWidth = 6
    ctx.strokeRect(4, 4, 376, 88)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 30px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(label, 192, 48, 356)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [label])

  useEffect(() => () => tex.dispose(), [tex])

  return (
    <mesh position={position} rotation-y={rotationY}>
      <planeGeometry args={[1.6, 0.42]} />
      <meshBasicMaterial map={tex} />
    </mesh>
  )
}

/** Papan Tinggi Vertikal TUJUAN & MISI SMAIT Putri Al Hanif (Sesuai Foto Asli) */
function createTallBoardTexture(heading, points) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 896
  const ctx = canvas.getContext('2d')
  if (!ctx) return new THREE.Texture()

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, 512, 896)

  // Header Merah-Pink atas
  ctx.fillStyle = '#db2777'
  ctx.fillRect(0, 0, 512, 118)
  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 26px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('SMAIT PUTRI AL-HANIF', 292, 46, 360)
  ctx.font = 'bold 20px sans-serif'
  ctx.fillText('Akreditasi B', 292, 82)

  // Judul Besar TUJUAN / MISI
  ctx.fillStyle = '#0f172a'
  ctx.font = 'bold 62px sans-serif'
  ctx.fillText(heading, 256, 200)

  const rowH = points.length <= 3 ? 185 : 102
  const fontSize = points.length <= 3 ? 22 : 18
  points.forEach((text, idx) => {
    const y = 265 + idx * rowH
    ctx.fillStyle = '#db2777'
    ctx.fillRect(24, y, 64, 42)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 24px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(`${idx + 1}.`, 56, y + 29)

    ctx.fillStyle = '#1e293b'
    ctx.font = `bold ${fontSize}px sans-serif`
    ctx.textAlign = 'left'
    const words = text.split(' ')
    let line = ''
    let lineY = y + 22
    for (const w of words) {
      const test = line ? `${line} ${w}` : w
      if (ctx.measureText(test).width > 382) {
        ctx.fillText(line, 104, lineY)
        line = w
        lineY += fontSize + 7
      } else {
        line = test
      }
    }
    if (line) ctx.fillText(line, 104, lineY)
  })

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  if (typeof Image !== 'undefined') {
    const img = new Image()
    img.src = '/logo-alhanif.png'
    img.onload = () => {
      ctx.drawImage(img, 24, 18, 76, 76)
      tex.needsUpdate = true
    }
  }
  return tex
}

/** Lab Tata Busana (x: -9.2 .. -1.0) & Lab Tata Boga di Samping Kanannya (x: -1.0 .. 3.8) */
function LabTataBusanaAndBoga() {
  return (
    <group>
      {/* Lantai Keramik Tabus & Boga */}
      <mesh rotation-x={-Math.PI / 2} position={[-2.7, 0.02, -9.6]} receiveShadow>
        <planeGeometry args={[13.0, 5.8]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.5} />
      </mesh>
      {/* Dinding Sekat antara Lab Tata Busana & Lab Tata Boga di x = -1.0 */}
      <mesh position={[-1.0, 1.8, -9.6]} castShadow>
        <boxGeometry args={[0.24, 3.6, 6.2]} />
        <meshStandardMaterial color={PALETTE.peach} />
      </mesh>

      {/* LAB TATA BUSANA (x: -8.8 .. -1.4): Meja Mesin Jahit + Manekin Torso Polos */}
      {[-7.2, -4.6, -2.2].map((mx) =>
        [-1.0, 1.0].map((mz) => (
          <group key={`sew-${mx}-${mz}`} position={[mx, 0, -9.6 + mz]}>
            <mesh position={[0, 0.72, 0]} castShadow>
              <boxGeometry args={[1.55, 0.08, 0.72]} />
              <meshStandardMaterial color="#9a3412" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0.92, 0]} castShadow>
              <boxGeometry args={[0.42, 0.3, 0.22]} />
              <meshStandardMaterial color="#0f172a" roughness={0.3} />
            </mesh>
          </group>
        )),
      )}
      {[-8.2, -7.4].map((mx) => (
        <group key={`man-${mx}`} position={[mx, 0, -11.8]}>
          <mesh position={[0, 0.55, 0]}>
            <cylinderGeometry args={[0.04, 0.04, 1.1, 8]} />
            <meshStandardMaterial color="#64748b" />
          </mesh>
          <mesh position={[0, 1.15, 0]} castShadow>
            <cylinderGeometry args={[0.2, 0.16, 0.65, 12]} />
            <meshStandardMaterial color="#e2e8f0" />
          </mesh>
        </group>
      ))}

      {/* LAB TATA BOGA (Samping Kanan Tabus, x: -0.6 .. 3.6): Meja Stainless, Kompor Gas & Lemari Piring */}
      {[1.2].map((bx) =>
        [-1.1, 1.0].map((bz) => (
          <group key={`boga-${bx}-${bz}`} position={[bx, 0, -9.6 + bz]}>
            <mesh position={[0, 0.78, 0]} castShadow>
              <boxGeometry args={[2.2, 0.08, 0.85]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.65} roughness={0.25} />
            </mesh>
            <mesh position={[0.45, 0.9, 0]} castShadow>
              <boxGeometry args={[0.7, 0.14, 0.45]} />
              <meshStandardMaterial color="#334155" metalness={0.5} />
            </mesh>
          </group>
        )),
      )}
      <mesh position={[2.2, 1.1, -12.35]} castShadow>
        <boxGeometry args={[2.0, 2.2, 0.55]} />
        <meshStandardMaterial color="#7c2d12" roughness={0.65} />
      </mesh>
      <RoomLabelSign label="LAB TATA BUSANA" position={[-5.9, 2.7, -6.3]} rotationY={0} />
      <RoomLabelSign label="LAB TATA BOGA" position={[-0.9, 2.7, -6.3]} rotationY={0} />
    </group>
  )
}

/** Interior Ruangan Sayap Kanan (x: 4..10) */
function EastWingInteriors() {
  return (
    <group>
      {/* RUANG BK (z = 9.5) */}
      <group position={[6.9, 0, 9.5]}>
        {[-1.2, 0, 1.2].map((kz) => (
          <group key={kz} position={[-1.4, 0, kz]}>
            <mesh position={[0, 0.38, 0]} castShadow>
              <boxGeometry args={[0.7, 0.25, 0.85]} />
              <meshStandardMaterial color="#1e293b" roughness={0.7} />
            </mesh>
            <mesh position={[-0.32, 0.72, 0]} castShadow>
              <boxGeometry args={[0.14, 0.65, 0.85]} />
              <meshStandardMaterial color="#78350f" />
            </mesh>
          </group>
        ))}
        <mesh position={[1.4, 0.42, 0.2]} castShadow>
          <boxGeometry args={[0.95, 0.65, 1.85]} />
          <meshStandardMaterial color="#eab308" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.45, 0]} castShadow>
          <boxGeometry args={[0.75, 0.08, 1.45]} />
          <meshStandardMaterial color="#881337" roughness={0.7} />
        </mesh>
        <mesh position={[0.45, 0.26, -1.05]} castShadow>
          <cylinderGeometry args={[0.3, 0.28, 0.52, 16]} />
          <meshStandardMaterial color="#ca8a04" roughness={0.8} />
        </mesh>
        <mesh position={[0.45, 0.26, 1.15]} castShadow>
          <cylinderGeometry args={[0.3, 0.28, 0.52, 16]} />
          <meshStandardMaterial color="#ca8a04" roughness={0.8} />
        </mesh>
        <mesh position={[2.2, 1.15, -1.35]} castShadow>
          <boxGeometry args={[0.65, 2.3, 1.3]} />
          <meshStandardMaterial color="#7c2d12" roughness={0.6} />
        </mesh>
        <mesh position={[0.9, 0.95, -1.95]} castShadow>
          <boxGeometry args={[0.75, 1.9, 0.06]} />
          <meshStandardMaterial color="#7e22ce" />
        </mesh>
      </group>

      {/* KANTOR GURU (z = 4.5) + RUANG WAKASEK DI DALAM RUANG GURU */}
      <group position={[6.9, 0, 4.5]}>
        <mesh position={[-0.4, 0.72, 1.0]} castShadow>
          <boxGeometry args={[1.4, 0.08, 1.8]} />
          <meshStandardMaterial color="#b45309" roughness={0.6} />
        </mesh>
        <mesh position={[0.4, 1.6, -0.3]}>
          <boxGeometry args={[4.4, 3.2, 0.16]} />
          <meshStandardMaterial color={PALETTE.white} />
        </mesh>
        <mesh position={[0.8, 0.72, -1.4]} castShadow>
          <boxGeometry args={[1.9, 0.08, 1.1]} />
          <meshStandardMaterial color="#0f172a" roughness={0.35} />
        </mesh>
        <RoomLabelSign label="RUANG WAKASEK" position={[-0.6, 2.3, -0.2]} rotationY={0} />
      </group>

      {/* TOILET LANTAI 1 (z = 14.5) — Sesuai Foto Asli: Keramik Wudhu Tosca, Cermin Wastafel Ganda, Sekat Bambu, 3 Pintu + Ventilasi & Papan Doa */}
      <group position={[6.9, 0, 14.5]}>
        {/* Dinding Belakang & Samping Area Wudhu Berkeramik Tosca/Hijau */}
        <mesh position={[0.4, 0.65, -2.32]}>
          <boxGeometry args={[4.4, 1.3, 0.08]} />
          <meshStandardMaterial color="#2dd4bf" roughness={0.35} />
        </mesh>
        <mesh position={[2.65, 0.65, -0.8]}>
          <boxGeometry args={[0.08, 1.3, 3.1]} />
          <meshStandardMaterial color="#2dd4bf" roughness={0.35} />
        </mesh>
        {/* Lantai Keset Hitam Area Wudhu */}
        <mesh rotation-x={-Math.PI / 2} position={[0.5, 0.03, -1.2]}>
          <planeGeometry args={[3.2, 1.8]} />
          <meshStandardMaterial color="#1e293b" roughness={0.95} />
        </mesh>
        {/* 5 Keran Wudhu */}
        {[-1.2, -0.3, 0.6, 1.5, 2.2].map((fx) => (
          <mesh key={fx} position={[fx, 0.92, -2.22]}>
            <boxGeometry args={[0.1, 0.12, 0.22]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.6} />
          </mesh>
        ))}
        {/* Meja Terazo Wastafel Ganda, Cermin Lebar & 2 Tanaman Kecil */}
        <mesh position={[-1.9, 0.78, -1.1]} castShadow>
          <boxGeometry args={[0.9, 0.12, 2.4]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.5} />
        </mesh>
        {[-1.7, -0.5].map((wz) => (
          <mesh key={wz} position={[-1.9, 0.9, wz]}>
            <boxGeometry args={[0.55, 0.2, 0.65]} />
            <meshStandardMaterial color="#ffffff" roughness={0.2} />
          </mesh>
        ))}
        <mesh position={[-2.32, 1.75, -1.1]}>
          <boxGeometry args={[0.06, 1.35, 2.3]} />
          <meshStandardMaterial color="#bae6fd" metalness={0.75} roughness={0.1} />
        </mesh>
        <PottedPlant position={[-1.9, 0.85, -2.05]} scale={0.45} />
        <PottedPlant position={[-1.9, 0.85, -1.1]} scale={0.45} />
        {/* Partisi Tirai Bambu di Pintu Masuk */}
        <mesh position={[-2.2, 1.05, 1.45]} castShadow>
          <boxGeometry args={[1.1, 2.1, 0.08]} />
          <meshStandardMaterial color="#9a3412" roughness={0.85} />
        </mesh>
        {/* 3 Bilik Toilet dengan Pintu Putih & Ventilasi Cokelat di Atasnya */}
        {[-1.4, 0.1, 1.6].map((tz) => (
          <group key={tz} position={[1.4, 0, tz]}>
            <mesh position={[0, 1.1, 0]} castShadow>
              <boxGeometry args={[1.9, 2.2, 0.12]} />
              <meshStandardMaterial color="#f8fafc" />
            </mesh>
            <mesh position={[-0.96, 2.45, 0]}>
              <boxGeometry args={[0.08, 0.35, 0.85]} />
              <meshStandardMaterial color="#78350f" />
            </mesh>
          </group>
        ))}
        {/* Papan Gantung Doa Masuk & Keluar Kamar Mandi (Bebas Makhluk Bernyawa) */}
        <mesh position={[-2.68, 1.55, 1.3]} rotation-y={Math.PI / 2}>
          <boxGeometry args={[0.75, 0.95, 0.04]} />
          <meshStandardMaterial color="#bbf7d0" />
        </mesh>
      </group>

      {/* RUANG KEPALA SEKOLAH (z = 24.5) */}
      <group position={[6.9, 0, 24.5]}>
        <mesh position={[0.7, 0.74, -0.6]} castShadow>
          <boxGeometry args={[1.4, 0.08, 2.0]} />
          <meshStandardMaterial color="#7c2d12" roughness={0.5} />
        </mesh>
        <mesh position={[1.5, 0.55, -0.6]} castShadow>
          <boxGeometry args={[0.6, 0.9, 0.6]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <mesh position={[-1.2, 0.38, 1.1]} castShadow>
          <boxGeometry args={[0.8, 0.6, 1.6]} />
          <meshStandardMaterial color="#16a34a" roughness={0.8} />
        </mesh>
        <mesh position={[2.2, 1.1, 1.2]} castShadow>
          <boxGeometry args={[0.55, 2.2, 1.5]} />
          <meshStandardMaterial color="#78350f" />
        </mesh>
        <mesh position={[2.1, 1.1, -1.9]}>
          <cylinderGeometry args={[0.04, 0.04, 2.2, 8]} />
          <meshStandardMaterial color="#dc2626" />
        </mesh>
      </group>

      {/* RUANG TU & RUANG LAJNAH */}
      {[19.5, 29.5].map((rz) => (
        <group key={`office-${rz}`} position={[6.9, 0, rz]}>
          <mesh position={[0.6, 0.72, 0]} castShadow>
            <boxGeometry args={[1.5, 0.08, 2.4]} />
            <meshStandardMaterial color="#b45309" roughness={0.6} />
          </mesh>
          <mesh position={[2.1, 1.0, 0]} castShadow>
            <boxGeometry args={[0.55, 2.0, 2.2]} />
            <meshStandardMaterial color="#78350f" roughness={0.7} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/** Area Lorong Belakang Kiri -> ex-BK, UKS, Tempat Cuci Piring, Lapangan Olahraga, Parkiran Guru, Lunch Box & Galon */
function BackAndSideFacilities() {
  return (
    <group>
      {/* 1. Ruangan OB di Bawah Tangga Pojok Kiri (Kanan Perpustakaan, x: -17.2..-14.0, z: -7.5..-5.8) */}
      <group position={[-15.6, 0, -6.6]}>
        {/* Rak Peralatan Kebersihan, Ember & Sapu */}
        <mesh position={[0, 0.55, -0.45]} castShadow>
          <boxGeometry args={[1.4, 1.1, 0.5]} />
          <meshStandardMaterial color="#64748b" />
        </mesh>
        <mesh position={[-0.95, 0.22, -0.25]} castShadow>
          <cylinderGeometry args={[0.2, 0.16, 0.42, 12]} />
          <meshStandardMaterial color="#0284c7" />
        </mesh>
        <RoomLabelSign label="RUANG OB" position={[1.45, 2.25, 0.2]} rotationY={Math.PI / 2} />
      </group>

      {/* 2. Sisi Kiri Lorong Menuju Kantin: Ruang ex-BK (Kosong) & Ruang UKS */}
      <group position={[-8.6, 0, -16.8]}>
        <mesh position={[0, 1.5, -1.9]} castShadow>
          <boxGeometry args={[3.4, 3.0, 0.2]} />
          <meshStandardMaterial color={PALETTE.peach} />
        </mesh>
        <RoomLabelSign label="EX-BK (KOSONG)" position={[0, 2.4, 1.5]} rotationY={0} />
      </group>
      <group position={[-4.8, 0, -16.8]}>
        <mesh position={[0, 1.5, -1.9]} castShadow>
          <boxGeometry args={[3.4, 3.0, 0.2]} />
          <meshStandardMaterial color={PALETTE.peach} />
        </mesh>
        <RoomLabelSign label="RUANG UKS" position={[0, 2.4, 1.5]} rotationY={0} />
        {/* Ranjang UKS Putih & Kotak P3K */}
        <mesh position={[0, 0.45, -0.8]} castShadow>
          <boxGeometry args={[1.9, 0.35, 0.9]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
        <mesh position={[1.1, 1.4, -1.7]}>
          <boxGeometry args={[0.45, 0.45, 0.16]} />
          <meshStandardMaterial color="#dc2626" />
        </mesh>
      </group>

      {/* 3. Tempat Cuci Piring Siswa (Bertembok) & Tempat Cuci Piring Mandiri di Belakangnya */}
      <group position={[-1.6, 0, -17.5]}>
        <mesh position={[0, 0.75, 0]} castShadow>
          <boxGeometry args={[2.2, 1.5, 0.22]} />
          <meshStandardMaterial color={PALETTE.white} />
        </mesh>
        <mesh position={[0, 0.75, 0.45]} castShadow>
          <boxGeometry args={[1.8, 0.25, 0.55]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.5} />
        </mesh>
        <mesh position={[0, 0.75, -0.5]} castShadow>
          <boxGeometry args={[1.8, 0.25, 0.55]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.4} />
        </mesh>
        <RoomLabelSign label="CUCI PIRING" position={[0, 1.75, 0.15]} rotationY={0} />
      </group>

      {/* 4. Lapangan Olahraga (Voli + Target Panahan) di Samping Sekolah Dekat UKS */}
      <group position={[-24.5, 0, -10.0]}>
        <mesh rotation-x={-Math.PI / 2} position={[0, 0.02, 0]} receiveShadow>
          <planeGeometry args={[8.5, 11.5]} />
          <meshStandardMaterial color="#d6b88d" roughness={0.9} />
        </mesh>
        {/* Net Voli */}
        <mesh position={[-3.8, 1.1, 0]}>
          <cylinderGeometry args={[0.06, 0.06, 2.2, 8]} />
          <meshStandardMaterial color="#0284c7" />
        </mesh>
        <mesh position={[3.8, 1.1, 0]}>
          <cylinderGeometry args={[0.06, 0.06, 2.2, 8]} />
          <meshStandardMaterial color="#0284c7" />
        </mesh>
        <mesh position={[0, 1.65, 0]}>
          <boxGeometry args={[7.5, 0.8, 0.04]} />
          <meshStandardMaterial color="#ffffff" transparent opacity={0.65} />
        </mesh>
        {/* Papan Target Panahan */}
        <mesh position={[-3.2, 1.0, -4.5]} castShadow>
          <boxGeometry args={[1.1, 1.1, 0.15]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <mesh position={[-3.2, 1.0, -4.4]}>
          <circleGeometry args={[0.4, 20]} />
          <meshBasicMaterial color="#ef4444" />
        </mesh>
      </group>

      {/* 5. Parkiran Guru Dipindah ke Kiri Lapangan + Tumpukan Batu + Pagar Keliling */}
      <group position={[-33.2, 0, -10.0]}>
        <mesh rotation-x={-Math.PI / 2} position={[0, 0.02, 0]} receiveShadow>
          <planeGeometry args={[7.5, 8.5]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.9} />
        </mesh>
        <mesh position={[0, 2.5, 0]} castShadow>
          <boxGeometry args={[7.6, 0.12, 8.6]} />
          <meshStandardMaterial color="#dc2626" roughness={0.5} />
        </mesh>
        {/* Pagar Besi Parkiran Guru */}
        <BalconyRailing length={8.4} position={[-3.7, 0, 0]} rotationY={Math.PI / 2} />
        <BalconyRailing length={7.4} position={[0, 0, -4.2]} />
        <BalconyRailing length={7.4} position={[0, 0, 4.2]} />
        {/* Tumpukan Batu Alam di Samping Parkiran Guru */}
        {[
          [-2.6, 0.25, 3.2, 0.45],
          [-2.1, 0.2, 3.5, 0.35],
          [-2.4, 0.55, 3.3, 0.3],
          [-1.7, 0.22, 3.1, 0.32],
        ].map(([rx, ry, rz, rr], i) => (
          <mesh key={`rock-${i}`} position={[rx, ry, rz]} castShadow>
            <dodecahedronGeometry args={[rr, 0]} />
            <meshStandardMaterial color="#64748b" roughness={0.95} />
          </mesh>
        ))}
        <RoomLabelSign label="PARKIRAN GURU" position={[0, 2.8, 4.35]} rotationY={0} />
      </group>

      {/* 6. Loker Lunch Box Siswa & Persediaan Galon Air di Depan Perpustakaan (Dekat Saung) */}
      <group position={[-13.5, 0, 2.8]}>
        <mesh position={[0, 0.95, 0]} castShadow>
          <boxGeometry args={[0.65, 1.9, 1.8]} />
          <meshStandardMaterial color="#d97706" roughness={0.6} />
        </mesh>
        {[-0.35, 0.15, 0.65].map((gz, i) => (
          <mesh key={i} position={[0.2, 0.28, 1.45 + gz]} castShadow>
            <cylinderGeometry args={[0.16, 0.16, 0.52, 12]} />
            <meshStandardMaterial color="#38bdf8" transparent opacity={0.85} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

/** LAB KOMPUTER Lantai 2 (Di Atas Ruang Lajnah, x: 4..10, z: 20..32) */
function LabKomputerLantai2() {
  return (
    <group position={[6.9, 3.6, 26.0]}>
      <mesh position={[0, -0.08, 0]} receiveShadow castShadow>
        <boxGeometry args={[5.8, 0.24, 11.8]} />
        <meshStandardMaterial color={PALETTE.white} roughness={0.5} />
      </mesh>
      {[-3.2, -0.8, 1.6, 4.0].map((kz) => (
        <group key={`pc-${kz}`} position={[0, 0, kz]}>
          <mesh position={[0, 0.72, 0]} castShadow>
            <boxGeometry args={[3.8, 0.08, 0.75]} />
            <meshStandardMaterial color="#b45309" />
          </mesh>
          {[-1.1, 0, 1.1].map((px) => (
            <mesh key={px} position={[px, 1.02, 0]}>
              <boxGeometry args={[0.55, 0.42, 0.06]} />
              <meshStandardMaterial color="#0f172a" />
            </mesh>
          ))}
        </group>
      ))}
      <RoomLabelSign label="LAB KOMPUTER" position={[-3.1, 2.55, -4.0]} rotationY={-Math.PI / 2} />
    </group>
  )
}

/** AULA Lantai 3 (Sejajar Atas Lab Komputer / Ruang Lajnah, x: 4..10, z: 20..32) */
function AulaLantai3() {
  return (
    <group position={[6.9, 7.2, 26.0]}>
      {/* Pelat Lantai 3 Solid Penuh (Tidak bisa melihat ruangan di bawahnya!) */}
      <mesh position={[0, -0.1, 0]} receiveShadow castShadow>
        <boxGeometry args={[6.0, 0.28, 36.0]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.4} />
      </mesh>
      {[-3.2, 0, 3.2].map((az) => (
        <mesh key={az} position={[2.65, 1.8, az]}>
          <boxGeometry args={[0.08, 1.8, 2.2]} />
          <meshStandardMaterial color="#1d4ed8" roughness={0.7} />
        </mesh>
      ))}
      <mesh position={[0, 0.45, 4.2]} castShadow>
        <boxGeometry args={[2.2, 0.8, 0.9]} />
        <meshStandardMaterial color="#881337" />
      </mesh>
      <RoomLabelSign label="AULA" position={[-3.1, 2.55, -4.0]} rotationY={-Math.PI / 2} />
    </group>
  )
}

/** Kantin SMA di Belakang Sekolah (Meja Panjang Hitam, Bangku, Etalase Kaca, Atap) */
function BackCanteen({ position = [2.5, 0, -18.0] }) {
  return (
    <group position={position}>
      {/* Lantai Keramik Kantin */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.02, 0]} receiveShadow>
        <planeGeometry args={[11.5, 6.2]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.5} />
      </mesh>
      {/* Atap Kantin */}
      <mesh position={[0, 3.1, 0]} castShadow>
        <boxGeometry args={[11.8, 0.16, 6.4]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.6} />
      </mesh>
      {/* Tiang Kantin */}
      {[
        [-5.6, -2.9],
        [5.6, -2.9],
        [-5.6, 2.9],
        [5.6, 2.9],
      ].map(([px, pz], i) => (
        <mesh key={i} position={[px, 1.55, pz]}>
          <boxGeometry args={[0.18, 3.1, 0.18]} />
          <meshStandardMaterial color="#cbd5e1" />
        </mesh>
      ))}
      {/* Deretan Meja Panjang Hitam & Bangku */}
      {[-1.2, 1.2].map((tz) => (
        <group key={tz} position={[1.4, 0, tz]}>
          <mesh position={[0, 0.72, 0]} castShadow>
            <boxGeometry args={[4.2, 0.08, 0.8]} />
            <meshStandardMaterial color="#0f172a" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.42, -0.62]}>
            <boxGeometry args={[4.0, 0.07, 0.32]} />
            <meshStandardMaterial color="#cbd5e1" />
          </mesh>
          <mesh position={[0, 0.42, 0.62]}>
            <boxGeometry args={[4.0, 0.07, 0.32]} />
            <meshStandardMaterial color="#cbd5e1" />
          </mesh>
        </group>
      ))}
      {/* Etalase Kaca Kantin */}
      <mesh position={[-3.4, 0.85, -1.5]} castShadow>
        <boxGeometry args={[2.4, 1.6, 0.8]} />
        <meshStandardMaterial color="#bae6fd" transparent opacity={0.65} roughness={0.2} />
      </mesh>
    </group>
  )
}

/** Gedung Asrama Putri di Belakang Sekolah (3 Lantai Kuning Krem + Pilar Biru + Papan Hijau) */
function AsramaBuilding({ position = [4, 0, -28] }) {
  const asramaSignTex = useMemo(
    () =>
      createSignTexture(
        'ASRAMA PENDIDIKAN MENENGAH PUTRI',
        'LAJNAH PENDIDIKAN\nYAYASAN AL HANIF',
        '#ffffff',
        '#059669',
        '#064e3b',
      ),
    [],
  )

  useEffect(() => () => asramaSignTex.dispose(), [asramaSignTex])

  return (
    <group position={position}>
      {/* Badan Gedung 3 Lantai Kuning Krem */}
      <mesh position={[0, 5.4, 0]} castShadow receiveShadow>
        <boxGeometry args={[22, 10.8, 7.5]} />
        <meshStandardMaterial color="#fef08a" roughness={0.75} />
      </mesh>
      {/* Atap */}
      <mesh position={[0, 11.0, 0]} castShadow>
        <boxGeometry args={[22.6, 0.4, 8.0]} />
        <meshStandardMaterial color="#fde047" />
      </mesh>

      {/* Pilar Biru Royal */}
      {[-9.5, -4.8, 0, 4.8, 9.5].map((px) => (
        <mesh key={px} position={[px, 5.4, 3.85]} castShadow>
          <boxGeometry args={[0.75, 10.8, 0.45]} />
          <meshStandardMaterial color={PALETTE.blue} roughness={0.5} />
        </mesh>
      ))}

      {/* Balkon Putih & Pagar Hitam Lantai 2 & 3 */}
      {[3.6, 7.2].map((fy) => (
        <group key={fy} position={[0, fy, 0]}>
          <mesh position={[0, 0.08, 4.35]}>
            <boxGeometry args={[22.2, 0.2, 1.4]} />
            <meshStandardMaterial color={PALETTE.white} />
          </mesh>
          <BalconyRailing length={21.6} position={[0, 0.2, 4.95]} />
        </group>
      ))}

      {/* Jendela-jendela Asrama */}
      {[-7.2, -2.4, 2.4, 7.2].map((wx) =>
        [1.5, 5.1, 8.7].map((wy) => (
          <mesh key={`${wx}-${wy}`} position={[wx, wy, 3.78]}>
            <boxGeometry args={[2.1, 1.3, 0.1]} />
            <meshStandardMaterial color={PALETTE.glass} roughness={0.2} />
          </mesh>
        )),
      )}

      {/* Papan Nama Hijau Asrama Putri di Depan Gedung */}
      <group position={[1.5, 0, 5.8]}>
        <mesh position={[-1.0, 0.9, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 1.8, 8]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
        <mesh position={[1.0, 0.9, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 1.8, 8]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
        <mesh position={[0, 1.25, 0]} castShadow>
          <boxGeometry args={[2.4, 1.5, 0.08]} />
          <meshStandardMaterial color="#059669" />
        </mesh>
        <mesh position={[0, 1.25, 0.05]}>
          <planeGeometry args={[2.25, 1.35]} />
          <meshStandardMaterial map={asramaSignTex} />
        </mesh>
      </group>
    </group>
  )
}

/** Perabot Dalam Ruangan Asli SMAIT Putri Al Hanif (Perpustakaan Bookflix, Kantin, Tempat Wudhu, Ruang Kelas Lt 2) */
function ClassroomInterior({ centerX, y = 0, zCenter, roomType = 'library' }) {
  return (
    <group position={[centerX, y, zCenter]}>
      {/* Lantai Keramik */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.02, 0]} receiveShadow>
        <planeGeometry args={[roomType === 'library' ? 5.4 : 9.2, 5.4]} />
        <meshStandardMaterial color={roomType === 'wudhu' ? '#e2e8f0' : '#f8fafc'} roughness={0.5} />
      </mesh>

      {roomType === 'library' && (
        /* PERPUSTAKAAN BOOKFLIX: Karpet Hijau, Meja Lesehan Kayu, Rak Buku & Globe (Rapi di Dalam Gedung!) */
        <>
          {[-1.25, 1.25].map((kx) => (
            <group key={kx} position={[kx, 0, 0.4]}>
              <mesh position={[0, 0.03, 0]}>
                <boxGeometry args={[2.0, 0.03, 2.8]} />
                <meshStandardMaterial color="#15803d" roughness={0.9} />
              </mesh>
              <mesh position={[0, 0.34, 0]} castShadow>
                <boxGeometry args={[1.45, 0.08, 0.85]} />
                <meshStandardMaterial color="#9a3412" roughness={0.6} />
              </mesh>
            </group>
          ))}
          {/* Rak Buku Sepanjang Dinding Belakang (Di Dalam Batas x: -2.6..+2.6) */}
          {[-1.4, 1.4].map((bx) => (
            <mesh key={bx} position={[bx, 1.05, -2.45]} castShadow>
              <boxGeometry args={[2.1, 2.1, 0.45]} />
              <meshStandardMaterial color="#334155" roughness={0.7} />
            </mesh>
          ))}
          {/* AC Indoor */}
          <mesh position={[0, 2.7, -2.55]}>
            <boxGeometry args={[1.2, 0.35, 0.25]} />
            <meshStandardMaterial color="#f8fafc" />
          </mesh>
        </>
      )}

      {roomType === 'canteen' && (
        /* KANTIN SEKOLAH: Meja Panjang Hitam + Bangku + Etalase Kaca */
        <>
          {[-0.8, 1.0].map((tz) => (
            <group key={tz} position={[1.1, 0, tz]}>
              <mesh position={[0, 0.72, 0]} castShadow>
                <boxGeometry args={[3.6, 0.08, 0.75]} />
                <meshStandardMaterial color="#0f172a" roughness={0.4} />
              </mesh>
              <mesh position={[0, 0.42, -0.58]}>
                <boxGeometry args={[3.4, 0.07, 0.32]} />
                <meshStandardMaterial color="#cbd5e1" />
              </mesh>
              <mesh position={[0, 0.42, 0.58]}>
                <boxGeometry args={[3.4, 0.07, 0.32]} />
                <meshStandardMaterial color="#cbd5e1" />
              </mesh>
            </group>
          ))}
          {/* Etalase Kaca Kantin */}
          <mesh position={[-2.6, 0.85, -1.6]} castShadow>
            <boxGeometry args={[2.0, 1.6, 0.75]} />
            <meshStandardMaterial color="#bae6fd" transparent opacity={0.65} roughness={0.2} />
          </mesh>
        </>
      )}

      {roomType === 'wudhu' && (
        /* TEMPAT WUDHU & WASTAFEL: Keramik Hijau Tosca, Keran Wudhu, Alas Karet Hitam, Sekat Bambu, Wastafel & Cermin */
        <>
          {/* Dinding Keramik Hijau Tosca Bagian Bawah */}
          <mesh position={[0.6, 0.72, -2.66]}>
            <boxGeometry args={[7.2, 1.44, 0.08]} />
            <meshStandardMaterial color="#6ee7b7" roughness={0.35} />
          </mesh>
          {/* Alas Karet Hitam Tempat Wudhu */}
          <mesh position={[0.6, 0.04, -1.2]}>
            <boxGeometry args={[6.4, 0.04, 1.8]} />
            <meshStandardMaterial color="#1e293b" roughness={0.9} />
          </mesh>
          {/* Keran Air Sepanjang Dinding Belakang */}
          {[-1.8, -0.6, 0.6, 1.8, 3.0].map((fx) => (
            <mesh key={fx} position={[fx, 0.95, -2.55]}>
              <boxGeometry args={[0.12, 0.14, 0.25]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.6} />
            </mesh>
          ))}
          {/* Meja Wastafel Ganda & Cermin di Sisi Kiri */}
          <mesh position={[-3.3, 0.75, 0.4]} castShadow>
            <boxGeometry args={[1.2, 0.12, 2.8]} />
            <meshStandardMaterial color="#cbd5e1" />
          </mesh>
          {[-0.4, 1.2].map((wz) => (
            <mesh key={wz} position={[-3.3, 0.9, wz]}>
              <boxGeometry args={[0.65, 0.22, 0.75]} />
              <meshStandardMaterial color="#ffffff" roughness={0.2} />
            </mesh>
          ))}
          <mesh position={[-3.85, 1.75, 0.4]}>
            <boxGeometry args={[0.06, 1.3, 2.6]} />
            <meshStandardMaterial color="#bae6fd" metalness={0.7} roughness={0.1} />
          </mesh>
          {/* Sekat Tirai Bambu / Kayu */}
          <mesh position={[-2.6, 1.05, 2.1]} castShadow>
            <boxGeometry args={[1.3, 2.1, 0.08]} />
            <meshStandardMaterial color="#9a3412" roughness={0.8} />
          </mesh>
        </>
      )}
      {roomType === 'physics' && (
        /* LAB FISIKA & LAB MIPA LANTAI 3: Meja Lab Hitam, Kotak Kuning & Lemari Kaca Mikroskop */
        <>
          {[-1.5, 1.5].map((lx) => (
            <group key={`phys-${lx}`} position={[lx, 0, 0.2]}>
              <mesh position={[0, 0.72, 0]} castShadow>
                <boxGeometry args={[2.3, 0.08, 1.0]} />
                <meshStandardMaterial color="#0f172a" roughness={0.4} />
              </mesh>
              <mesh position={[0, 0.9, 0]} castShadow>
                <boxGeometry args={[0.55, 0.28, 0.35]} />
                <meshStandardMaterial color="#eab308" />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 1.15, -2.55]} castShadow>
            <boxGeometry args={[5.5, 2.3, 0.55]} />
            <meshStandardMaterial color="#7c2d12" roughness={0.65} />
          </mesh>
        </>
      )}
      {roomType === 'mipa' && (
        /* LAB MIPA LANTAI 3 (Samping Kanan Lab Fisika): Lemari Kaca Mikroskop Tosca & Meja Peraga */
        <>
          <mesh position={[0, 1.2, -2.55]} castShadow>
            <boxGeometry args={[5.0, 2.4, 0.55]} />
            <meshStandardMaterial color="#0d9488" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.72, 0.3]} castShadow>
            <boxGeometry args={[2.2, 0.08, 1.0]} />
            <meshStandardMaterial color="#78350f" />
          </mesh>
        </>
      )}
      {roomType === 'classroom' && (
        /* RUANG KELAS LANTAI 2 & 3: Papan Tulis Putih, Layar Proyektor, Proyektor Gantung, AC, Tirai Oranye, Rak Buku & Meja-Kursi */
        <>
          {/* Papan Tulis Putih & Layar Proyektor */}
          <mesh position={[-1.4, 1.75, -2.68]}>
            <boxGeometry args={[3.4, 1.35, 0.06]} />
            <meshStandardMaterial color="#ffffff" roughness={0.25} />
          </mesh>
          <mesh position={[1.6, 1.85, -2.65]}>
            <boxGeometry args={[2.0, 1.5, 0.06]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.4} />
          </mesh>
          {/* Proyektor Gantung di Plafon */}
          <mesh position={[1.2, 3.0, 0.2]}>
            <cylinderGeometry args={[0.04, 0.04, 0.7, 8]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
          <mesh position={[1.2, 2.65, 0.2]}>
            <boxGeometry args={[0.42, 0.16, 0.36]} />
            <meshStandardMaterial color="#e2e8f0" />
          </mesh>
          {/* Unit AC Indoor & Tirai Oranye di Dinding Depan */}
          <mesh position={[-2.2, 2.85, 2.58]}>
            <boxGeometry args={[1.15, 0.34, 0.24]} />
            <meshStandardMaterial color="#ffffff" />
          </mesh>
          <mesh position={[-2.2, 1.65, 2.62]}>
            <boxGeometry args={[1.8, 1.4, 0.04]} />
            <meshStandardMaterial color="#fb923c" roughness={0.85} />
          </mesh>
          {/* Rak Buku Pojok Baca */}
          <mesh position={[3.6, 0.85, -2.45]} castShadow>
            <boxGeometry args={[1.5, 1.7, 0.42]} />
            <meshStandardMaterial color="#78350f" roughness={0.7} />
          </mesh>
          {/* Deretan Meja & Kursi Siswi Warna Krem */}
          {[-2.2, 0, 2.2].map((dx) =>
            [-0.7, 1.1].map((dz) => (
              <group key={`${dx}-${dz}`} position={[dx, 0, dz]}>
                <mesh position={[0, 0.72, 0]} castShadow>
                  <boxGeometry args={[1.15, 0.07, 0.62]} />
                  <meshStandardMaterial color="#fde68a" roughness={0.55} />
                </mesh>
                <mesh position={[0, 0.44, 0.52]} castShadow>
                  <boxGeometry args={[0.5, 0.06, 0.44]} />
                  <meshStandardMaterial color="#d97706" />
                </mesh>
              </group>
            )),
          )}
        </>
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
        'YAYASAN AL HANIF - CILEGON',
        'SMAIT PUTRI AL HANIF\nNPSN : 69961248',
        '#ffffff',
        '#db2777',
        '#be185d',
        '/logo-yayasan.png',
        '/logo-alhanif.png',
      ),
    [],
  )
  const smaitSignTex = useMemo(
    () =>
      createSignTexture(
        'VISI SMAIT PUTRI AL HANIF',
        'Menjadi Sekolah Putri Terdepan Dalam Menghasilkan\nPeserta Didik Yang Beraqidah Lurus, Berakhlakul Karimah,\nBerilmu Dan Terampil Dalam Hidup',
        '#fffbeb',
        '#e11d48',
        '#1e293b',
      ),
    [],
  )
  const tujuanSignTex = useMemo(
    () =>
      createTallBoardTexture('TUJUAN', [
        'Mendakwahkan agama Islam yang lurus sesuai pemahaman para salafussolih.',
        'Mendidik generasi muda putri untuk menjadi muslimah yang sholihah cerdas dan terampil.',
        'Menumbuhkan pribadi muslimah muda yang cinta agama, bangsa dan NKRI.',
      ]),
    [],
  )
  const misiSignTex = useMemo(
    () =>
      createTallBoardTexture('MISI', [
        'Menyelenggarakan pendidikan yang mengutamakan pendidikan agama yang benar sesuai pemahaman salafussolih.',
        'Memberikan pembelajaran untuk mencintai dan menghafal Al-Qur\'an dan Al-Hadits.',
        'Membekali peserta didik dengan pengetahuan umum yang sesuai dan selaras dengan kebutuhan.',
        'Menerapkan sistem manajemen pendidikan Islam yang terpadu antara diniyah, umum dan keterampilan keputrian.',
        'Menerapkan strategi pembelajaran yang aman, nyaman dan efektif.',
        'Menciptakan budaya sekolah yang sesuai dengan tuntutan agama dan dilaksanakan secara konsisten oleh seluruh warga sekolah.',
      ]),
    [],
  )
  const sholihahTex = useMemo(() => createSholihahBoardTexture(), [])
  const logoTex = useMemo(() => {
    const loader = new THREE.TextureLoader()
    const t = loader.load('/logo-alhanif.png')
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [])

  useEffect(() => {
    elapsedRef.current = 0
    lastPushRef.current = -1
    return () => {
      yayasanSignTex.dispose()
      smaitSignTex.dispose()
      tujuanSignTex.dispose()
      misiSignTex.dispose()
      sholihahTex.dispose()
      logoTex.dispose()
    }
  }, [yayasanSignTex, smaitSignTex, tujuanSignTex, misiSignTex, sholihahTex, logoTex])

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

    // Deteksi jarak ke Parkir Motor Siswa untuk naik/turun kendaraan
    const nearMoto =
      (player?.y ?? 0) < 0.4 &&
      (player?.x ?? 0) >= 9.2 &&
      (player?.x ?? 0) <= 19.8 &&
      (player?.z ?? 0) >= -21.8 &&
      (player?.z ?? 0) <= -15.2
    store.setNearMoto(nearMoto)

    // Animasi rotasi orb misi & deteksi pemain mendekat (cek ketinggian Y agar misi Lt 1 tidak tembus ke Rooftop/Lt 2!)
    const t = state.clock.elapsedTime
    for (const mission of AL_HANIF_MISSIONS) {
      if (store.collectedMissions.includes(mission.id)) continue

      const mesh = orbRefs.current[mission.id]
      if (mesh) {
        mesh.rotation.y = t * 1.4
        mesh.position.y = 1.25 + Math.sin(t * 2.5 + mission.x) * 0.14
      }

      const dist = Math.hypot((player?.x ?? 0) - mission.x, (player?.z ?? 0) - mission.z)
      const verticalDist = Math.abs((player?.y ?? 0) - (mission.y ?? 0))
      if (dist < 2.1 && verticalDist < 1.8) {
        store.openAlHanifMission(mission.id)
        break
      }
    }
  })

  // Posisi pilar biru utama sayap utara (TUJUAN & MISI menempel rapi di tiang biru kiri & kanan)
  const bluePillarXs = [-13.0, -4.8, 3.6]
  // Posisi pilar kuning-hijau sekunder
  const limePillarXs = [-9.0, -0.6]

  return (
    <group>
      {/* 1. LANTAI HALAMAN, TERAS SEKOLAH & TANAMAN HIAS */}
      <mesh rotation-x={-Math.PI / 2} position={[-2, 0, 2]} receiveShadow>
        <planeGeometry args={[76, 86]} />
        <meshStandardMaterial color={PALETTE.floorTile} roughness={0.85} />
      </mesh>
      {/* Halaman Paving Abu Terang di Tengah */}
      <mesh rotation-x={-Math.PI / 2} position={[-5, 0.01, 13]} receiveShadow>
        <planeGeometry args={[26, 38]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.8} />
      </mesh>
      {/* Lantai Teras & Koridor Lantai 1 Gedung Utara (Keramik Bersih, Jelas Berbeda dengan Halaman) */}
      <mesh rotation-x={-Math.PI / 2} position={[-5, 0.04, -4.4]} receiveShadow>
        <planeGeometry args={[18, 4.8]} />
        <meshStandardMaterial color={PALETTE.corridorTile} roughness={0.5} />
      </mesh>
      {/* Lantai Teras & Koridor Lantai 1 Sayap Kanan (x: 1.4..9.8, z: -4..32) */}
      <mesh rotation-x={-Math.PI / 2} position={[5.6, 0.04, 14]} receiveShadow>
        <planeGeometry args={[8.4, 36]} />
        <meshStandardMaterial color={PALETTE.corridorTile} roughness={0.5} />
      </mesh>
      {/* Bedeng Tanah & Tanaman Hias di Depan Teras Gedung Utara (Kecuali Depan Jam Digital: Saluran Air Tertutup Rapi!) */}
      <mesh position={[-10.35, 0.07, -1.6]} receiveShadow>
        <boxGeometry args={[5.7, 0.14, 1.1]} />
        <meshStandardMaterial color="#5c4033" roughness={0.95} />
      </mesh>
      {[-12.2, -10.2, -8.2].map((px) => (
        <PottedPlant key={`teras-plant-l-${px}`} position={[px, 0.14, -1.6]} scale={0.9} />
      ))}
      {/* Saluran Air Tertutup Rapi di Depan Jam Digital (x: -7.2 .. -2.4, Tanpa Tanaman) */}
      <group position={[-4.8, 0.03, -1.6]}>
        <mesh receiveShadow>
          <boxGeometry args={[4.8, 0.06, 1.0]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.75} />
        </mesh>
        {[-1.8, -0.9, 0, 0.9, 1.8].map((gx) => (
          <mesh key={`grill-${gx}`} position={[gx, 0.035, 0]}>
            <boxGeometry args={[0.55, 0.02, 0.72]} />
            <meshStandardMaterial color="#475569" metalness={0.5} roughness={0.4} />
          </mesh>
        ))}
      </group>
      <mesh position={[-0.4, 0.07, -1.6]} receiveShadow>
        <boxGeometry args={[3.6, 0.14, 1.1]} />
        <meshStandardMaterial color="#5c4033" roughness={0.95} />
      </mesh>
      {[-1.4, 0.6].map((px) => (
        <PottedPlant key={`teras-plant-r-${px}`} position={[px, 0.14, -1.6]} scale={0.9} />
      ))}
      {/* Bedeng Tanah & Tanaman Hias Sayap Kanan (x = 1.2) — Dipotong di Akses Masuk Kantor Guru, Toilet, Samping Kanan Budaya Mutu/TU, & Kosong di Kepsek/Lajnah! */}
      <mesh position={[1.2, 0.07, 1.4]} receiveShadow>
        <boxGeometry args={[0.9, 0.14, 2.8]} />
        <meshStandardMaterial color="#5c4033" roughness={0.95} />
      </mesh>
      {[0.7, 2.1].map((pz) => (
        <PottedPlant key={`east-plant-a-${pz}`} position={[1.2, 0.14, pz]} scale={0.85} />
      ))}
      <mesh position={[1.2, 0.07, 9.6]} receiveShadow>
        <boxGeometry args={[0.9, 0.14, 6.6]} />
        <meshStandardMaterial color="#5c4033" roughness={0.95} />
      </mesh>
      {[7.0, 9.5, 12.0].map((pz) => (
        <PottedPlant key={`east-plant-b-${pz}`} position={[1.2, 0.14, pz]} scale={0.85} />
      ))}
      <mesh position={[1.2, 0.07, 17.0]} receiveShadow>
        <boxGeometry args={[0.9, 0.14, 2.4]} />
        <meshStandardMaterial color="#5c4033" roughness={0.95} />
      </mesh>
      {[16.3, 17.7].map((pz) => (
        <PottedPlant key={`east-plant-c-${pz}`} position={[1.2, 0.14, pz]} scale={0.85} />
      ))}
      {/* Bedeng Tanah & Tanaman Hias di Depan Perpustakaan (x = -11.8, Terpisah dari Galon di x = -13.5!) */}
      <mesh position={[-11.8, 0.07, -2.5]} receiveShadow>
        <boxGeometry args={[0.9, 0.14, 2.0]} />
        <meshStandardMaterial color="#5c4033" roughness={0.95} />
      </mesh>
      <PottedPlant position={[-11.8, 0.14, -2.5]} scale={0.85} />
      <mesh position={[-11.8, 0.07, 3.6]} receiveShadow>
        <boxGeometry args={[0.9, 0.14, 4.4]} />
        <meshStandardMaterial color="#5c4033" roughness={0.95} />
      </mesh>
      {[2.0, 3.6, 5.2].map((pz) => (
        <PottedPlant key={`perpus-plant-${pz}`} position={[-11.8, 0.14, pz]} scale={0.85} />
      ))}

      {/* 2. GEDUNG UTAMA UTARA / TABUS & LAB (3 LANTAI, x: -14..+4, z: -4..-13, Tangga di Pojokan Dalam) */}
      <group>
        {/* Dinding Belakang Gedung dengan Pintu Belakang (x: -3..-1) & Lorong Pojok Kiri (x: -13.5..-11.4) */}
        <mesh position={[-7.2, 5.6, -12.8]} castShadow receiveShadow>
          <boxGeometry args={[8.4, 11.2, 0.4]} />
          <meshStandardMaterial color={PALETTE.peach} roughness={0.7} />
        </mesh>
        <mesh position={[1.5, 5.6, -12.8]} castShadow receiveShadow>
          <boxGeometry args={[5.0, 11.2, 0.4]} />
          <meshStandardMaterial color={PALETTE.peach} roughness={0.7} />
        </mesh>
        <mesh position={[-2.0, 6.8, -12.8]} castShadow>
          <boxGeometry args={[2.0, 8.8, 0.4]} />
          <meshStandardMaterial color={PALETTE.peach} roughness={0.7} />
        </mesh>
        <mesh position={[-12.45, 6.8, -12.8]} castShadow>
          <boxGeometry args={[2.5, 8.8, 0.4]} />
          <meshStandardMaterial color={PALETTE.peach} roughness={0.7} />
        </mesh>
        {/* Kusen Pintu Belakang */}
        <mesh position={[-2.8, 1.2, -12.8]}>
          <boxGeometry args={[0.12, 2.4, 0.46]} />
          <meshStandardMaterial color={PALETTE.white} />
        </mesh>
        <mesh position={[-1.2, 1.2, -12.8]}>
          <boxGeometry args={[0.12, 2.4, 0.46]} />
          <meshStandardMaterial color={PALETTE.white} />
        </mesh>
        <mesh position={[-2.0, 2.35, -12.8]}>
          <boxGeometry args={[1.72, 0.14, 0.46]} />
          <meshStandardMaterial color={PALETTE.white} />
        </mesh>
        {/* Dinding Samping Kiri Gedung Utara (x = -13.8) — Terbuka di z: -6.4..-3.9 Agar Tangga Kiri Kelihatan & Bisa Diakses! */}
        <mesh position={[-13.8, 5.6, -9.65]} castShadow receiveShadow>
          <boxGeometry args={[0.4, 11.2, 6.5]} />
          <meshStandardMaterial color={PALETTE.peach} roughness={0.7} />
        </mesh>
        {[3.05, 6.65, 10.25].map((ly) => (
          <mesh key={`lwall-lintel-${ly}`} position={[-13.8, ly, -5.15]} castShadow>
            <boxGeometry args={[0.4, 1.1, 2.5]} />
            <meshStandardMaterial color={PALETTE.peach} roughness={0.7} />
          </mesh>
        ))}
        {/* Dinding Samping Kanan (x = 3.9) — Terbuka di z: -6.4..-3.9 Agar Tangga Kanan Kelihatan & Bisa Diakses! */}
        <mesh position={[3.9, 5.6, -9.65]} castShadow receiveShadow>
          <boxGeometry args={[0.4, 11.2, 6.5]} />
          <meshStandardMaterial color={PALETTE.peach} roughness={0.7} />
        </mesh>
        {[3.05, 6.65, 10.25].map((ly) => (
          <mesh key={`rwall-lintel-${ly}`} position={[3.9, ly, -5.15]} castShadow>
            <boxGeometry args={[0.4, 1.1, 2.5]} />
            <meshStandardMaterial color={PALETTE.peach} roughness={0.7} />
          </mesh>
        ))}
        {/* Atap Rooftop Solid Penuh (Tangga Sudah Berada di Kanan Perpus & Kiri Etalase!) */}
        <mesh position={[-4.9, 11.35, -8.4]} castShadow receiveShadow>
          <boxGeometry args={[18.2, 0.4, 9.0]} />
          <meshStandardMaterial color={PALETTE.peachDark} roughness={0.7} />
        </mesh>

        {/* Dinding Sekat Antar Ruangan Khusus Lantai 2 & Lantai 3 (x = -3.4) */}
        <mesh position={[-3.4, 7.2, -9.6]} castShadow>
          <boxGeometry args={[0.28, 7.2, 6.4]} />
          <meshStandardMaterial color={PALETTE.peach} />
        </mesh>

        {/* Dinding Depan Kelas Lantai 1, 2, 3 (z = -6.5) — Lab Tata Boga Terpisah Penuh dari Tangga! */}
        {[0, 3.6, 7.2].map((fy) => (
          <group key={`front-wall-${fy}`}>
            {[
              [-9.0, 5.2],
              [-3.4, 3.8],
              [1.8, 4.4],
            ].map(([wx, wLen], i) => (
              <mesh key={i} position={[wx, fy + 1.8, -6.5]} castShadow receiveShadow>
                <boxGeometry args={[wLen, 3.6, 0.28]} />
                <meshStandardMaterial color={PALETTE.peach} roughness={0.7} />
              </mesh>
            ))}
            {[-5.9, -0.9].map((dx) => (
              <mesh key={`door-hdr-${fy}-${dx}`} position={[dx, fy + 2.95, -6.5]} castShadow>
                <boxGeometry args={[1.3, 1.3, 0.28]} />
                <meshStandardMaterial color={PALETTE.peach} roughness={0.7} />
              </mesh>
            ))}
            {/* Lorong Belakang Kiri Lantai 1 (x: -13.6..-11.4) */}
            {fy === 0 ? (
              <mesh position={[-12.6, 3.05, -6.5]} castShadow>
                <boxGeometry args={[2.4, 1.1, 0.28]} />
                <meshStandardMaterial color={PALETTE.peach} roughness={0.7} />
              </mesh>
            ) : (
              <mesh position={[-12.6, fy + 1.8, -6.5]} castShadow>
                <boxGeometry args={[2.4, 3.6, 0.28]} />
                <meshStandardMaterial color={PALETTE.peach} roughness={0.7} />
              </mesh>
            )}
          </group>
        ))}

        {/* Tangga Kiri di Kanan Perpustakaan (Masuk ke Dalam x: -17.2..-14.0, z: -7.5..-4.0, Ruang OB di Bawahnya) */}
        <group>
          <CornerStaircase position={[-14.0, 0, -5.8]} mirrorX={false} />
          <mesh position={[-17.2, 5.6, -5.8]} castShadow>
            <boxGeometry args={[0.35, 11.2, 3.8]} />
            <meshStandardMaterial color={PALETTE.peach} roughness={0.7} />
          </mesh>
          <mesh position={[-15.6, 5.6, -7.6]} castShadow>
            <boxGeometry args={[3.5, 11.2, 0.35]} />
            <meshStandardMaterial color={PALETTE.peach} roughness={0.7} />
          </mesh>
        </group>

        {/* Tangga Kanan di Kiri Etalase Prestasi (Masuk ke Dalam x: 4.0..7.2, z: -7.5..-4.0, Terpisah dari Lab Tata Boga!) */}
        <group>
          <CornerStaircase position={[4.0, 0, -5.8]} mirrorX={true} />
          <mesh position={[7.2, 5.6, -5.8]} castShadow>
            <boxGeometry args={[0.35, 11.2, 3.8]} />
            <meshStandardMaterial color={PALETTE.peach} roughness={0.7} />
          </mesh>
          <mesh position={[5.6, 5.6, -7.6]} castShadow>
            <boxGeometry args={[3.5, 11.2, 0.35]} />
            <meshStandardMaterial color={PALETTE.peach} roughness={0.7} />
          </mesh>
        </group>

        {/* Pagar Pengaman Rooftop (y = 11.55) */}
        <BalconyRailing length={18} position={[-5.0, 11.55, -3.9]} />
        <BalconyRailing length={18} position={[-5.0, 11.55, -12.7]} />

        {/* Pelat Lantai 2 & Lantai 3 Solid Penuh Gedung Utama (x: -14..+4) */}
        {[3.52, 7.12].map((slabY) => (
          <mesh key={`slab-${slabY}`} position={[-4.9, slabY, -9.6]} receiveShadow castShadow>
            <boxGeometry args={[18.0, 0.24, 6.2]} />
            <meshStandardMaterial color={PALETTE.white} roughness={0.7} />
          </mesh>
        ))}

        {/* Jendela Besar Area Tangga di Dinding Belakang (Lt 1, Lt 2, Lt 3) */}
        {[-11.8, 2.2].map((jx) =>
          [1.9, 5.5, 9.1].map((jy) => (
            <group key={`swin-${jx}-${jy}`} position={[jx, jy, -12.56]}>
              <mesh>
                <boxGeometry args={[2.2, 1.5, 0.14]} />
                <meshStandardMaterial color={PALETTE.white} />
              </mesh>
              <mesh position={[0, 0, 0.03]}>
                <boxGeometry args={[1.95, 1.25, 0.16]} />
                <meshStandardMaterial color="#bae6fd" roughness={0.15} metalness={0.2} />
              </mesh>
            </group>
          )),
        )}

        {/* Fasad Jendela & Pintu per Lantai (Lantai 1, 2, dan 3 Pintu Terbuka) */}
        {[-7.1, -2.1].map((bx) => (
          <group key={bx}>
            <ClassroomFacadeBay x={bx} y={0} z={-6.36} openDoor={true} />
            <ClassroomFacadeBay x={bx} y={3.6} z={-6.36} openDoor={true} />
            <ClassroomFacadeBay x={bx} y={7.2} z={-6.36} openDoor={true} />
          </group>
        ))}

        {/* Interior Lantai 1: Lab Tata Busana + Lab Tata Boga | Lantai 2: Ruang Kelas | Lantai 3: Lab Fisika + Lab MIPA */}
        <LabTataBusanaAndBoga />
        <ClassroomInterior centerX={-6.0} y={3.6} zCenter={-9.6} roomType="classroom" />
        <ClassroomInterior centerX={-0.6} y={3.6} zCenter={-9.6} roomType="classroom" />
        <ClassroomInterior centerX={-6.0} y={7.2} zCenter={-9.6} roomType="physics" />
        <ClassroomInterior centerX={-0.6} y={7.2} zCenter={-9.6} roomType="mipa" />
        <RoomLabelSign label="LAB FISIKA" position={[-5.9, 9.9, -6.3]} rotationY={0} />
        <RoomLabelSign label="LAB MIPA" position={[-0.9, 9.9, -6.3]} rotationY={0} />

        {/* Balkon Lantai 2 & Lantai 3 (z = -4.0 s/d -6.5) + Lis Terakota + Pagar Hitam */}
        {[3.6, 7.2].map((floorY, fIdx) => (
          <group key={fIdx} position={[0, floorY, 0]}>
            <mesh position={[-5.0, 0.08, -5.2]} castShadow receiveShadow>
              <boxGeometry args={[18.4, 0.22, 2.7]} />
              <meshStandardMaterial color={PALETTE.white} />
            </mesh>
            <mesh position={[-5.0, 0.08, -3.82]}>
              <boxGeometry args={[18.4, 0.3, 0.14]} />
              <meshStandardMaterial color={PALETTE.terracotta} roughness={0.6} />
            </mesh>
            {/* Pagar Besi Hitam Memanjang (Terbuka di ujung kiri & kanan agar bisa belok!) */}
            <BalconyRailing length={14.5} position={[-5.0, 0.22, -3.9]} />

            {/* Kanopi Kecil Tepi Balkon untuk AC & Tanaman Pot (Sejajar Berdampingan) */}
            <mesh position={[-5.0, 0.12, -3.55]}>
              <boxGeometry args={[18.4, 0.08, 0.6]} />
              <meshStandardMaterial color={PALETTE.terracotta} roughness={0.6} />
            </mesh>
            {[-10.8, -5.8, -0.4].map((ax) => (
              <group key={ax}>
                <BalconyAC position={[ax, 0.42, -3.55]} />
                <PottedPlant position={[ax + 0.95, 0.16, -3.55]} scale={0.85} />
              </group>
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

        {/* Jam Digital LED Merah, Mading Sekolah, Meja Piket (Depan Tabus) & Dispenser Siswa */}
        <RedDigitalClock position={[-4.8, 3.25, -3.55]} />
        <group position={[-7.6, 1.75, -6.32]}>
          <mesh castShadow>
            <boxGeometry args={[2.3, 1.35, 0.08]} />
            <meshStandardMaterial color="#78350f" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0, 0.05]}>
            <planeGeometry args={[2.4, 1.25]} />
            <meshStandardMaterial color="#fef3c7" />
          </mesh>
          {[
            [-0.75, 0.25, '#38bdf8'],
            [0, 0.25, '#34d399'],
            [0.75, 0.25, '#fbbf24'],
            [-0.4, -0.28, '#f472b6'],
            [0.5, -0.28, '#a78bfa'],
          ].map(([nx, ny, ncol], i) => (
            <mesh key={i} position={[nx, ny, 0.06]}>
              <planeGeometry args={[0.58, 0.42]} />
              <meshBasicMaterial color={ncol} />
            </mesh>
          ))}
        </group>
        {/* Meja Piket di Depan Tabus (Tidak Mepet Tembok) */}
        <group position={[-3.4, 0, -5.25]}>
          <mesh position={[0, 0.72, 0]} castShadow>
            <boxGeometry args={[1.4, 0.72, 0.75]} />
            <meshStandardMaterial color="#78350f" roughness={0.7} />
          </mesh>
          <mesh position={[0, 1.09, 0]}>
            <boxGeometry args={[1.46, 0.05, 0.8]} />
            <meshStandardMaterial color="#fef3c7" />
          </mesh>
        </group>
        {/* Dispenser Siswa di Samping Kiri Meja Piket (Tersandar ke Tembok) */}
        <mesh position={[-4.9, 0.55, -6.12]} castShadow>
          <boxGeometry args={[0.42, 1.1, 0.42]} />
          <meshStandardMaterial color="#0f172a" roughness={0.3} />
        </mesh>
      </group>

      {/* 3. SAYAP KIRI KAMPUS = PERPUSTAKAAN BOOKFLIX Lantai 1 (Dipanjangin Melebihi Galon, z: -4..6.2) */}
      <group>
        <mesh position={[-17.0, 5.6, -3.7]} castShadow receiveShadow>
          <boxGeometry args={[6, 11.2, 0.4]} />
          <meshStandardMaterial color={PALETTE.peach} roughness={0.7} />
        </mesh>
        <mesh position={[-19.8, 5.6, 1.15]} castShadow receiveShadow>
          <boxGeometry args={[0.4, 11.2, 10.3]} />
          <meshStandardMaterial color={PALETTE.peach} roughness={0.7} />
        </mesh>
        <mesh position={[-17.0, 5.6, 6.2]} castShadow receiveShadow>
          <boxGeometry args={[6, 11.2, 0.4]} />
          <meshStandardMaterial color={PALETTE.peach} roughness={0.7} />
        </mesh>
        {/* Dinding Timur Sayap Kiri dengan Pintu Terbuka Perpustakaan (z: -1.5 .. 1.2) */}
        <mesh position={[-13.95, 5.6, -2.75]} castShadow>
          <boxGeometry args={[0.3, 11.2, 2.3]} />
          <meshStandardMaterial color={PALETTE.peach} />
        </mesh>
        <mesh position={[-13.95, 5.6, 3.75]} castShadow>
          <boxGeometry args={[0.3, 11.2, 4.9]} />
          <meshStandardMaterial color={PALETTE.peach} />
        </mesh>
        <mesh position={[-13.95, 6.8, -0.15]} castShadow>
          <boxGeometry args={[0.3, 8.8, 2.9]} />
          <meshStandardMaterial color={PALETTE.peach} />
        </mesh>
        {/* Pelat Lantai 2, Lantai 3 & Balkon Luar (x: -14..-11.5) di Atas Perpustakaan (Bisa Dijalanin User!) */}
        {[3.52, 7.12].map((py) => (
          <group key={`lib-slab-${py}`}>
            <mesh position={[-17.0, py, 1.15]} receiveShadow castShadow>
              <boxGeometry args={[6.2, 0.24, 10.4]} />
              <meshStandardMaterial color={PALETTE.white} roughness={0.6} />
            </mesh>
            {/* Balkon Lantai 2 & 3 di Sisi Timur Perpustakaan (x: -14.0 .. -11.5, z: -4.0 .. 6.2) */}
            <mesh position={[-12.75, py, 1.15]} receiveShadow castShadow>
              <boxGeometry args={[2.5, 0.22, 10.3]} />
              <meshStandardMaterial color={PALETTE.white} roughness={0.6} />
            </mesh>
            <mesh position={[-11.55, py + 0.04, 1.15]}>
              <boxGeometry args={[0.24, 0.3, 10.3]} />
              <meshStandardMaterial color={PALETTE.terracotta} roughness={0.6} />
            </mesh>
            <BalconyRailing length={10.2} position={[-11.55, py + 0.22, 1.15]} rotationY={Math.PI / 2} />
            <BalconyRailing length={2.5} position={[-12.75, py + 0.22, 6.2]} />
          </group>
        ))}
        {/* Lantai Perpustakaan Bawah (Jelas Berbeda dengan Halaman) */}
        <mesh rotation-x={-Math.PI / 2} position={[-17.0, 0.04, 1.15]} receiveShadow>
          <planeGeometry args={[6.0, 10.2]} />
          <meshStandardMaterial color={PALETTE.corridorTile} roughness={0.5} />
        </mesh>
        {/* Pagar Pengaman Lantai 2, 3 & Rooftop Atas Perpustakaan */}
        <BalconyRailing length={10.2} position={[-19.7, 3.7, 1.15]} rotationY={Math.PI / 2} />
        <BalconyRailing length={10.2} position={[-19.7, 7.3, 1.15]} rotationY={Math.PI / 2} />
        <BalconyRailing length={10.2} position={[-19.7, 11.55, 1.15]} rotationY={Math.PI / 2} />
        <BalconyRailing length={6.0} position={[-17.0, 11.55, 6.2]} />
        {/* Atap Penutup Lantai 3 Perpustakaan (di atas y=11.55 terbuka sebagai Rooftop!) */}
        <mesh position={[-17.0, 11.35, 1.15]} castShadow receiveShadow>
          <boxGeometry args={[6.4, 0.4, 10.7]} />
          <meshStandardMaterial color={PALETTE.peachDark} />
        </mesh>
        {/* Interior Perpustakaan Bookflix di dalam Sayap Kiri */}
        <ClassroomInterior centerX={-17.0} y={0} zCenter={0.25} roomType="library" />
        <RoomLabelSign label="PERPUSTAKAAN" position={[-13.75, 2.7, -0.15]} rotationY={Math.PI / 2} />

        {/* Papan "YAYASAN AL HANIF / NPSN" (Logo Yayasan Kiri Atas & Logo SMAIT Kanan Atas) di Atas Papan VISI */}
        <mesh position={[-17.0, 6.2, 6.46]}>
          <planeGeometry args={[5.2, 2.2]} />
          <meshStandardMaterial map={yayasanSignTex} />
        </mesh>

        {/* Papan "VISI SMAIT AL HANIF" di Dinding Samping Saung (Tanpa Logo) */}
        <mesh position={[-17.0, 4.15, 6.46]}>
          <planeGeometry args={[5.2, 1.3]} />
          <meshStandardMaterial map={smaitSignTex} />
        </mesh>
      </group>

      {/* 3B. SAYAP KANAN PANJANG U-SHAPE (Dirapatkan ke x: 4..10, z: -4..32 + Dinding Penutup Utara & Pagar Rooftop Atas AULA) */}
      <group>
        {/* Dinding Penutup Utara Sayap Kanan (Hanya di Timur Tangga Kanan x: 7.2..10.0, z = -3.95 agar Akses Tangga di Kiri Etalase Terbuka!) */}
        <mesh position={[8.6, 5.6, -3.95]} castShadow receiveShadow>
          <boxGeometry args={[2.8, 11.4, 0.35]} />
          <meshStandardMaterial color={PALETTE.peach} roughness={0.7} />
        </mesh>
        <mesh position={[9.8, 5.6, 14]} castShadow receiveShadow>
          <boxGeometry args={[0.4, 11.2, 36]} />
          <meshStandardMaterial color={PALETTE.peach} roughness={0.7} />
        </mesh>
        <mesh position={[7, 11.35, 14]} castShadow>
          <boxGeometry args={[6.2, 0.4, 36]} />
          <meshStandardMaterial color={PALETTE.peachDark} />
        </mesh>
        {/* Pagar Pengaman Rooftop Atas AULA (y = 11.55) */}
        <BalconyRailing length={35.8} position={[4.05, 11.55, 14.0]} rotationY={Math.PI / 2} />
        <BalconyRailing length={35.8} position={[9.8, 11.55, 14.0]} rotationY={Math.PI / 2} />
        <BalconyRailing length={5.8} position={[6.9, 11.55, 31.8]} />
        {/* Fasad Lantai 2 & 3 Sayap Kanan (x = 4.0) dengan Pintu Terbuka di z = 22.0 menuju Lab Komputer & AULA */}
        <mesh position={[4.0, 7.2, 8.1]} castShadow>
          <boxGeometry args={[0.3, 7.2, 24.2]} />
          <meshStandardMaterial color={PALETTE.peach} roughness={0.7} />
        </mesh>
        <mesh position={[4.0, 7.2, 27.9]} castShadow>
          <boxGeometry args={[0.3, 7.2, 8.2]} />
          <meshStandardMaterial color={PALETTE.peach} roughness={0.7} />
        </mesh>
        <mesh position={[4.0, 6.55, 22.0]} castShadow>
          <boxGeometry args={[0.3, 1.3, 3.6]} />
          <meshStandardMaterial color={PALETTE.peach} />
        </mesh>
        <mesh position={[4.0, 10.15, 22.0]} castShadow>
          <boxGeometry args={[0.3, 1.3, 3.6]} />
          <meshStandardMaterial color={PALETTE.peach} />
        </mesh>

        {/* Pelat Balkon Lantai 2 & Lantai 3 Sayap Kanan (x: 1.5 .. 4.0, z: -4 .. 32) */}
        {[3.52, 7.12].map((sy) => (
          <mesh key={`ew-balc-${sy}`} position={[2.75, sy, 14]} receiveShadow castShadow>
            <boxGeometry args={[2.5, 0.24, 36]} />
            <meshStandardMaterial color={PALETTE.white} roughness={0.7} />
          </mesh>
        ))}

        {/* Pilar Biru & Lis Terakota */}
        <mesh position={[3.95, 5.6, 31.7]} castShadow>
          <boxGeometry args={[0.6, 11.2, 0.6]} />
          <meshStandardMaterial color={PALETTE.blue} />
        </mesh>
        <mesh position={[1.55, 3.6, 14]}>
          <boxGeometry args={[0.25, 0.35, 36]} />
          <meshStandardMaterial color={PALETTE.terracotta} />
        </mesh>
        <mesh position={[1.55, 7.2, 14]}>
          <boxGeometry args={[0.25, 0.35, 36]} />
          <meshStandardMaterial color={PALETTE.terracotta} />
        </mesh>
        <BalconyRailing length={35} position={[1.55, 3.8, 14]} rotationY={Math.PI / 2} />
        <BalconyRailing length={35} position={[1.55, 7.4, 14]} rotationY={Math.PI / 2} />

        {/* Dinding Lantai 1 Sayap Kanan (x = 4.0) */}
        <mesh position={[4.0, 1.8, -0.1]} castShadow>
          <boxGeometry args={[0.28, 3.6, 7.8]} />
          <meshStandardMaterial color={PALETTE.peach} />
        </mesh>
        {[7.0, 12.0, 17.0, 22.0, 27.0].map((wz) => (
          <group key={`ew-${wz}`}>
            <mesh position={[4.0, 1.8, wz]} castShadow>
              <boxGeometry args={[0.28, 3.6, 3.5]} />
              <meshStandardMaterial color={PALETTE.peach} />
            </mesh>
            <mesh position={[6.9, 1.8, wz]} castShadow>
              <boxGeometry args={[5.8, 3.6, 0.25]} />
              <meshStandardMaterial color={PALETTE.peach} />
            </mesh>
          </group>
        ))}
        <mesh position={[4.0, 1.8, 31.1]} castShadow>
          <boxGeometry args={[0.28, 3.6, 1.8]} />
          <meshStandardMaterial color={PALETTE.peach} />
        </mesh>
        <mesh position={[7.0, 1.8, 31.9]} castShadow>
          <boxGeometry args={[6.0, 3.6, 0.28]} />
          <meshStandardMaterial color={PALETTE.peach} />
        </mesh>
        {[
          [4.5, 'KANTOR GURU'],
          [9.5, 'RUANG BK'],
          [14.5, 'TOILET LT. 1'],
          [19.5, 'RUANG TU'],
          [24.5, 'RUANG KEPSEK'],
          [29.5, 'RUANG LAJNAH'],
        ].map(([dz, label]) => (
          <group key={label}>
            <mesh position={[4.0, 2.95, dz]} castShadow>
              <boxGeometry args={[0.28, 1.3, 1.5]} />
              <meshStandardMaterial color={PALETTE.peach} />
            </mesh>
            <RoomLabelSign label={label} position={[3.83, 2.65, dz]} />
          </group>
        ))}
        <EastWingInteriors />
        <LabKomputerLantai2 />
        <AulaLantai3 />
      </group>

      {/* 3C. GEDUNG SMP DI SELATAN (z: 34..39) */}
      <mesh position={[-4, 3.6, 36.5]} castShadow receiveShadow>
        <boxGeometry args={[30, 7.2, 5]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.8} />
      </mesh>

      {/* 3D. 2 SAUNG DIGESER MENJAUH DARI GEDUNG PERPUSTAKAAN (Tidak Nempel!) & TIANG BENDERA */}
      <WoodenSaung position={[-17.5, 0, 10.2]} />
      <WoodenSaung position={[-17.5, 0, 14.0]} />
      <group position={[-13.2, 0, 14.6]}>
        <mesh position={[0, 3.5, 0]}>
          <cylinderGeometry args={[0.05, 0.07, 7, 8]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.5} />
        </mesh>
        <mesh position={[0.45, 6.5, 0]}>
          <boxGeometry args={[0.9, 0.3, 0.04]} />
          <meshStandardMaterial color="#dc2626" />
        </mesh>
        <mesh position={[0.45, 6.2, 0]}>
          <boxGeometry args={[0.9, 0.3, 0.04]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
      </group>

      {/* 3E. KANTIN SMA (Di Belakang Tabus), LORONG OB/EX-BK/UKS/CUCI PIRING, LAPANGAN, PARKIR GURU/SISWA & ASRAMA */}
      <BackAndSideFacilities />
      {/* Kantin SMA & Parkir Motor di Belakang Gedung Utama Utara (x: -8..8) */}
      <BackCanteen position={[-2.0, 0, -18.0]} />
      <StudentMotoParking position={[6.5, 0, -18.5]} />
      <AsramaBuilding position={[1, 0, -27.5]} />

      {/* 4. PAPAN TUJUAN & PAPAN MISI SMAIT (Menempel Rapi di Tiang Biru Kiri x=-13.0 & Kanan x=+3.6) */}
      <mesh position={[-13.0, 1.55, -3.45]}>
        <planeGeometry args={[1.15, 2.35]} />
        <meshStandardMaterial map={tujuanSignTex} />
      </mesh>
      <mesh position={[3.6, 1.55, -3.45]}>
        <planeGeometry args={[1.15, 2.35]} />
        <meshStandardMaterial map={misiSignTex} />
      </mesh>

      {/* Lemari Kaca Piala Prestasi & Kotak Saran Aspirasi (Setelah Berbelok dari Tangga Kanan di x=3.65) */}
      <group position={[3.65, 0, -1.8]} rotation-y={-Math.PI / 2}>
        <mesh position={[0, 1.15, 0]} castShadow>
          <boxGeometry args={[2.2, 2.2, 0.45]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.3} />
        </mesh>
        <mesh position={[0, 1.15, 0.18]}>
          <boxGeometry args={[2.0, 2.0, 0.12]} />
          <meshStandardMaterial color="#e0f2fe" transparent opacity={0.45} />
        </mesh>
        {[-0.7, -0.35, 0, 0.35, 0.7].map((tx) => (
          <group key={tx} position={[tx, 0, 0.04]}>
            <mesh position={[0, 1.55, 0]}>
              <cylinderGeometry args={[0.07, 0.05, 0.28, 10]} />
              <meshStandardMaterial color="#f59e0b" metalness={0.7} roughness={0.2} />
            </mesh>
            <mesh position={[0, 0.95, 0]}>
              <cylinderGeometry args={[0.08, 0.05, 0.32, 10]} />
              <meshStandardMaterial color="#fbbf24" metalness={0.7} roughness={0.2} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Kotak Kecil Saran & Aspirasi Sekolah */}
      <group position={[3.72, 1.25, 0.15]}>
        <mesh castShadow>
          <boxGeometry args={[0.25, 0.48, 0.42]} />
          <meshStandardMaterial color="#0284c7" roughness={0.4} />
        </mesh>
        <mesh position={[-0.13, 0.14, 0]}>
          <boxGeometry args={[0.02, 0.04, 0.24]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
      </group>

      {/* Kotak Wakaf Pesantren Al-Hanif & Infaq Masjid Imam An-Nawawi */}
      <mesh position={[3.65, 0.55, 1.1]} castShadow>
        <boxGeometry args={[0.55, 1.1, 0.75]} />
        <meshStandardMaterial color="#0284c7" roughness={0.4} />
      </mesh>
      <mesh position={[3.65, 1.25, 1.1]}>
        <boxGeometry args={[0.08, 0.35, 0.75]} />
        <meshStandardMaterial color="#facc15" />
      </mesh>

      {/* Papan Berdiri BUDAYA MUTU SHOLIHAH di Depan Antara TOILET LT. 1 (z=14.5) dan RUANG TU (z=19.5) */}
      <group position={[2.2, 0, 17.0]} rotation-y={-Math.PI / 2 - 0.15}>
        <mesh position={[-0.9, 1.1, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 2.2, 8]} />
          <meshStandardMaterial color="#1e3a8a" />
        </mesh>
        <mesh position={[0.9, 1.1, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 2.2, 8]} />
          <meshStandardMaterial color="#1e3a8a" />
        </mesh>
        <mesh position={[0, 1.45, 0]} castShadow>
          <boxGeometry args={[2.0, 2.5, 0.1]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
        <mesh position={[0, 1.45, 0.06]}>
          <planeGeometry args={[1.9, 2.4]} />
          <meshStandardMaterial map={sholihahTex} />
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

      {/* Pohon Palem Halaman (Jauh dari Saung) */}
      {[-7.5, 15.8].map((px, i) => (
        <group key={px} position={[px, 0, i === 0 ? 13.5 : 7.5]}>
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
