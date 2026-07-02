# Éditeur PDF

Module client d'édition PDF pour les abonnés **lifetime**. Permet d'annoter, modifier le texte natif, surligner et signer des documents.

## Architecture

```
dashboard/edit-pdf/     → Page Next.js (gate lifetime + liste de fichiers)
features/pdf-editor/    → Composants, hooks et utilitaires de l'éditeur
api/editor/[fileId]/    → Persistance et export serveur (pdf-lib)
```

### Flux de données

1. L'utilisateur ouvre un PDF via `EditPdfClient` → `PdfEditor` → `usePdfEditor`.
2. Les calques (texte, surlignage, signature…) sont gérés en mémoire avec undo/redo.
3. À la sauvegarde, chaque calque est converti en opération (`layerToOperation`) et envoyé en POST à `/api/editor/[fileId]/operations`.
4. L'export GET `/api/editor/[fileId]/export` télécharge le PDF original et applique les opérations avec pdf-lib.

### Coordonnées

- **UI** : origine en haut-gauche, pixels CSS (react-pdf).
- **Export** : conversion `cssTopToPdfY` vers le système PDF (origine bas-gauche).

### Types d'opération

| `opType`     | Description                          |
|--------------|--------------------------------------|
| `add_text`   | Texte superposé                      |
| `edit_text`  | Modification de texte natif existant |
| `highlight`  | Surlignage rectangulaire             |
| `signature`  | Image de signature (data URL)        |

### Fichiers clés

| Fichier                    | Rôle                                      |
|----------------------------|-------------------------------------------|
| `hooks/usePdfEditor.ts`    | État central, persistance, export         |
| `hooks/useEditableTextLayer.ts` | Édition inline du texte PDF          |
| `utils/layer-factory.ts`   | Conversion calque ↔ opération DB          |
| `components/PdfViewer.tsx` | Rendu react-pdf + overlays                |

### Dépendances

- `react-pdf` + `@/lib/pdfjs-client` — rendu PDF côté client
- `pdf-lib` — export serveur
- `framer-motion` — animations UI

### Tests

```bash
npm test          # vitest run
npm run test:watch
```

Les tests unitaires couvrent `utils/page-sync.ts`.
