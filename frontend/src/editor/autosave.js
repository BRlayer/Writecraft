/**
 * Autosave + recovery orchestration.
 *
 * Timers:
 *   - Debounce (1500ms): after the last change, try to save.
 *   - Safety (30s): if still dirty, save anyway (continuous typing).
 *   - Recovery (30s): if still dirty, POST a recovery file (crash protection).
 *
 * On successful save: clear recovery, mark clean.
 * On 409 conflict: stop timers, invoke onConflict(localContent, currentHash).
 */

import { t } from '../i18n/index.js'


//const DEBOUNCE_MS = 1500
const SAFETY_MS = 30_000
const RECOVERY_MS = 30_000

export class Autosaver {
  /**
   * @param {object} opts
   * @param {() => string} opts.getContent  - returns current Markdown
   * @param {() => string|null} opts.getExpectedHash - returns last known hash
   * @param {() => string|null} opts.getProjectUuid
   * @param {() => string|null} opts.getDocUuid
   * @param {(content: string, expectedHash: string|null) => Promise<{content_hash: string}>} opts.save
   * @param {(content: string) => Promise<void>} opts.writeRecovery
   * @param {() => Promise<void>} opts.clearRecovery
   * @param {(err: {localContent: string, currentHash: string}) => void} opts.onConflict
   * @param {(status: string) => void} opts.onStatus
   * @param {(saved: any) => void} [opts.onSaved]
   */
  constructor(opts) {
    this.opts = opts
    this.dirty = false
    this.saving = false
    //this._debounceHandle = null
    this._safetyHandle = null
    this._recoveryHandle = null
    this._stopped = false
  }

  start() {
    this._stopped = false
    this._safetyHandle = setInterval(() => this._safetyTick(), SAFETY_MS)
    this._recoveryHandle = setInterval(() => this._recoveryTick(), RECOVERY_MS)
  }

  stop() {
    this._stopped = true
    //if (this._debounceHandle) clearTimeout(this._debounceHandle)
    if (this._safetyHandle) clearInterval(this._safetyHandle)
    if (this._recoveryHandle) clearInterval(this._recoveryHandle)
    //this._debounceHandle = null
    this._safetyHandle = null
    this._recoveryHandle = null
  }

  markDirty() {
    if (this._stopped) return
    if (!this.dirty) {
      this.dirty = true
      this.opts.onStatus(t('autosave.unsaved'))
    }
    //if (this._debounceHandle) clearTimeout(this._debounceHandle)
    //this._debounceHandle = setTimeout(() => this._debounceFire(), DEBOUNCE_MS)
  }

  /** Force a save now (used by manual button and by beforeunload). */
  async saveNow() {
    if (!this.dirty || this.saving) return
    await this._performSave()
  }

  /** Synchronous-ish attempt for beforeunload via sendBeacon. */
  saveOnUnload() {
    if (!this.dirty) return
    const content = this.opts.getContent()
    const projectUuid = this.opts.getProjectUuid()
    const docUuid = this.opts.getDocUuid()
    if (!projectUuid || !docUuid) return
    const url = `/api/projects/${projectUuid}/documents/${docUuid}`
    const payload = JSON.stringify({
      content,
      expected_hash: this.opts.getExpectedHash(),
    })
    if (navigator.sendBeacon) {
      const blob = new Blob([payload], { type: 'application/json' })
      navigator.sendBeacon(url, blob)
    }
  }

  // ---------- internals ----------

//  _debounceFire() {
//    this._debounceHandle = null
//    if (this.dirty && !this.saving) {
//      this._performSave()
//    }
//  }

  _safetyTick() {
    if (this.dirty && !this.saving) {
      this._performSave()
    }
  }

  _recoveryTick() {
    if (!this.dirty) return
    const content = this.opts.getContent()
    this.opts.writeRecovery(content).catch((err) => {
      console.warn('Recovery write failed:', err)
    })
  }

  async _performSave() {
    this.saving = true
    this.opts.onStatus(t('autosave.saving'))
    try {
      const content = this.opts.getContent()
      const expectedHash = this.opts.getExpectedHash()
      const saved = await this.opts.save(content, expectedHash)

      // Success.
      this.dirty = false
      this.opts.onStatus(t('autosave.saved'))
      this.opts.clearRecovery().catch(() => {})
      if (this.opts.onSaved) this.opts.onSaved(saved)
    } catch (err) {
      if (err.status === 409) {
        this.dirty = false
        this.opts.onStatus(t('autosave.conflict'))
        this.stop()
        this.opts.onConflict({
          localContent: this.opts.getContent(),
          currentHash: err.data?.detail?.current_hash || '',
        })
      } else {
        this.opts.onStatus(t('autosave.saveFailed'))
        console.error('Autosave failed:', err)
      }
    } finally {
      this.saving = false
    }
  }
}