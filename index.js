'use strict'

// eleventy-plugin-shotpipe — dynamic OG images via https://shotpipe.io
//
// The load-bearing design decision: this plugin NEVER calls the API at build
// time. It computes the signed image URL locally with node:crypto — zero
// network, zero milliseconds added to your build, no API downtime can break
// a deploy. The image itself renders lazily the first time a social crawler
// requests it, then it's cached forever.
//
// Zero dependencies. CJS so it works in every Eleventy version.

const crypto = require('node:crypto')

const DEFAULT_BASE_URL = 'https://shotpipe.io'

// Canonicalization mirrors the server (src/signing.ts): sorted keys, strict
// RFC 3986 encoding, `sig` excluded. Must stay byte-identical to it.
function rfc3986(s) {
  return encodeURIComponent(s).replace(/[!'()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase())
}

function canonicalQueryString(params) {
  return Object.keys(params)
    .filter((k) => k !== 'sig' && params[k] !== undefined)
    .sort()
    .map((k) => `${rfc3986(k)}=${rfc3986(params[k])}`)
    .join('&')
}

function sign(params, secret) {
  return crypto.createHmac('sha256', secret).update(canonicalQueryString(params)).digest('hex')
}

/**
 * Build a signed /og URL. Pure and synchronous — safe in any shortcode.
 *
 * @param {object} opts   { title, author?, tag?, template?, w?, h?, dpr? }
 * @param {object} config { key, secret, baseUrl?, template? } — baseUrl defaults to https://shotpipe.io (set it for self-hosted instances)
 * @returns {string} absolute URL for <meta property="og:image">
 */
function signedOgUrl(opts, config) {
  if (!opts || !opts.title) throw new Error('og image needs a title')
  const params = { title: String(opts.title), key: config.key }
  const template = opts.template ?? config.template
  if (template) params.template = String(template)
  if (opts.author) params.author = String(opts.author)
  if (opts.tag) params.tag = String(opts.tag)
  for (const dim of ['w', 'h', 'dpr']) {
    if (opts[dim] !== undefined) params[dim] = String(opts[dim])
  }
  params.sig = sign(params, config.secret)
  const base = (config.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, '')
  return `${base}/og?${new URLSearchParams(params).toString()}`
}

/**
 * Eleventy plugin entry.
 *
 *   eleventyConfig.addPlugin(require('eleventy-plugin-shotpipe'), {
 *     key: process.env.SHOTPIPE_KEY,
 *     secret: process.env.SHOTPIPE_SECRET,
 *   })
 *
 * Then in a layout:
 *   <meta property="og:image" content="{% ogImageUrl title, author, tag %}">
 */
function ogImagesPlugin(eleventyConfig, options = {}) {
  for (const field of ['key', 'secret']) {
    if (!options[field]) throw new Error(`eleventy-plugin-shotpipe: missing required option "${field}"`)
  }
  eleventyConfig.addShortcode('ogImageUrl', function (titleOrOpts, author, tag) {
    const opts =
      typeof titleOrOpts === 'object' && titleOrOpts !== null
        ? titleOrOpts
        : { title: titleOrOpts, author, tag }
    return signedOgUrl(opts, options)
  })
}

module.exports = ogImagesPlugin
module.exports.signedOgUrl = signedOgUrl
