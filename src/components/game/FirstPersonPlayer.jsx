import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useKeyboardControls } from '@react-three/drei'
import * as THREE from 'three'
import { PLAYER } from '../../config/controls'
import { BOUNDS } from '../../config/track'
import { player, resetPlayer } from '../../game/playerState'
import { useGameStore } from '../../store/gameStore'

/* ------------------------------------------------------------------
 * First-Person POV Controller (Bebas Halangan / Bebas Layar Hijau)
 * - Kamera berada tepat di posisi mata pemain sendiri menyusuri lintasan.
 * - Tanpa meletakkan objek billboard / name tag di depan lensa kamera pemain.
 * - Berjalan di koridor lurus (Level 1-4) atau Arena Terbuka (Level 5).
 * - Pandangan bersih, lurus menyusuri lintasan masjid.
 * ------------------------------------------------------------------ */
const STAND_EYE_Y = 1.6
const CROUCH_EYE_Y = 0.95
const DEFAULT_PITCH = 0 // Tepat sejajar lantai (tidak mendongak/dangak)

const _lookTarget = new THREE.Vector3()
const NO_INPUT = { forward: false, backward: false, left: false, right: false, jump: false, crouch: false }

/** Menghitung ketinggian lantai / anak tangga di Kampus Putri SMAIT Al Hanif (Lt 1 <-> Lt 2 <-> Lt 3 <-> Rooftop) */
function getAlHanifFloorHeight(x, z, currentY) {
  // 1. Cek Zona Tangga di Pojok Kanan Perpustakaan (x: -17.2..-14.0, z: -7.5..-4.0) & Pojok Kiri Etalase (x: 4.0..7.2, z: -7.5..-4.0)
  if (x >= -17.2 && x <= -14.0) {
    const tIn = THREE.MathUtils.clamp((-14.0 - x) / 3.0, 0, 1)
    const tOut = 1 - tIn
    if (z >= -5.2 && z <= -4.0 && currentY < 4.5) return tIn * 3.6
    if (z >= -6.4 && z < -5.2 && currentY >= 2.4 && currentY < 8.1) return 3.6 + tOut * 3.6
    if (z >= -7.6 && z < -6.4 && currentY >= 6.0) return 7.2 + tIn * 4.35
  }

  if (x >= 4.0 && x <= 7.2) {
    const tIn = THREE.MathUtils.clamp((x - 4.0) / 3.0, 0, 1)
    const tOut = 1 - tIn
    if (z >= -5.2 && z <= -4.0 && currentY < 4.5) return tIn * 3.6
    if (z >= -6.4 && z < -5.2 && currentY >= 2.4 && currentY < 8.1) return 3.6 + tOut * 3.6
    if (z >= -7.6 && z < -6.4 && currentY >= 6.0) return 7.2 + tIn * 4.35
  }

  // 2. Pelat Datar Rooftop (Utara + Atas Tangga + Atas Perpustakaan + Atas AULA)
  if (
    currentY >= 10.2 &&
    ((x >= -14.0 && x <= 4.0 && z >= -12.7 && z <= -3.9) ||
      (x >= -17.3 && x <= -13.9 && z >= -7.6 && z <= -3.9) ||
      (x >= 4.0 && x <= 7.3 && z >= -7.6 && z <= -3.9) ||
      (x >= -20.0 && x <= -13.9 && z >= -4.0 && z <= 6.1) ||
      (x >= 4.0 && x <= 9.8 && z >= -4.0 && z <= 31.8))
  ) {
    return 11.55
  }

  // 3. Pelat Datar Lantai 3 (Utara + Atas & Balkon Perpustakaan + Sayap Kanan menuju AULA)
  if (
    currentY >= 6.0 &&
    ((x >= -14.0 && x <= 4.0 && z >= -12.4 && z <= -3.95) ||
      (x >= -19.9 && x <= -11.5 && z >= -4.0 && z <= 6.0) ||
      (x >= -17.3 && x <= -13.9 && z >= -7.6 && z <= -3.9) ||
      (x >= 1.5 && x <= 9.5 && z >= -7.6 && z <= 32.0))
  ) {
    return 7.2
  }

  // 4. Pelat Datar Lantai 2 (Utara + Atas & Balkon Perpustakaan + Sayap Kanan menuju LAB KOMPUTER)
  if (
    currentY >= 2.4 &&
    ((x >= -14.0 && x <= 4.0 && z >= -12.4 && z <= -3.95) ||
      (x >= -19.9 && x <= -11.5 && z >= -4.0 && z <= 6.0) ||
      (x >= -17.3 && x <= -13.9 && z >= -7.6 && z <= -3.9) ||
      (x >= 1.5 && x <= 9.5 && z >= -7.6 && z <= 32.0))
  ) {
    return 3.6
  }

  return 0
}

/** Batas gerak aman di Kampus Putri SMAIT Al Hanif (Tangga di kanan Perpus & kiri Etalase, Balkon Lt2/3 atas Perpus, Rooftop AULA) */
function clampAlHanifPosition(prevX, prevZ, rawNextX, rawNextZ, currentY = 0) {
  // Jika di Rooftop (y >= 10.2)
  if (currentY >= 10.2) {
    if (rawNextX <= -13.9) {
      return [
        THREE.MathUtils.clamp(rawNextX, -19.8, -13.9),
        THREE.MathUtils.clamp(rawNextZ, -7.4, 5.9),
      ]
    }
    if (rawNextX >= 3.9) {
      return [
        THREE.MathUtils.clamp(rawNextX, 3.9, 9.6),
        THREE.MathUtils.clamp(rawNextZ, -7.4, 31.6),
      ]
    }
    return [
      THREE.MathUtils.clamp(rawNextX, -13.9, 4.0),
      THREE.MathUtils.clamp(rawNextZ, -12.5, -4.0),
    ]
  }

  // Jika di Lantai 2 atau Lantai 3 (y >= 2.4)
  if (currentY >= 2.4) {
    // Area Tangga Kiri (kanan Perpus) & Balkon/Lantai Atas Perpustakaan (x <= -11.6, z: -7.4 .. 6.0)
    if (rawNextX <= -11.6 && rawNextZ >= -7.4 && rawNextZ <= 6.0) {
      if (rawNextZ < -4.0) {
        return [
          THREE.MathUtils.clamp(rawNextX, -17.1, -11.6),
          THREE.MathUtils.clamp(rawNextZ, -7.4, -4.0),
        ]
      }
      return [
        THREE.MathUtils.clamp(rawNextX, -19.8, -11.6),
        THREE.MathUtils.clamp(rawNextZ, -4.0, 5.8),
      ]
    }

    // Area Tangga Kanan (kiri Etalase) & Sayap Kanan (x >= 1.5, z >= -7.4)
    if (rawNextX >= 1.5 && rawNextZ >= -7.4) {
      const rx = THREE.MathUtils.clamp(rawNextX, 1.5, 9.4)
      const rz = THREE.MathUtils.clamp(rawNextZ, -7.4, 31.6)
      if (rz <= -3.9 && rx >= 3.9) {
        return [THREE.MathUtils.clamp(rx, 3.9, 7.1), THREE.MathUtils.clamp(rz, -7.4, -4.0)]
      }
      const inUpperDoor = rz >= 20.2 && rz <= 23.8
      if (rx >= 3.85 && prevX < 3.85 && !inUpperDoor) return [3.75, rz]
      if (rx < 3.95 && prevX >= 3.95 && !inUpperDoor) return [4.05, rz]
      if (rx >= 3.95 && rz < 20.0) return [3.75, rz]
      return [rx, rz]
    }

    const nextX = THREE.MathUtils.clamp(rawNextX, -13.9, 3.8)
    const nextZ = THREE.MathUtils.clamp(rawNextZ, -12.3, -4.05)

    if (nextZ >= -6.1) return [nextX, nextZ]

    const inDoorA = nextX >= -6.6 && nextX <= -5.2
    const inDoorB = nextX >= -1.6 && nextX <= -0.2
    if (prevZ >= -6.1 && !(inDoorA || inDoorB)) return [nextX, -6.1]

    let finalZ = nextZ
    if (prevZ < -6.8 && finalZ >= -6.8 && !(inDoorA || inDoorB)) finalZ = -6.8
    return [nextX, finalZ]
  }

  const nextX = THREE.MathUtils.clamp(rawNextX, -35.5, 9.5)
  const nextZ = THREE.MathUtils.clamp(rawNextZ, -27.5, 32.8)

  // Area belakang sekolah & samping kiri (z <= -13.1)
  if (nextZ <= -13.1) {
    if (prevZ <= -13.1 && nextZ > -13.1 && ((nextX >= -3.0 && nextX <= -1.0) || (nextX >= -13.5 && nextX <= -11.4))) {
      return [nextX, nextZ]
    }
    return [THREE.MathUtils.clamp(nextX, -35.5, 9.5), nextZ]
  }

  // Area Lapangan Olahraga & Parkiran Guru di samping kiri (x <= -20.5, z: -13.1 .. 6.2)
  if (nextX <= -20.5 && nextZ <= 6.2) {
    return [nextX, nextZ]
  }

  // Area Tangga Kiri & Ruang OB di kanan Perpustakaan (x: -17.1 .. -14.0, z: -7.4 .. -4.0)
  if (nextX <= -13.9 && nextZ >= -7.4 && nextZ <= -4.0) {
    return [THREE.MathUtils.clamp(nextX, -17.1, -13.9), THREE.MathUtils.clamp(nextZ, -7.4, -4.0)]
  }

  // Area Tangga Kanan di kiri Etalase Prestasi (x: 4.0 .. 7.1, z: -7.4 .. -4.0)
  if (nextX >= 3.9 && nextZ >= -7.4 && nextZ <= -3.8) {
    return [THREE.MathUtils.clamp(nextX, 3.9, 7.1), THREE.MathUtils.clamp(nextZ, -7.4, -3.8)]
  }

  // Area Perpustakaan di Sayap Kiri Lantai 1 (x: -19.8 .. -14.1, z: -3.5 .. 5.9) lewat pintu (z: -1.5 .. 1.2)
  if (nextX < -14.0 && nextZ < 6.2 && nextZ >= -3.8) {
    const inLibDoor = nextZ >= -1.6 && nextZ <= 1.3
    if (prevX >= -14.0 && !inLibDoor) return [-13.95, nextZ]
    return [THREE.MathUtils.clamp(nextX, -19.8, -14.0), THREE.MathUtils.clamp(nextZ, -3.5, 5.9)]
  }

  // Area Saung di sisi kiri luar (x < -13.5, z >= 6.2)
  if (nextX < -13.5 && nextZ >= 6.2) {
    return [THREE.MathUtils.clamp(nextX, -26.0, -13.5), THREE.MathUtils.clamp(nextZ, 6.2, 32.8)]
  }

  // Jika berada di luar atau di koridor depan kelas (z >= -6.1), bebas bergerak di halaman U-shape
  if (nextZ >= -6.1 && nextX < 3.9) {
    return [THREE.MathUtils.clamp(nextX, -19.8, 3.85), nextZ]
  }

  // Sayap Kanan Panjang (x >= 3.9, z: 2.0 .. 32.0): 6 ruangan (Kantor Guru+Wakasek, BK, Toilet, TU, Kepsek, Lajnah)
  if (nextX >= 3.9 && nextZ >= 2.0 && nextZ <= 32.2) {
    const eastDoors = [4.5, 9.5, 14.5, 19.5, 24.5, 29.5]
    const inEastDoor = eastDoors.some((dz) => Math.abs(nextZ - dz) <= 0.75)
    if (prevX < 3.9 && !inEastDoor) return [3.8, nextZ]
    let finalZ = nextZ
    for (const wz of [7, 12, 17, 22, 27]) {
      if (prevZ < wz - 0.2 && finalZ >= wz - 0.2) finalZ = wz - 0.25
      else if (prevZ > wz + 0.2 && finalZ <= wz + 0.2) finalZ = wz + 0.25
    }
    if (prevX >= 4.1 && nextX < 4.1 && !inEastDoor) return [4.15, finalZ]
    return [THREE.MathUtils.clamp(nextX, 3.9, 9.4), finalZ]
  }

  // Di dalam Lab Tata Busana (x: -11.4..-1.0) & Lab Tata Boga (x: -1.0..3.7) + Lorong Kiri (x: -13.6..-11.4)
  const inDoorA = nextX >= -6.6 && nextX <= -5.2
  const inDoorB = nextX >= -1.6 && nextX <= -0.2
  const inLeftHallway = nextX >= -13.6 && nextX <= -11.4
  const inBackDoor = (nextX >= -3.0 && nextX <= -1.0) || inLeftHallway

  if (prevZ >= -6.1 && !(inDoorA || inDoorB || inLeftHallway)) {
    return [THREE.MathUtils.clamp(nextX, -13.6, 3.7), -6.1]
  }

  let finalX = THREE.MathUtils.clamp(nextX, -13.6, 3.7)
  if (prevX < -1.2 && finalX >= -1.2) finalX = -1.25
  else if (prevX > -0.8 && finalX <= -0.8) finalX = -0.75

  let finalZ = nextZ
  if (!inBackDoor && finalZ < -12.4) finalZ = -12.4
  if (prevZ < -6.8 && finalZ >= -6.8 && !(inDoorA || inDoorB || inLeftHallway)) finalZ = -6.8

  return [finalX, finalZ]
}

export default function FirstPersonPlayer({ shields = 0 }) {
  const [, getKeys] = useKeyboardControls()
  const { gl } = useThree()
  const canvasRef = useRef(null)
  const currentLevel = useGameStore((s) => s.currentLevel)
  const isLevel5 = currentLevel === 5
  const isLevel6 = currentLevel === 6

  // Sudut pandang kamera (yaw & pitch)
  const look = useRef({
    yaw: 0,
    pitch: DEFAULT_PITCH,
    isMouseDragging: false,
    lastMouseX: 0,
    lastMouseY: 0,
    isTouchDragging: false,
    lastTouchX: 0,
    lastTouchY: 0,
  })

  const sim = useRef({
    x: 0,
    y: 0,
    z: isLevel5 ? 18 : isLevel6 ? 15 : 0,
    vy: 0,
    grounded: true,
    jumpHeld: false,
    stride: 0,
    phase: 0,
  })

  useEffect(() => {
    canvasRef.current = gl?.domElement || document.querySelector('canvas')
    resetPlayer()
    if (isLevel5) {
      sim.current.x = 0
      sim.current.z = 18
      player.x = 0
      player.z = 18
    } else if (isLevel6) {
      sim.current.x = 0
      sim.current.z = 15
      player.x = 0
      player.z = 15
    } else {
      sim.current.x = 0
      sim.current.z = 0
      player.x = 0
      player.z = 0
    }

    // 1. Double Click (Klik 2x) untuk mengaktifkan / menonaktifkan Kontrol 360° Mouse di Laptop/Desktop
    const handleDoubleClick = (e) => {
      if (useGameStore.getState().phase !== 'playing') return
      if (
        e?.target?.closest &&
        e.target.closest('button:not([data-pointerlock]), input, select, textarea, [role="dialog"]')
      ) {
        return
      }
      const canvas = canvasRef.current || document.querySelector('canvas') || document.body
      if (!document.pointerLockElement) {
        try {
          const res = canvas.requestPointerLock?.()
          if (res && typeof res.catch === 'function') {
            res.catch(() => { })
          }
        } catch {
          // ignore
        }
      } else {
        document.exitPointerLock?.()
      }
    }

    // 2. Pergerakan Mouse Laptop: Pointer Lock (movementX/Y) & Fallback Mouse Drag Bebas 360°
    const onMouseMove = (e) => {
      const isLocked = Boolean(document.pointerLockElement)

      if (isLocked) {
        const mx = e.movementX ?? e.mozMovementX ?? e.webkitMovementX ?? 0
        const my = e.movementY ?? e.mozMovementY ?? e.webkitMovementY ?? 0

        const sensitivity = 0.0024
        look.current.yaw -= mx * sensitivity
        look.current.pitch = THREE.MathUtils.clamp(
          look.current.pitch - my * sensitivity,
          DEFAULT_PITCH - 0.75,
          DEFAULT_PITCH + 0.75,
        )
      } else if (look.current.isMouseDragging) {
        const dx = e.clientX - look.current.lastMouseX
        const dy = e.clientY - look.current.lastMouseY
        look.current.lastMouseX = e.clientX
        look.current.lastMouseY = e.clientY

        const sensitivity = 0.0035
        look.current.yaw -= dx * sensitivity
        look.current.pitch = THREE.MathUtils.clamp(
          look.current.pitch - dy * sensitivity,
          DEFAULT_PITCH - 0.75,
          DEFAULT_PITCH + 0.75,
        )
      }
    }

    const onMouseDown = (e) => {
      if (useGameStore.getState().phase !== 'playing') return
      if (e.button !== 0) return
      if (document.pointerLockElement) return
      if (
        e.target?.closest &&
        e.target.closest('button, input, select, textarea, [role="dialog"]')
      ) {
        return
      }
      look.current.isMouseDragging = true
      look.current.lastMouseX = e.clientX
      look.current.lastMouseY = e.clientY
    }

    const onMouseUp = () => {
      look.current.isMouseDragging = false
    }

    // 3. Touch Drag 360° di Layar HP/Tablet (tanpa memerlukan Pointer Lock)
    const touchLookId = { current: null }

    const onTouchStart = (e) => {
      if (useGameStore.getState().phase !== 'playing') return
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i]
        const target = document.elementFromPoint(t.clientX, t.clientY)
        if (
          target?.closest &&
          target.closest('button, input, select, textarea, [role="button"], [role="dialog"], a, .pointer-events-auto, [data-no-drag]')
        ) {
          continue
        }
        if (touchLookId.current === null) {
          touchLookId.current = t.identifier
          look.current.isTouchDragging = true
          look.current.lastTouchX = t.clientX
          look.current.lastTouchY = t.clientY
          break
        }
      }
    }

    const onTouchMove = (e) => {
      if (useGameStore.getState().phase !== 'playing') return
      if (touchLookId.current === null) return
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i]
        if (t.identifier === touchLookId.current) {
          const dx = t.clientX - look.current.lastTouchX
          const dy = t.clientY - look.current.lastTouchY
          look.current.lastTouchX = t.clientX
          look.current.lastTouchY = t.clientY

          const touchSensitivity = 0.0052
          look.current.yaw -= dx * touchSensitivity
          look.current.pitch = THREE.MathUtils.clamp(
            look.current.pitch - dy * touchSensitivity,
            DEFAULT_PITCH - 0.75,
            DEFAULT_PITCH + 0.75,
          )

          if (e.cancelable) {
            e.preventDefault()
          }
          break
        }
      }
    }

    const onTouchEnd = (e) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === touchLookId.current) {
          touchLookId.current = null
          look.current.isTouchDragging = false
          break
        }
      }
    }

    // 4. Update status pointer lock
    const onPointerLockChange = () => {
      const isLocked = Boolean(
        document.pointerLockElement && document.pointerLockElement === canvasRef.current,
      )
      useGameStore.getState().setPointerLocked(isLocked)
    }

    // Tombol 'F' untuk menembak air di Level 5, tombol 'E' untuk naik/turun motor di Level 6
    const onKeyDown = (e) => {
      if ((e.key === 'f' || e.key === 'F') && isLevel5) {
        useGameStore.getState().shootWater()
      } else if ((e.key === 'e' || e.key === 'E') && isLevel6) {
        useGameStore.getState().toggleRideMoto()
      }
    }

    const canvas = gl?.domElement
    if (canvas) {
      canvas.addEventListener('dblclick', handleDoubleClick)
    }
    window.addEventListener('dblclick', handleDoubleClick)
    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mousedown', onMouseDown)
    window.addEventListener('mouseup', onMouseUp)
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: false })
    window.addEventListener('touchend', onTouchEnd, { passive: true })
    window.addEventListener('touchcancel', onTouchEnd, { passive: true })
    document.addEventListener('pointerlockchange', onPointerLockChange)
    window.addEventListener('keydown', onKeyDown)

    return () => {
      if (canvas) {
        canvas.removeEventListener('dblclick', handleDoubleClick)
      }
      window.removeEventListener('dblclick', handleDoubleClick)
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mousedown', onMouseDown)
      window.removeEventListener('mouseup', onMouseUp)
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('touchend', onTouchEnd)
      window.removeEventListener('touchcancel', onTouchEnd)
      document.removeEventListener('pointerlockchange', onPointerLockChange)
      window.removeEventListener('keydown', onKeyDown)

      if (typeof document !== 'undefined' && document.pointerLockElement) {
        document.exitPointerLock?.()
      }
      useGameStore.getState().setPointerLocked(false)
    }
  }, [isLevel5, isLevel6, gl])

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    const s = sim.current
    const l = look.current
    const store = useGameStore.getState()
    const active = store.phase === 'playing'

    // Gabungkan input
    const k = active && typeof getKeys === 'function' ? getKeys() : NO_INPUT
    const t = active ? store.touch : NO_INPUT
    const joy = active ? store.joystick : { x: 0, y: 0, active: false }

    let dx = Number(k?.right || t?.right) - Number(k?.left || t?.left)
    let dz = Number(k?.backward || t?.backward) - Number(k?.forward || t?.forward)

    if (joy?.active) {
      dx += joy.x
      dz += joy.y
    }

    const jump = active && (k?.jump || t?.jump)
    const crouch = active && (k?.crouch || t?.crouch)

    if (active) player.time += dt

    /* ---------- Gerak horizontal 360° SELALU searah pandangan kamera ---------- */
    const len = Math.hypot(dx, dz)
    const moving = len > 0.02
    const isRidingMoto = isLevel6 && store.isRidingMoto
    const speed = isRidingMoto
      ? PLAYER.walkSpeed * 1.85
      : crouch && s.grounded
      ? PLAYER.crouchSpeed
      : PLAYER.walkSpeed

    if (moving) {
      // Vektor pandangan kamera 360° (Forward & Right)
      const fwdX = Math.sin(l.yaw)
      const fwdZ = -Math.cos(l.yaw)
      const rightX = -fwdZ // 90° tegak lurus ke kanan
      const rightZ = fwdX

      // dz < 0: Maju (W / joystick atas), dz > 0: Mundur (S / joystick bawah)
      // dx > 0: Kanan (D / joystick kanan), dx < 0: Kiri (A / joystick kiri)
      const inputFwd = -dz
      const inputRight = dx

      const moveWorldX = fwdX * inputFwd + rightX * inputRight
      const moveWorldZ = fwdZ * inputFwd + rightZ * inputRight
      const mLen = Math.hypot(moveWorldX, moveWorldZ)

      if (mLen > 0.01) {
        const normX = moveWorldX / mLen
        const normZ = moveWorldZ / mLen

        if (isLevel5) {
          // Level 5: Arena Terbuka dengan Pembatas Tak Terlihat (Invisible Walls)
          let nextX = s.x + normX * speed * dt
          let nextZ = s.z + normZ * speed * dt

          const distToCenter = Math.hypot(nextX, nextZ)
          const ARENA_RADIUS = 23.8 // Dinding pembatas luar arena
          if (distToCenter > ARENA_RADIUS) {
            nextX = (nextX / distToCenter) * ARENA_RADIUS
            nextZ = (nextZ / distToCenter) * ARENA_RADIUS
          }

          const TOWER_RADIUS = 3.8 // Pembatas menara laser pusat
          if (distToCenter < TOWER_RADIUS) {
            nextX = (nextX / distToCenter) * TOWER_RADIUS
            nextZ = (nextZ / distToCenter) * TOWER_RADIUS
          }

          s.x = nextX
          s.z = nextZ
        } else if (isLevel6) {
          const [cx, cz] = clampAlHanifPosition(
            s.x,
            s.z,
            s.x + normX * speed * dt,
            s.z + normZ * speed * dt,
            s.y,
          )
          s.x = cx
          s.z = cz

          // Otomatis turun motor jika masuk ke dalam gedung/ruangan atau naik tangga
          if (store.isRidingMoto && (s.y > 0.2 || (s.z < -6.0 && s.z >= -13.0 && s.x <= 20.0))) {
            store.setRidingMoto(false)
          }
        } else {
          // Level 1-4: Koridor Lurus Bersih (Clamped to corridor bounds)
          s.x = THREE.MathUtils.clamp(s.x + normX * speed * dt, BOUNDS.minX, BOUNDS.maxX)
          s.z = THREE.MathUtils.clamp(s.z + normZ * speed * dt, BOUNDS.minZ, BOUNDS.maxZ)
        }
      }
    }

    /* ---------- Lompat, Tangga & Gravitasi ---------- */
    const floorY = isLevel6 ? getAlHanifFloorHeight(s.x, s.z, s.y) : 0

    if (jump && !s.jumpHeld && s.grounded) {
      s.vy = PLAYER.jumpVelocity
      s.grounded = false
    }
    s.jumpHeld = jump

    if (s.grounded) {
      // Mengikuti kontur anak tangga saat naik/turun secara mulus
      s.y = THREE.MathUtils.damp(s.y, floorY, 18, dt)
      if (Math.abs(s.y - floorY) < 0.02) s.y = floorY
    } else {
      s.vy -= PLAYER.gravity * dt
      s.y += s.vy * dt
      if (s.y <= floorY) {
        s.y = floorY
        s.vy = 0
        s.grounded = true
      }
    }

    /* ---------- Animasi langkah & Menunduk ---------- */
    const walking = moving && s.grounded
    s.stride = THREE.MathUtils.damp(s.stride, walking ? 1 : 0, 10, dt)
    if (walking) s.phase += dt * speed * 2.8

    player.crouchT = THREE.MathUtils.damp(
      player.crouchT,
      crouch && s.grounded ? 1 : 0,
      14,
      dt,
    )

    const currentEyeY = THREE.MathUtils.lerp(STAND_EYE_Y, CROUCH_EYE_Y, player.crouchT)
    const headBob = Math.sin(s.phase) * 0.005 * s.stride

    /* ---------- Update shared player state ---------- */
    player.x = s.x
    player.y = s.y
    player.z = s.z
    player.yaw = l.yaw

    /* ---------- Kamera POV Orang Pertama ---------- */
    const targetCamY = s.y + currentEyeY + headBob
    s.smoothCamY = THREE.MathUtils.damp(s.smoothCamY ?? targetCamY, targetCamY, 14, dt)
    state.camera.position.set(s.x, s.smoothCamY, s.z)

    const isLocked = Boolean(
      document.pointerLockElement && document.pointerLockElement === canvasRef.current,
    )
    const isInteracting = isLocked || l.isMouseDragging || l.isTouchDragging
    if (!isInteracting) {
      // Jaga kemiringan pitch kamera tetap stabil sejajar lantai secara halus saat tidak sedang mengarahkan
      l.pitch = THREE.MathUtils.damp(l.pitch, DEFAULT_PITCH, 4, dt)
    }

    const forwardDist = 20
    const lookX = s.x + Math.sin(l.yaw) * forwardDist
    const lookY = s.smoothCamY + Math.tan(l.pitch) * forwardDist
    const lookZ = s.z - Math.cos(l.yaw) * forwardDist

    _lookTarget.set(lookX, lookY, lookZ)
    state.camera.lookAt(_lookTarget)
  })

  // Tampilkan cincin perisai melayang di bawah garis pandang saat perisai aktif
  return shields > 0 ? (
    <group position={[player?.x ?? 0, (player?.y ?? 0) + 0.7, (player?.z ?? 0) - 0.5]}>
      <mesh rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.75, 0.02, 16, 32]} />
        <meshBasicMaterial
          color="#38bdf8"
          transparent
          opacity={0.35}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  ) : null
}
