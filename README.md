# Simulatore nodi solari

Configuratore in italiano per nodi radio solari [Meshtastic](https://meshtastic.org). Scegli batterie, schede, antenne e pannello: la pagina crea da sola il case da stampare in 3D.

**Aprilo qui: https://saxs2224.github.io/simulatore-nodi-solari/**

## Cosa fa

- **Modello 3D** del case, con coperchio apribile, vista esplosa e file STL da scaricare
- **Vento**: spinta dai quattro lati su scatola e antenna, con supporto per le antenne lunghe
- **Energia**: autonomia e carica durante l'anno
- **Stampa**: montaggio animato passo per passo e lista dei pezzi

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
