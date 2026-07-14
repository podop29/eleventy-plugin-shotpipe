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

Plugin options: `key`, `secret` (required — get them at [shotpipe.io](https://shotpipe.io)); `template` (default template for all pages); `baseUrl` (only for self-hosted instances — defaults to `https://shotpipe.io`).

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
