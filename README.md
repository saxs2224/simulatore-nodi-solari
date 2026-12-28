# Simulatore nodi solari

[English below](#solar-node-simulator)

Configuratore in italiano e inglese per nodi radio solari [Meshtastic](https://meshtastic.org). Scegli batterie, schede, antenne e pannello: la pagina crea da sola il case da stampare in 3D.

**Aprilo qui: https://saxs2224.github.io/simulatore-nodi-solari/**

## Cosa fa

- **Modello 3D** del case, con coperchio apribile, vista esplosa e file STL da scaricare
- **Schede**: menù con 46 schede Meshtastic e misure già inserite, più una voce per la tua; quelle stimate o da misurare sono segnalate
- **Corrente**: pannello e batteria, oppure corrente di casa con la sola scheda (case più piccolo, un foro solo per il cavo)
- **Vento**: spinta dai quattro lati su scatola e antenna, con supporto per le antenne lunghe
- **Energia**: autonomia e carica durante l'anno
- **Stampa**: montaggio animato passo per passo e lista dei pezzi, con o senza saldatore (inserti a caldo, oppure dadi M3 e viti dirette)

Funziona tutto nel browser: la pagina è un file solo e non carica nulla da altri siti. Servono JavaScript e WebAssembly.

## Prima di usarlo all'aperto

Il case non è ancora stato stampato né provato. I calcoli su vento ed energia sono stime. Prova la tenuta all'acqua senza elettronica dentro, e fai controllare batterie e fissaggio al palo a una persona competente.

## Modificarlo

I sorgenti sono in `src/`. Per ricreare `index.html`:

```
npm install
python3 build.py
```

## Librerie incluse

three.js (MIT), manifold-3d (Apache 2.0), font Archivo (OFL 1.1). I testi delle licenze sono in `licenze/`.

Progetto indipendente, non affiliato a Meshtastic.

---

# Solar node simulator

Configurator for solar-powered [Meshtastic](https://meshtastic.org) radio nodes. Pick batteries, boards, antennas and panel: the page generates a 3D-printable case for them.

**Open it in English: https://saxs2224.github.io/simulatore-nodi-solari/?lang=en**

- **3D model** of the case with opening lid, exploded view and STL downloads
- **Boards**: a menu of 46 Meshtastic boards with sizes filled in, plus an entry for your own; estimated or missing sizes are flagged
- **Power**: panel and battery, or house power with the board only (smaller case, a single cable hole)
- **Wind**: load on box and antenna from four sides, with an optional support for long antennas
- **Energy**: run time and charge over the year (sunshine data is for Italy)
- **Print**: step-by-step animated assembly and parts list, with or without a soldering iron (heat-set inserts, or M3 nuts and direct screws)

Everything runs in the browser, in a single file that loads nothing from other sites. The EN/IT button next to the title switches language.

**Before using it outdoors:** the case has not been printed or tested yet, and the wind and energy figures are estimates. Test it for leaks with no electronics inside, and have a competent person check the batteries and the pole mounting.

To rebuild `index.html` from `src/`: `npm install`, then `python3 build.py`. Bundled library licences are in `licenze/`. Independent project, not affiliated with Meshtastic.
