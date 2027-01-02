# Lascito · piano editoriale del blog

Lo legge chi scrive un articolo nuovo (persona o attività programmata). Gli articoli sono file `.md` in `_blog/posts/`; `node _blog/build.mjs` genera pagine, sitemap, feed e llms.txt.

## Per chi scriviamo

- **Fondatori** di PMI familiari, 55–75 anni, che pensano al passaggio ma rimandano.
- **Successori**: figli, figlie, nipoti che entrano o stanno per entrare in azienda.
- **Consulenti**: commercialisti, notai, family office, avvocati che accompagnano le famiglie.

Tono: concreto, caldo, mai da manuale. Frasi brevi, esempi di bottega (clienti, fornitori, banche, officina). Seconda persona quando si parla al lettore. Niente gergo da startup, niente «AI rivoluzionaria».

## Le quattro rubriche (si alternano)

| Rubrica | Cosa contiene | Tag principale |
|---|---|---|
| Passaggio generazionale | strumenti, tempi, errori comuni, ruolo dei professionisti | Passaggio generazionale |
| Il sapere del fondatore | come si raccoglie e si consegna il know-how | Sapere d'impresa |
| Per chi viene dopo | guide pratiche per successori: primi 100 giorni, domande, rapporti con banche e clienti | Successori |
| Storie di bottega | casi inventati ma verosimili (dichiarati come tali), mestieri, regole non scritte | Storie |

## Temi in coda (in ordine; si aggiorna togliendo quelli fatti)

1. Le regole non scritte di un'azienda: come riconoscerle prima che spariscano
2. Clienti storici: come passarli al successore senza perderli
3. Il rapporto con la banca quando cambia chi firma
4. Quando il successore non è un figlio: manager esterni e passaggi fuori famiglia
5. Registrare i racconti del fondatore: guida pratica (tempi, domande, riservatezza)
6. Family office e trasmissione del sapere: oltre il patrimonio
7. Cosa succede se il fondatore si ferma all'improvviso: il piano di continuità
8. Le persone chiave: mappare chi sa cosa in azienda
9. Storie di bottega: «La misura da controllare per prima»
10. Riservatezza: cosa dire ai figli, cosa ai collaboratori, cosa a nessuno
11. Intelligenza artificiale e memoria d'impresa: cosa può fare e cosa non deve fare

Quando la coda finisce, proporre 5 temi nuovi coerenti con le rubriche, controllando che non si sovrappongano a quelli pubblicati.

## Regole per ogni articolo

- **Mai un doppione**: prima di scrivere, leggere titoli e descrizioni in `_blog/posts/`. Se il tema è già coperto, scegliere il successivo in coda.
- Lunghezza 1.100–1.800 parole. Un H1 (il titolo), 3–6 sezioni `##`, almeno un elenco e una citazione `>` breve.
- **Una parola chiave principale** nel titolo, nel primo paragrafo e in un `##` (es. «passaggio generazionale», «successione aziendale», «know-how del fondatore»), senza ripeterla in modo innaturale.
- `title` ≤ 65 caratteri, `description` 120–155 caratteri, `slug` breve in minuscolo con trattini.
- **2 link interni** ad articoli esistenti (`/blog/<slug>/`) e, quando ha senso, uno a `/#lista`.
- **Niente numeri o dati non verificabili**. Niente citazioni di persone reali. Norme citate solo se certe (es. patto di famiglia, artt. 768-bis e seguenti del codice civile), sempre con rimando al professionista.
- Articoli che toccano diritto o fisco chiudono con: *Questo articolo non è una consulenza legale o fiscale: per gli strumenti giuridici del passaggio rivolgiti al tuo notaio o commercialista.*
- Lascito si nomina al massimo due volte, verso la fine, senza promesse che il prodotto non mantiene.
- `date` = giorno di pubblicazione. Frontmatter come negli articoli esistenti.

## Frequenza

Un articolo ogni settimana, il martedì. Dopo la pubblicazione: IndexNow (`node _blog/indexnow.mjs <url>`) e richiesta di indicizzazione in Search Console.

## Standard di qualità (2 gennaio 2027)

Ogni articolo deve avere uno strumento che il lettore usa subito (modello da copiare, tabella compilata, scaletta), almeno uno schema, due o tre fonti aperte davvero, un esempio dichiarato come inventato. Meglio una sezione in meno che una frase di riempimento.

Blocchi disponibili, ognuno separato da una riga vuota:

- `!passi Titolo` e righe `Nome | spiegazione`: sequenza numerata.
- `!barre Titolo` e righe `Nome | numero | testo`: barre a confronto. Con `120-180` disegna una fascia. Solo numeri con fonte, o dichiarati inventati.
- `!bivio Titolo` e righe `Domanda? | se sì | se no`: percorso di scelta.
- `!confronto Titolo`, poi `Colonna A | Colonna B` e le righe: due colonne.
- Tabelle Markdown: sul telefono diventano schede.
