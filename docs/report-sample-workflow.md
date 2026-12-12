# Report sample workflow

This workflow creates three **fictional draft** reports for editorial review:

1. Both birth times known.
2. One birth time unknown.
3. Both birth times unknown.

It requests tropical chart facts from FreeAstroAPI's Western Natal Chart endpoint with interpretation text disabled. The report prose is generated from this project's own templates and calculated cross-chart aspects; provider interpretation paragraphs and the Lore corpus are not copied. Untimed requests set `time_known: false`, omit hour and minute, and are rejected if the response claims houses or angles. Moon cross-aspects are omitted whenever either time is unknown. Other aspect orbs must remain within the configured limit after a conservative uncertainty allowance.

## Generate

Create an ignored `.env.local` file in the repository root with:

```text
FREEASTRO_API_KEY=your-key
```

Then run:

```sh
npm run report:samples
```

The script writes Markdown drafts, structured JSON, raw chart facts, and an index to the ignored `artifacts/report-samples/` directory. It never prints or writes the API key. A dry run lists the three scenarios without making network requests:

```sh
npm run report:samples -- --dry-run
```

## Review gate

The automated checks report word count, supported aspect count, repeated paragraphs, required chapters, and unknown-time exclusions. Passing those checks means only that the draft meets structural checks. A human must still verify chart facts, prose quality, source terms, privacy handling, and whether the report offers enough value before any sample is published or checkout is opened.

The API terms and quotas can change. Recheck the [FreeAstroAPI terms](https://www.freeastroapi.com/terms), [natal chart documentation](https://www.freeastroapi.com/docs/western/natal), and [pricing](https://www.freeastroapi.com/pricing) before production use.
