# antoxi-ar

Μοντέλα 3Δ του βιβλίου Αντοχή Υλικών για προβολή σε AR από τα QR των σελίδων.

- `kef01.html` έως `kef19.html`: η σελίδα κάθε κεφαλαίου, με όλα τα μοντέλα και τους ρυθμιστές.
- `ar.html?m=<όνομα>` (Κεφάλαιο 1) και `ar02.html` έως `ar19.html`: ανοίγουν ένα μοντέλο. Τα ονόματα είναι μέσα σε κάθε σελίδα.
- `lab/`: διαδραστικά εργαστήρια (`dokos`, `diatomi`, `mohr`, `lygismos`). Οι υπολογισμοί είναι στο `mech.js` και οι αριθμοί παραδειγμάτων στο `vivlio.js`. Οι διευθύνσεις και τα ονόματα μετά το # τυπώνονται σε QR και δεν αλλάζουν.
- `models/`: αρχεία .glb (Android και browser) και .usdz (iPhone).
- `lib/`: ο προβολέας model-viewer της Google (Apache 2.0, βλ. `lib/LICENSE`).

Δημοσίευση: Settings → Pages → Source: Deploy from a branch → `main` / `/ (root)`.
