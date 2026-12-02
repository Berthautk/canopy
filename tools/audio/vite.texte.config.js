// Compile tools/audio/texte.mjs en un seul fichier Node (Vite sait lire les JSON importés par l'application).
export default { build: { ssr: 'tools/audio/texte.mjs', outDir: 'tools/audio/.sortie', emptyOutDir: true, minify: false, rollupOptions: { output: { entryFileNames: 'texte.mjs' } } }, ssr: { noExternal: true } };
