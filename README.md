# NameBridge

One person, two spellings. A passport says Şəbnəm Cəfərova and a diploma says Shabnam Jafarova. NameBridge shows which letters changed and why, and writes a letter that explains it.

It is an open agentic website for the Cognizant Open Agentic Web Challenge: people can use the page, and other websites can call its agents.

- Live site: https://feridehedli008-creator.github.io/namebridge/
- Demo office that calls it: https://harbour-desk-demo.netlify.app/

## The problem

Azerbaijani, Turkish and Russian names are written in Latin letters in many ways. ICAO Doc 9303, the passport standard, has a Latin spelling for Ç, Ğ, İ, Ö, Ş and Ü, but its tables (Part 3, Section 6, 8th edition, 2021) do not list the letter Ə. So one person can be Ali in one document and Eli in another.

## What it does

- Compares two spellings and joins each letter to the letter it became.
- Gives a reason for each change, and says if it is from the passport standard or only a common habit.
- Warns about a changed surname ending, an extra part, a different order, and short names.
- Lists four usual spellings of a name.
- Writes an explanation letter from a fixed template. It refuses if any letter change has no known rule.
- Has an assistant with two agents, which use the same checker as the page.
- Lets every other website call the checker.

These parts need no AI key, except the assistant.

## What it does not do

- It does not prove identity. "Could be the same name" is about spelling only.
- The letter is the person's own statement, not an official certificate.
- It reads Azerbaijani, Turkish and Russian letters only.
- The "common habit" rules were chosen by hand and have not been reviewed by a language expert.

## Run it

You need Node.js 22 or newer. There is nothing to install. Open two terminals in this folder:

```
node tools/serve_site.mjs site --port 8080 --open-as 127.0.0.1
node tools/serve_site.mjs partner --port 8081 --open-as localhost
```

- NameBridge: http://127.0.0.1:8080/
- Demo office that calls it: http://localhost:8081/ (it calls the live NameBridge site)

To use the assistant, open "AI model settings" on the page and connect a provider. The key stays in your browser. Never put a key in these files.

## Test it

```
node --test "site/tests/*.test.mjs"
node tools/check_partner.mjs https://feridehedli008-creator.github.io/namebridge/name_bridge --origin https://harbour-desk-demo.netlify.app
```

The tests run the real checker, page code, network and runtime with a scripted model. One test compares 91 Azerbaijani names, written for the test, with each other. None of the 4,095 pairs is called the same name.

## Agents

| Agent | Job | Tools |
| --- | --- | --- |
| `name_guide` (front) | Answers questions about spellings | `get_page_state`, `compare_names`, `list_spellings`, `letter_writer` |
| `letter_writer` | Prepares the letter after the visitor confirms | `compare_names`, `fill_letter` |

The code decides the verdict and writes the letter. The model only chooses tools and explains the result.

## Call it from another site

Network URL: the site address, then `/name_bridge`. The bridge shares `compare_names` and `list_spellings` with every site. They only read their arguments, so they cannot return what a visitor typed on the page.

`partner/` is a made-up scholarship office on a second origin. It calls NameBridge in two ways, each after the visitor agrees:

1. A button that uses the bridge directly, with no AI key.
2. An agent that loads the NameBridge network.

The consent card shows the names that will be passed. If you move NameBridge, change the NameBridge address in `partner/config.js`, `partner/scholarship_desk.hocon` and `partner/agent-manifest.json`, and the tool name in its instructions (`check_partner.mjs` prints it), then build again:

```
node tools/build_network.mjs partner/scholarship_desk.hocon --manifest partner/agent-manifest.json
```

The build prints two notes about `partner_rules`. They are expected: the standard text forbids names in requests, and here the names are the question.

## Privacy

- The page checker runs in the browser and sends the names nowhere.
- The assistant sends your messages and the names in them to the AI provider you choose.
- A calling site passes only the two names, after consent. They go to a NameBridge frame in the same browser, not to a server.

## Files

- `site/js/names.js`: the rules and the comparison
- `site/js/letter.js`: the letter
- `site/js/app.js`: the page
- `site/name_bridge.hocon`: the agents
- `site/bridge/bridge-actions.js`: what other sites can call
- `partner/`: the demo office

## Built with

HTML, CSS and JavaScript. The agent runtime (`runtime/`), the scripts in `tools/`, `site.js` and some test and style files come from [cognizant-ai-labs/agentic-web](https://github.com/cognizant-ai-labs/agentic-web), under the Apache License 2.0 (`LICENSE-agentic-web.txt`). Some were changed for this project.

AI use: the code, texts and tests were written with Claude Code (Claude Opus 5.6) under the author's direction.
