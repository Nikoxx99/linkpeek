[![LinkPeek](public/og-en.jpg)](https://linkpeek.nicodelatam.com)

# LinkPeek

See how any URL looks when it is shared on WhatsApp, iMessage, X, LinkedIn, Facebook, Slack, Discord and Telegram, find out what is wrong with its meta tags, and copy the corrected ones.

**[linkpeek.nicodelatam.com](https://linkpeek.nicodelatam.com)** · [Español](README.es.md)

- **Previews** in light and dark, following each app's own rules for image size, weight and card type.
- **Diagnosis** of Open Graph, Twitter Card, title, description, image (real size, weight, ratio and format), canonical address and favicon.
- **Corrected tags** as HTML or Next.js metadata. Change the text or try an image from your computer and the previews follow.
- **Paste HTML** to check a page that is not online yet.

## Run it

Needs Node 26 and pnpm.

```sh
pnpm install
pnpm dev
```

Or with Docker:

```sh
docker build -t linkpeek .
docker run -p 3000:3000 linkpeek
```

It has no database, accounts or environment variables. If you host it behind a proxy, the proxy must add the visitor's address to `X-Forwarded-For`: the rate limit uses the last entry. Google Analytics and [Pulso](https://github.com/Nikoxx99/pulso) load only on linkpeek.nicodelatam.com.

## API

```sh
curl https://linkpeek.nicodelatam.com/api/inspect \
  -H "content-type: application/json" \
  -d '{"url": "example.com"}'
```

Send `url` or `html`. The answer is `{ "ok": true, "report": … }` or `{ "ok": false, "error": … }`; the types are in [`src/lib/inspect/types.ts`](src/lib/inspect/types.ts). The public instance accepts 12 requests per minute and 120 per hour per address.

## How it reads pages safely

The server downloads addresses typed by strangers, so [`src/lib/net`](src/lib/net) only lets it reach the public web:

- Only `http` and `https`, on ports 80 and 443, without credentials.
- Private, local, link-local and reserved addresses are refused, in IPv4 and IPv6. The check happens on the address the socket connects to, so DNS rebinding does not get around it, and every redirect is checked again.
- Limits on time (10 s), redirects (5), HTML (2 MB) and images (10 MB, 50 megapixels), counted after decompression.
- Pages and images are never stored.

Found a way around it? Write to hola@nicodelatam.com before opening an issue.

## About the previews

Apps change their cards without notice and some rules are not documented. The sources behind each rule are in [`docs/platforms.md`](docs/platforms.md). Corrections with a screenshot are welcome.

## License

[MIT](LICENSE). The interface components come from GENESIS, based on shadcn/ui ([notices](GENESIS_THIRD_PARTY_NOTICES.md)); the typefaces in `src/fonts` are under the OFL. Built by [Ni.CO](https://nicodelatam.com). For custom projects: hola@nicodelatam.com
