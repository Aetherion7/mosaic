'use client'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Lang } from '@/lib/i18n'
import type { BoardBg, WidgetStyle, WidgetType } from '@/types'

// Eigenes Theme des Nutzers — wie ThemePreset, aber mit freier ID.
// Fehlende cssVars werden beim Anwenden vom Deep-Space-Default aufgefüllt.
export interface CustomTheme {
  id:           string
  name:         string
  cssVars:      Record<string, string>
  bg?:          Partial<BoardBg>
  widgetStyle?: Partial<WidgetStyle>
}

// Eigene Board-Vorlage: nur das Layout (Widget-Typen + Positionen), keine Inhalte.
// Wird über „Als Vorlage speichern" aus einem bestehenden Board erzeugt.
export interface CustomTemplate {
  id:      string
  name:    string
  widgets: { type: WidgetType; col: number; row: number; colSpan: number; rowSpan: number }[]
}

// Eigene, vom Nutzer hochgeladene Schriftart (Einstellungen → Erscheinungsbild
// → Schrift). Nur Metadaten + Blob-Referenz werden persistiert — die
// eigentliche Font-Datei liegt im blobStore (IndexedDB), s. CustomFontLoader.
export interface CustomFont {
  id:      string
  name:    string
  blobRef: string
}

// '' = noch nicht gewählt — zeigt in den Einstellungen ein leeres
// "Choose…"-Auswahlfeld statt eines vorbelegten Anbieters.
export type AiProvider = 'anthropic' | 'openai' | 'gemini' | ''

// Die 5 globalen Single-Key-Shortcuts aus TopBar.tsx (Einstellungen →
// Tastenkürzel → Navigation). Nur diese sind umbelegbar — nicht die
// Ctrl+Z/Y-Konventionen oder die Widget-internen Tastenkürzel (Tabelle,
// Drawboard), die feste, allgemein erwartete Interaktionsmuster sind statt
// einer einzelnen Aktion, die man sinnvoll auf eine andere Taste legen würde.
export type ShortcutAction = 'toggleMode' | 'addWidget' | 'theme' | 'ai' | 'settings' | 'search'
export const DEFAULT_SHORTCUTS: Record<ShortcutAction, string> = {
  toggleMode: 'E', addWidget: 'A', theme: 'T', ai: 'I', settings: 'S', search: 'F',
}

// Eigenes, unabhängiges Set für die Board-Auswahl (Startseite, page.tsx) —
// andere Aktionen als auf einem Board (kein Edit/Ansicht-Modus, kein KI-
// Assistent dort), deshalb ein eigener ShortcutAction-Typ statt Wiederverwendung.
export type HomeShortcutAction = 'newBoard' | 'newFolder' | 'focusSearch' | 'settings'
export const DEFAULT_HOME_SHORTCUTS: Record<HomeShortcutAction, string> = {
  newBoard: 'N', newFolder: 'F', focusSearch: '/', settings: 'S',
}

export interface AppSettings {
  showKbdHints:           boolean
  keyboardShortcuts:      Record<ShortcutAction, string>
  keyboardShortcutsHome:  Record<HomeShortcutAction, string>
  animations:             boolean
  showMinimap:            boolean
  headerStyle:            'default' | 'island'
  programFont:            string   // Schrift der gesamten Oberfläche (Startseite, Einstellungen, Boards ohne eigene Board-Schrift)
  disabledWidgetTypes:    string[]
  customThemes:           CustomTheme[]
  customTemplates:        CustomTemplate[]
  customFonts:            CustomFont[]
  calendarFadePastEvents: boolean
  // ── Widget-Erinnerungen (ReminderScheduler.tsx) — global, nicht pro Widget-
  // Instanz, weil es hier um eine persönliche Gewohnheit geht, nicht um ein
  // einzelnes Board. Bewusst standardmäßig aus: neue Benachrichtigungen
  // sollen nicht überraschend auftauchen, ohne dass man sie angefordert hat.
  waterRemindersEnabled:      boolean
  waterReminderCount:         number   // 3–6, s. WATER_REMINDER_HOURS
  waterReminderMessage:       string   // leer = Standardtext (übersetzt)
  sleepBedtimeReminderEnabled: boolean
  sleepBedtimeReminderTime:    string  // HH:MM
  sleepReminderMessage:        string  // leer = Standardtext (übersetzt)
  statsDisabledTypes:     string[]  // Widget-Typen, deren Statistik-Bereich ausgeblendet ist (task/water/sleep)
  lastThemeId:            string | null
  defaultThemeId:         string   // Theme für neu erstellte Boards
  // Look der Board-Übersicht (Startseite) — unabhängig von den Themes der
  // einzelnen Boards. 'system' folgt prefers-color-scheme des Geräts live.
  homeThemeMode:          'dark' | 'light' | 'system'
  homeAmbient:            boolean  // animierter Website-Hintergrund (Aura) auf der Übersicht
  homeAmbientTiles:       boolean  // dazu: Mosaik-Kacheln, die um den Mauszeiger aufleuchten
  folders:                string[]                 // Existierende Ordner der Board-Übersicht (auch leere)
  folderColors:           Record<string, string>   // Ordnerfarben der Board-Übersicht (Name → Hex)
  hasSeenTutorial:        boolean
  hasSeenHomeTutorial:    boolean
  lastExportAt:           number | null
  language:               Lang
  // ── Desktop (Electron) — s. electron/main.js, ohne Wirkung im Browser ──
  launchAtLogin:           boolean
  keepRunningInBackground: boolean
  hasSeenStartupPrompt:    boolean
  autoUpdateEnabled:       boolean   // aus = main.js prüft/lädt keine Updates automatisch (manuelles Prüfen bleibt möglich)
  // ── KI-Assistent (BYOK — Schlüssel bleibt lokal, s. KONZEPT.md §15) ──
  aiEnabled:              boolean   // aus = Button & Funktion komplett ausgeblendet
  aiProvider:             AiProvider
  aiApiKey:               string
  aiModel:                string   // leer = Default des Providers
  aiBaseUrl:              string   // nur für OpenAI-kompatible Endpunkte
  aiHistoryAutoExpire:    boolean  // an = Chat-Verlauf älter als 1 Monat wird beim App-Start gelöscht (s. aiStore.ts)
}

interface SettingsStore extends AppSettings {
  setSetting:        (patch: Partial<AppSettings>) => void
  toggleWidgetType:  (type: string) => void
  addCustomTheme:    (theme: CustomTheme) => void
  removeCustomTheme: (id: string) => void
  addCustomTemplate:    (tpl: CustomTemplate) => void
  removeCustomTemplate: (id: string) => void
  addCustomFont:        (font: CustomFont) => void
  removeCustomFont:     (id: string) => void
}

export const useSettings = create<SettingsStore>()(
  persist(
    (set) => ({
      showKbdHints:           true,
      keyboardShortcuts:      DEFAULT_SHORTCUTS,
      keyboardShortcutsHome:  DEFAULT_HOME_SHORTCUTS,
      animations:             true,
      showMinimap:            true,
      headerStyle:            'island',
      programFont:            'inter',
      disabledWidgetTypes:    [],
      customThemes:           [],
      customTemplates:        [],
      customFonts:            [],
      calendarFadePastEvents: false,
      waterRemindersEnabled:       false,
      waterReminderCount:          3,
      waterReminderMessage:        '',
      sleepBedtimeReminderEnabled: false,
      sleepBedtimeReminderTime:    '22:00',
      sleepReminderMessage:        '',
      statsDisabledTypes:     [],
      lastThemeId:            null,
      defaultThemeId:         'ocean',
      homeThemeMode:          'system',
      homeAmbient:            false,
      homeAmbientTiles:       true,
      folders:                [],
      folderColors:           {},
      hasSeenTutorial:        false,
      hasSeenHomeTutorial:    false,
      lastExportAt:           null,
      language:               'en',
      launchAtLogin:           false,
      keepRunningInBackground: false,
      hasSeenStartupPrompt:    false,
      autoUpdateEnabled:       true,
      aiEnabled:              true,
      aiProvider:             '',
      aiApiKey:               '',
      aiModel:                '',
      aiBaseUrl:              '',
      aiHistoryAutoExpire:    true,
      setSetting:       (patch) => set(patch),
      toggleWidgetType: (type)  => set(s => ({
        disabledWidgetTypes: s.disabledWidgetTypes.includes(type)
          ? s.disabledWidgetTypes.filter(t => t !== type)
          : [...s.disabledWidgetTypes, type],
      })),
      addCustomTheme:   (theme) => set(s => ({
        customThemes: [...s.customThemes.filter(t => t.id !== theme.id), theme],
      })),
      removeCustomTheme: (id) => set(s => ({
        customThemes: s.customThemes.filter(t => t.id !== id),
        lastThemeId:  s.lastThemeId === id ? null : s.lastThemeId,
      })),
      addCustomTemplate: (tpl) => set(s => ({
        customTemplates: [...s.customTemplates.filter(t => t.id !== tpl.id), tpl],
      })),
      removeCustomTemplate: (id) => set(s => ({
        customTemplates: s.customTemplates.filter(t => t.id !== id),
      })),
      addCustomFont: (font) => set(s => ({
        customFonts: [...s.customFonts.filter(f => f.id !== font.id), font],
      })),
      removeCustomFont: (id) => set(s => ({
        customFonts: s.customFonts.filter(f => f.id !== id),
      })),
    }),
    {
      name: 'planboard-settings',
      // v1: Deep Ocean ist das neue Standard-Theme und die Island-TopBar der
      // Standard-Kopf. Einmalig auch für bestehende Installationen, die noch
      // auf den alten Defaults standen (Deep Space / klassische Leiste).
      version: 1,
      migrate: (persisted: unknown, fromVersion: number) => {
        const s = (persisted ?? {}) as Partial<AppSettings>
        if (fromVersion < 1) {
          if (!s.defaultThemeId || s.defaultThemeId === 'dark') s.defaultThemeId = 'ocean'
          s.headerStyle = 'island'
        }
        return s as AppSettings
      },
    }
  )
)
