# January 6 OpenAI Speech migration: maintainer checklist

For users of scheduled MP3 jobs, independent of any provider. Evidence checked 2026-12-22; see the [OpenAI schedule](https://developers.openai.com/api/docs/deprecations) and [TTS guide](https://developers.openai.com/api/docs/guides/text-to-speech).

- Verify the configured exact model ID, SDK default and deployment-level overrides against the schedule.
- Verify transport: the provider-recommended Realtime model is not compatible with the Speech endpoint. Design around complete audio, not the old HTTP response shape.
- Define acceptance: playable complete MP3, content checked against the entire source, one artifact and one index entry per synthetic job ID, missing acknowledgment held for reconciliation.
- Verify the approved alternative operates after the deadline. Record your actual language/voice/delivery tests before cutover; an offline example is not a production test.

Run a local code scan without submitting repository contents to a third party:
```sh
rg -n 'tts-1|tts-1-hd|gpt-4o-mini-tts|/v1/audio/speech'
```

The [free walkthrough](https://api-deprecation-archive.pages.dev/migration-review/openai-tts-1/?utm_source=github&utm_medium=article&utm_campaign=tts-migration-20270106) expands these checks and links to a free exact-model lookup. For an individual workflow requiring a written dependency/acceptance review, its optional indicative US$149 review scope and an existing private quote form are also explained there. No implementation or provider fees included. Disclosure: this repository operates the archive; this is not an official provider resource.
