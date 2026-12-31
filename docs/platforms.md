# Preview rules and their sources

Reviewed on December 31, 2026. The rules live in `src/lib/platforms.ts` and `src/lib/checks.ts`.

| App      | Rule in LinkPeek                                                                        | Source                                                                                                       |
| -------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| WhatsApp | Tags within the first 300 KB, image under 600 KB, at least 300 px wide, ratio up to 4:1 | [Meta: link previews](https://developers.facebook.com/docs/whatsapp/link-previews/)                          |
| Facebook | Image from 200 × 200, large card from 600 × 315, up to 8 MB, ratio 1.91:1               | [Meta: images](https://developers.facebook.com/docs/sharing/webmasters/images/)                              |
| LinkedIn | Image up to 5 MB, ratio 1.91:1                                                          | [LinkedIn help](https://www.linkedin.com/help/linkedin/answer/a521928)                                       |
| LinkedIn | Regular posts show a small thumbnail; sponsored ones keep the large card                | [Search Engine Land](https://searchengineland.com/linkedin-shrinks-link-previews-organic-posts-442819)       |
| X        | Large card with `summary_large_image`, from 300 × 157, up to 5 MB                       | Secondary guides: X's documentation could not be opened                                                      |
| X        | Title in a strip over the image and "From domain" below                                 | [Measured on x.com by another project](https://github.com/twidtwid/checkmyog/pull/12), October 2026          |
| Discord  | Large image with `summary_large_image`; `theme-color` only as `#RRGGBB` or `#RRGGBBAA`  | [Discord: link previews](https://docs.discord.com/developers/link-previews/overview)                         |
| Slack    | Reads Open Graph and Twitter Card tags; publishes no size limits                        | [Slack: unfurling](https://docs.slack.dev/messaging/unfurling-links-in-messages)                             |
| iMessage | `og:title` and `og:image`, with the site icon as the alternative                        | [Apple: link previews in Messages](https://developer.apple.com/library/archive/technotes/tn2444/_index.html) |

Without a published source, and therefore approximate: the thresholds between large and small image in Slack, Discord, Telegram and iMessage, their weight limits, X's minimum for the small thumbnail, and how many lines each app shows.
