---
title: "OpenAI TTS sunsets on January 6, 2027: test your batch MP3 workflow before cutover"
published: false
tags: openai, api, javascript, devops
---

Disclosure: I maintain API Deprecation Archive. This is an independent guide, not an OpenAI announcement.

## Identify the boundary

As checked December 22, 2026, the [official deprecation table](https://developers.openai.com/api/docs/deprecations) puts five named model IDs in the January 6 retirement: the two older TTS IDs, gpt-4o-mini-tts and its two listed dated variants. Replacing the ID with another of those five is not a migration. The recommended gpt-realtime-2.1-mini does not use the Speech endpoint; read the [speech guide](https://developers.openai.com/api/docs/guides/text-to-speech) and [Realtime guide](https://developers.openai.com/api/docs/guides/realtime-conversations) for transport and audio handling.

A concrete dependency example is [openHAB #22829](https://github.com/openhab/openhab-addons/issues/22829), with a linked fix. That issue shows why a default model and transport both matter; it is not evidence that the maintainers presently need help or intend to buy anything.

## Make the inventory local

```sh
rg -n 'tts-1|tts-1-hd|gpt-4o-mini-tts|/v1/audio/speech'
```

Also inspect deployed workflow definitions, SDK defaults and aliases. Don't paste the results into a public issue. Missing matches are not evidence of support or compatibility.

## Decide which output contract must remain true

| Contract | Acceptance test |
|---|---|
| Single MP3 artifact per job ID | Retry after the artifact write with the same ID; verify one playable file. |
| Complete audio and correct text | Wait for a completed response, decode the whole recording and listen to it against synthetic source text. |
| One delivery per job | Simulate missing acknowledgement. Reconcile actual delivery before a retry. |
| Approved fallback | Compare a Realtime adapter and another appropriately approved direct-MP3 service; verify policy, pricing and audio separately. |

The following provider-free JavaScript snippet illustrates only state transitions in memory. It does not send messages, generate MP3 or prove durable idempotency. A false flag below stands for confirmed delivery observed separately, not a second send.

```js
const files = new Map(), index = new Set(), events = new Map();
function job(id, loseAck = false) {
  if (!files.has(id)) files.set(id, "synthetic-complete-artifact");
  index.add(id);
  if (!events.has(id)) events.set(id, "unknown"); // sent; ACK may be lost
  if (!loseAck) events.set(id, "confirmed"); // stand-in for confirmed delivery
  return { files: files.size, index: index.size, state: events.get(id) };
}
console.log(job("demo-job", true));
console.log(job("demo-job", false));
```

Run with Node.js. Expect one file key and one index key after both calls, and a transition from unknown to confirmed. Use persistent state and staged failure injection in your own workflow. Don't treat an old model scheduled for shutdown as a rollback that will continue working after the deadline.

## Free first

[Free guide and exact model lookup](https://api-deprecation-archive.pages.dev/migration-review/openai-tts-1/?utm_source=dev&utm_medium=article&utm_campaign=tts-migration-20270106). A simple script may not need a paid review. If you have a recurring file-and-delivery workflow with several dependencies, an optional indicative US$149 one-workflow review can document the dependency map, two feasible paths, cutover acceptance and fallback. Scope and delivery date are agreed first. Implementation, model fees and any promise of voice quality are excluded. The private quotation route is on the guide; share only a redacted high-level description.
