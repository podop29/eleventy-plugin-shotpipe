# eleventy-plugin-shotpipe

**Open Graph images for [Eleventy](https://www.11ty.dev/) — with zero build-time cost.**

An og:image plugin for 11ty that signs image URLs locally at build time (one HMAC, microseconds per page) and renders the actual image lazily on the first social-crawler hit, via [Shotpipe](https://shotpipe.io). No headless Chrome in your build. Nothing new in CI. A thousand-page site adds nothing measurable to the build.

```njk
<meta property="og:image" content="{% ogImageUrl title, author, tag %}">
```

## Why not render at build time?

Most Eleventy og-image plugins run Satori or headless Chrome inside your build. That works — until it's the slowest thing in your deploy.

|  | Build-time plugins (Satori / Puppeteer) | eleventy-plugin-shotpipe |
|---|---|---|
| Build cost per page | ~100ms–seconds, every page, every build | one HMAC (microseconds) |
| CI requirements | Chromium install, or font files for Satori | none — `node:crypto` only |
| CSS support | Satori: subset, no real CSS; Puppeteer: full | full (real Chrome, server-side) |
| Fonts & emoji | your problem | maintained server-side |
| Pages nobody shares | rendered and paid for anyway | never rendered at all |
| Renderer down during deploy | build fails | build unaffected — URLs sign offline |
| Dependencies | Satori/sharp/Puppeteer trees | **zero** |

The trade: images render on Shotpipe's servers, so you need an API key ([free tier, no card](https://shotpipe.io/signup)). URLs are HMAC-signed, so nobody can render on your key.

## Quick start

```sh
npm i eleventy-plugin-shotpipe
```

```js
// .eleventy.js
module.exports = (eleventyConfig) => {
  eleventyConfig.addPlugin(require('eleventy-plugin-shotpipe'), {
    key: process.env.SHOTPIPE_KEY,
    secret: process.env.SHOTPIPE_SECRET,
  })
}
```

```njk
{# in your base layout #}
<meta property="og:image" content="{% ogImageUrl title, 'Your Name', 'blog' %}">
```

That's it. Every page gets a social card; none of them render until someone shares the page.

## Templates

Hosted server-side, parameterized by query string. These previews are live renders from the API:

| | |
|---|---|
| <img alt="terminal template" src="https://shotpipe.io/og?template=terminal&title=Ship+your+changelog&tag=release-notes&author=you&key=k_44c2ef414a82&sig=fa3232d1536cf5d6c6f5501a26cfd7c3bd815c9a929021ebd3c46ab78096540a" width="100%"> `terminal` | <img alt="gradient template" src="https://shotpipe.io/og?template=gradient&title=Build+it+in+a+weekend&tag=Tutorial&author=Your+Name&key=k_44c2ef414a82&sig=bd37c8e1cd27fc954c0f3500cb84094d229a828612f6520ac10c3ad957a7273d" width="100%"> `gradient` |
| <img alt="minimal template" src="https://shotpipe.io/og?template=minimal&title=On+writing+less+software&tag=Essay&author=Your+Name&key=k_44c2ef414a82&sig=e7148c79a76db87391316e728e7c573fa46ec12381b7a297ec48668d8ae9de48" width="100%"> `minimal` | <img alt="default template" src="https://shotpipe.io/og?template=default&title=v2.0+is+here&tag=announcement&author=Your+Name&key=k_44c2ef414a82&sig=85b9ff1f42c03b208e48e8ba146b13addfc46ab0ca12cf76d4ff9a5b184c8380" width="100%"> `default` |

Every template takes `title`, `author`, `tag`, an `accent` color, and an optional logo.

## Options

```js
eleventyConfig.addPlugin(require('eleventy-plugin-shotpipe'), {
  key: process.env.SHOTPIPE_KEY,       // required — get one at shotpipe.io/signup
  secret: process.env.SHOTPIPE_SECRET, // required
  template: 'terminal',                // default template for all pages
  accent: '#0ea5a4',                   // brand color, recolors every template
  logo: './src/assets/logo.png',       // see "Your logo" below
  baseUrl: 'https://shotpipe.io',      // only for self-hosted instances
})
```

Any option can be overridden per page by passing an object to the shortcode or to `signedOgUrl`:

```njk
{% ogImageUrl title %}
{% ogImageUrl title, author, tag %}
```

```js
// in a JS shortcode / computed data — full control
const { signedOgUrl } = require('eleventy-plugin-shotpipe')
signedOgUrl({ title, author, tag, template: 'terminal', accent: '#ff6600', w: 1200, h: 630 }, opts)
```

## Your logo

Point the plugin at a local PNG/JPG (see options above), then upload it **once** — and again only when it changes:

```sh
SHOTPIPE_KEY=... SHOTPIPE_SECRET=... npx shotpipe-upload-logo ./src/assets/logo.png
```

The plugin references the logo by its content hash, computed locally — builds stay network-free — and the server embeds it at render time (never fetched). The logo is per-*site*, so one key can back many sites, each with its own.

## How it works

1. At build time the plugin HMAC-signs the template parameters into a URL. No network call.
2. The URL sits in your `<meta og:image>` tag doing nothing.
3. The first time a crawler (Twitter, Slack, Discord…) fetches it, Shotpipe renders the template and caches the PNG.
4. Every fetch after that is a cache hit served from the edge.

Unsigned or tampered URLs are rejected, so nobody can render on your key. If the API is unreachable during your build, nothing happens — the build never talks to it.

## Links

- [Shotpipe](https://shotpipe.io) — the API behind the plugin ([docs](https://shotpipe.io/docs), [pricing](https://shotpipe.io/pricing))
- [Get a free API key](https://shotpipe.io/signup) — 100 renders/month, no card, cached hits never count

## License

[MIT](./LICENSE)
