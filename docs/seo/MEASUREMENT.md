# FORU search and inquiry measurement

The site dispatches a browser event named `foru:analytics` on `window`. Its payload contains only an `event` name.

| Event | When it occurs |
| --- | --- |
| `foru_phone_click` | A visitor activates a `tel:` link. Add the verified public number before publishing a call link. |
| `foru_directions_click` | A visitor activates a link marked `data-foru-directions`. Use that attribute on a verified directions link. |
| `foru_inquiry_accepted` | The inquiry API returns the expected HTTP 202 and a valid acceptance response. Button clicks, failed requests, and unconfigured forms do not count. |

TODO: Confirm the consent configuration and approved analytics destination. Wire a listener into that integration, map event names to reports, and test with its debug view before using conversion totals. The listener should forward event names only. Do not forward contact details, form values, inquiry references, phone URIs, or map destinations. The current browser events do not send data anywhere. Verify that the live inquiry endpoint and its provider bindings work before reporting lead volume.

## Google Business Profile links

If the profile is eligible and verified, set the website link to:

```text
https://foru.services/?utm_source=google&utm_medium=organic&utm_campaign=google_business_profile&utm_content=website
```

Use `https://foru.services/contact-us/?utm_source=google&utm_medium=organic&utm_campaign=google_business_profile&utm_content=appointment` only for a supported contact or appointment field with a working inquiry flow. Keep the canonical URL and sitemap entries free of UTMs. In your approved analytics tool, verify the landing session attribution and check that conversion events preserve it.
