# eleventy-plugin-shotpipe

Dynamic Open Graph images for [Eleventy](https://www.11ty.dev/) via [Shotpipe](https://shotpipe.io) — with **zero build-time cost**.

Most og-image plugins run headless Chrome inside your build. Every page render adds seconds, your CI needs Chromium, and a font problem breaks deploys. This plugin does none of that: it computes a **signed image URL** locally (one HMAC, microseconds) and the image renders lazily on the first crawler hit, then it's cached forever.

Your build stays fast. Nothing new runs in CI. The API being down can't break a deploy.

## Setup

```js
// .eleventy.js
module.exports = (eleventyConfig) => {
  eleventyConfig.addPlugin(require('eleventy-plugin-shotpipe'), {
    key: process.env.SHOTPIPE_KEY,
    secret: process.env.SHOTPIPE_SECRET,
  })
}
```

Then in your base layout:

```njk
<meta property="og:image" content="{% ogImageUrl title, 'Your Name', 'blog' %}">
```

That's it.

## Options

Plugin options: `key`, `secret` (required — get them at [shotpipe.io](https://shotpipe.io)); `template` (default template for all pages); `accent` (brand color as a hex value, e.g. `'#0ea5a4'` — recolors every template); `baseUrl` (only for self-hosted instances — defaults to `https://shotpipe.io`).

```js
eleventyConfig.addPlugin(require('eleventy-plugin-shotpipe'), {
  key: process.env.SHOTPIPE_KEY,
  secret: process.env.SHOTPIPE_SECRET,
  template: 'terminal',
  accent: '#0ea5a4',   // your brand color, applied to all templates
})
```

Per-page override: pass `accent` (and any other option) to `signedOgUrl({ title, accent: '#ff6600' }, opts)`.

## Your logo

Add your logo to every OG image. Point the plugin at a local PNG/JPG:

```js
eleventyConfig.addPlugin(require('eleventy-plugin-shotpipe'), {
  key: process.env.SHOTPIPE_KEY,
  secret: process.env.SHOTPIPE_SECRET,
  logo: './src/assets/logo.png',
})
```

Then upload it **once** (and again only when the logo changes):

```sh
SHOTPIPE_KEY=... SHOTPIPE_SECRET=... npx shotpipe-upload-logo ./src/assets/logo.png
```

That's it. The plugin references the logo by its content hash — computed locally, so your builds stay network-free — and the image is embedded server-side at render (never fetched). PNG or JPG only; the logo is per-*site*, so one key can back many sites, each with its own.

Shortcode forms:

```njk
{% ogImageUrl title %}
{% ogImageUrl title, author, tag %}
```

or pass an object for full control:

```js
// in a JS shortcode / computed data
const { signedOgUrl } = require('eleventy-plugin-shotpipe')
signedOgUrl({ title, author, tag, template: 'terminal', w: 1200, h: 630 }, opts)
```

Built-in templates: `default`, `minimal`, `terminal`, `gradient`.

## How it works

1. At build time the plugin HMAC-signs the parameters into a URL. No network call.
2. The URL sits in your `<meta og:image>` tag doing nothing.
3. The first time a crawler (Twitter, Slack, Discord…) fetches it, Shotpipe renders the template and caches the PNG.
4. Every fetch after that is a cache hit served from the edge.

Unsigned or tampered URLs are rejected, so nobody can render on your key.
