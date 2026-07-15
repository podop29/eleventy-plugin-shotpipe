#!/usr/bin/env node
'use strict'

// One-time logo upload for Shotpipe. Run once per site (and again only when
// the logo changes). Keeps builds network-free: the plugin references the
// logo by its content hash, and this puts the bytes on the server.
//
//   SHOTPIPE_KEY=... SHOTPIPE_SECRET=... npx shotpipe-upload-logo ./src/assets/logo.png
//
// Optional: SHOTPIPE_BASE_URL for self-hosted instances (default shotpipe.io).

const fs = require('node:fs')
const crypto = require('node:crypto')

const rfc3986 = (s) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase())
function sign(params, secret) {
  const canonical = Object.keys(params)
    .filter((k) => k !== 'sig')
    .sort()
    .map((k) => `${rfc3986(k)}=${rfc3986(params[k])}`)
    .join('&')
  return crypto.createHmac('sha256', secret).update(canonical).digest('hex')
}

async function main() {
  const file = process.argv[2]
  if (!file) {
    console.error('usage: shotpipe-upload-logo <path-to-logo.(png|jpg)>')
    process.exit(1)
  }
  const key = process.env.SHOTPIPE_KEY
  const secret = process.env.SHOTPIPE_SECRET
  const baseUrl = (process.env.SHOTPIPE_BASE_URL || 'https://shotpipe.io').replace(/\/+$/, '')
  if (!key || !secret) {
    console.error('set SHOTPIPE_KEY and SHOTPIPE_SECRET in the environment')
    process.exit(1)
  }

  const mime = /\.png$/i.test(file) ? 'image/png' : /\.jpe?g$/i.test(file) ? 'image/jpeg' : null
  if (!mime) {
    console.error('logo must be a .png or .jpg file (SVG is not supported)')
    process.exit(1)
  }

  const bytes = fs.readFileSync(file)
  const hash = crypto.createHash('sha256').update(bytes).digest('hex')
  const sig = sign({ key, hash }, secret)
  const url = `${baseUrl}/logo?${new URLSearchParams({ key, hash, sig }).toString()}`

  const res = await fetch(url, { method: 'POST', headers: { 'content-type': mime }, body: bytes })
  const out = await res.json().catch(() => ({}))
  if (!res.ok) {
    console.error(`upload failed (${res.status}): ${out.error || 'unknown error'}`)
    process.exit(1)
  }
  console.log(`✓ uploaded ${file} (${out.bytes} bytes, ${out.mime})`)
  console.log(`  logo hash: ${hash}`)
  console.log('  Your plugin references this automatically via the `logo` option — rebuild to include it.')
}

main().catch((err) => {
  console.error(err.message)
  process.exit(1)
})
