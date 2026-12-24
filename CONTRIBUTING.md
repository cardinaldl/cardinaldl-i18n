# Contributing translations

You can translate a single message directly on GitHub. No setup is needed.

1. Find your language in [locales](locales/) and open the file you want to edit.
2. Click the pencil icon. If GitHub asks you to create a fork, follow the prompts.
3. Translate the text on the right. Keep the key on the left unchanged.
4. Click **Commit changes** and open a pull request. Mention your language and any wording you're unsure about.

GitHub checks your changes automatically.

## Add a language

Add your language code and its name in your own language to [languages.json](languages.json). Use `ltr` for left-to-right languages or `rtl` for right-to-left languages.

```json
"es": { "name": "Español", "direction": "ltr" }
```

For Spanish, create `locales/es/`. Use the same file names and keys as the [English files](locales/en/) and include only the messages you've translated.

## Text and placeholders

Keep placeholders like `{title}` and `{count}` exactly as written. You can move them within a sentence. Keep double braces in examples like `{{seriesName}}`.

```json
{
    "app.native.completed.one": "{count} descarga completada.",
    "app.native.completed.other": "{count} descargas completadas."
}
```

For plurals, include `.other` and any other forms your language needs (`.zero`, `.one`, `.two`, `.few`, `.many`). Copy the placeholders from the matching English form. If there's no matching form, use the ones from `.other`.

Use plain text without HTML, scripts or new links. Keep product names, command flags, file extensions and technical examples unchanged.
