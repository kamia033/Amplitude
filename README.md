# Amplitude

Amplitude er en musikkspiller for webOS som kobler seg til en
[Navidrome](https://www.navidrome.org/)-server. Appen er laget for TV og
fjernkontroll, og gir tilgang til ditt eget musikkbibliotek på storskjerm.

## Funksjoner

- Bla gjennom album, artister, sanger og spillelister, eller søk i biblioteket.
- Spill av musikk med kø, tilfeldig rekkefølge og gjentakelse.
- Merk sanger og album som favoritter, og legg sanger til i spillelister.
- Vis sangtekster når serveren støtter dem, inkludert synkroniserte tekster.
- Bruk skjermsparer, albumbilder og eksperimentelle visualiseringer.
- Tilpass lydkvalitet, scrobbling, utseende og startskjerm.
- Velg mellom norsk og engelsk.

## Kom i gang

Du trenger en tilgjengelig Navidrome-server, en brukerkonto og en webOS-enhet
med appen installert. Åpne Amplitude og logg inn med serverens URL, brukernavn
og passord. Bruk helst HTTPS for tilkoblingen.

Innstillinger, inkludert passordet, lagres lokalt i appens lagring på enheten.
Visualiseringer som analyserer lyd, krever at serveren tillater CORS for lyd.

## Fjernkontroll

Bruk piltastene og OK for å navigere. Tilbake-knappen går tilbake i appen.
Når langt trykk er aktivert i innstillingene, hopper et langt trykk opp til
toppmenyen og et langt trykk ned til avspillingslinjen.

Fargeknappene åpner Spiller nå (rød), Hjem (grønn) og Søk (blå). Gul bytter
visning når eksperimentelle visninger er aktivert.

## Utvikling

Appen er bygget med Svelte, TypeScript og Vite. Kildekoden er foreløpig ikke
publisert i dette repositoriet. Med en lokal kopi av kildekoden og Node.js/npm
installert kan du bruke:

```sh
npm ci
npm run dev       # Start utviklingsserveren
npm run check     # Kontroller Svelte og TypeScript
npm run build     # Bygg appen til dist/
npm run package   # Bygg og pakk appen som en webOS IPK
```

Pakkekommandoen bruker webOS `ares-package`, som følger med prosjektets
utviklingsavhengigheter.

## Lisens

Se [LICENSE](LICENSE) for lisensvilkårene.
