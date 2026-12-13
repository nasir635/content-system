'use client'
import { create } from 'zustand'
import { setPaletteOverride, type Palette } from './profiles'

export interface PalState {
  mode: 'auto' | 'custom' | 'default'
  auto?: Palette & { sig: string; at: string; count: number; hues: number[]; source: 'instagram' }
  custom?: Palette
  updatedAt?: string
}

// rev bumps whenever a profile's colours actually change; ThemeApplier re-applies and plays the colour wash.
export const usePaletteRev = create<{ rev: number; wash: { color: string; key: number } | null }>(() => ({ rev: 0, wash: null }))

export const effectivePalette = (d: PalState | null | undefined): Palette | null =>
  !d ? null : d.mode === 'custom' && d.custom ? d.custom : d.mode === 'auto' && d.auto ? d.auto : null

export function applyPalette(profileId: string, d: PalState | null | undefined) {
  const eff = effectivePalette(d)
  const changed = setPaletteOverride(profileId, eff ? { primary: eff.primary, dominant: eff.dominant, light: eff.light, dark: eff.dark, accent1: eff.accent1, accent2: eff.accent2, names: eff.names } : null)
  if (changed) usePaletteRev.setState(s => ({ rev: s.rev + 1, wash: eff ? { color: eff.primary, key: s.rev + 1 } : null }))
}
