#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
RUNTIME_DIR="${RUNTIME_DIR:-/home/runner/work/_temp/omgithub-runtime}"
: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to the evidence output directory}"
export CAPTURE_URL CAPTURE_DIR RUNTIME_DIR
run() { /usr/bin/time -p "$@"; }
time { cd "$PROJECT_DIR"; }
run mkdir -p "$CAPTURE_DIR"

run node --input-type=module <<'NODE'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const runtime = join(process.env.HOME, '.local/share/omgithub-playwright')
const require = createRequire(join(runtime, 'package.json'))
const { chromium } = require('playwright')
const config = JSON.parse(readFileSync(join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json'), 'utf8'))
const { startForCapture } = await import(pathToFileURL(join(process.env.RUNTIME_DIR, 'scripts/capture-start.mjs')))
const url = process.env.CAPTURE_URL
const output = process.env.CAPTURE_DIR
const origin = new URL(url).origin
if (!/^https?:$/.test(new URL(url).protocol)) {
  console.error('CAPTURE_URL must use HTTP or HTTPS.')
  process.exit(1)
}
if (process.platform === 'linux') process.env.DISPLAY ||= ':' + readFileSync(join(runtime, 'display'), 'utf8').trim()

let browser
let exitCode = 0
const temporary = error => {
  console.error(`Temporary browser/navigation failure: ${error?.message || error}`)
  exitCode = 75
}
try {
  try {
    browser = await chromium.launch({ ...config.browser.launchOptions, timeout: 30000 })
  } catch (error) {
    temporary(error)
  }
  if (browser) {
    for (const [name, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
      let page
      try {
        page = await browser.newPage({ viewport: { width, height } })
        page.setDefaultTimeout(30000)
        const defects = []
        page.on('pageerror', error => defects.push(`Page error: ${error.message}`))
        page.on('response', response => {
          const responseUrl = new URL(response.url())
          if (response.status() < 400 || responseUrl.pathname === '/favicon.ico') return
          const temporaryStatus = [408, 429, 500, 502, 503, 504].includes(response.status())
          defects.push(`${temporaryStatus ? 'TEMPORARY ' : ''}HTTP ${response.status()}: ${response.url()}`)
        })
        let response
        try {
          response = await page.goto(url, { waitUntil: 'load', timeout: 45000 })
        } catch (error) {
          temporary(error)
          break
        }
        if (!response?.ok()) {
          const status = response?.status()
          if (!response || [408, 429, 500, 502, 503, 504].includes(status)) temporary(new Error(`Preview navigation returned HTTP ${status ?? 'no response'}`))
          else { console.error(`Preview navigation returned HTTP ${status}`); exitCode = 1 }
          break
        }
        await page.locator('#game canvas').waitFor({ state: 'visible', timeout: 30000 })
        await page.waitForFunction(() => {
          const canvas = document.querySelector('#game canvas')
          const start = document.querySelector('#startBtn')
          return document.readyState === 'complete' && canvas?.width > 0 && canvas?.height > 0 && start?.getClientRects().length > 0
        }, null, { timeout: 30000 })
        let started
        try {
          started = await startForCapture(page, { enabled: true, selector: '#startBtn', timeout: 10000 })
        } catch (error) {
          started = { clicked: false, reason: error.message }
        }
        if (!started.clicked) {
          await page.locator('#startBtn').evaluate(button => button.click())
          await page.waitForTimeout(300)
        }
        await page.waitForFunction(() => document.querySelector('#start')?.classList.contains('hidden'))
        await page.locator('#objective').waitFor({ state: 'visible', timeout: 15000 })
        await page.waitForTimeout(1200)
        if (defects.length) throw new Error(`${name} rendering defects: ${defects.join('; ')}`)
        await page.screenshot({ path: join(output, `final-${name}.png`), fullPage: false, timeout: 30000 })
        console.log(`Captured ${name} (${width}x${height}) from ${url}`)
      } catch (error) {
        if (!browser.isConnected()) temporary(error)
        else { console.error(`${name} capture/rendering defect: ${error.message}`); exitCode = 1 }
        break
      } finally {
        await page?.close().catch(error => { console.error(`Page close failed: ${error.message}`); if (!exitCode) exitCode = browser?.isConnected() ? 1 : 75 })
      }
    }
  }
} finally {
  await browser?.close().catch(error => { console.error(`Browser close failed: ${error.message}`); if (!exitCode) exitCode = 75 })
}
process.exitCode = exitCode
NODE
