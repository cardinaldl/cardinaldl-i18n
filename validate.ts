import { readdirSync } from 'node:fs'

const scopes = ['app', 'cli', 'website', 'portal', 'errors', 'mail']

async function read(path: string): Promise<Record<string, unknown>> {
    const file = Bun.file(path)
    if (file.size > 2 * 1024 * 1024) throw Error(path + ' exceeds 2 MiB')

    const source = await file.text()
    const data = JSON.parse(source) as Record<string, unknown>
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw Error(path + ' must contain an object')

    const keys = [...source.matchAll(/"(?:\\.|[^"\\])*"\s*(:)?/g)].filter((match) => match[1]).length
    let expected = Object.keys(data).length
    if (path === 'languages.json') {
        for (const [locale, item] of Object.entries(data)) {
            if (!item || typeof item !== 'object' || Array.isArray(item)) throw Error('Invalid language metadata for ' + locale)
            expected += Object.keys(item).length
        }
    }

    if (keys !== expected) throw Error(path + ' has duplicate keys or nested messages')
    return data
}

function placeholders(text: unknown, location: string): string {
    if (typeof text !== 'string' || !text.trim() || /<\/?[a-z][^>]*>|[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f]/i.test(text)) throw Error(location + ' must be non-empty plain text')

    const names = new Set<string>()
    const rest = text.replace(/\{\{|\}\}|\{([a-zA-Z0-9_]+)\}/g, (_, name?: string) => {
        if (name) names.add(name)
        return ''
    })
    if (/[{}]/.test(rest)) throw Error(location + ' has unbalanced braces or an invalid placeholder')
    return [...names].sort().join(', ')
}

const languages = await read('languages.json')
if (!languages.en || Object.keys(languages).length > 256) throw Error('Invalid language registry')
for (const name of readdirSync('locales')) {
    if (!Object.hasOwn(languages, name)) throw Error('Register ' + name + ' in languages.json')
}

const reference = new Map<string, string>()
const rows: { locale: string; totals: number[] }[] = []
for (const locale of ['en', ...Object.keys(languages).filter((code) => code !== 'en')]) {
    const { name, direction } = languages[locale] as Record<string, unknown>
    if (
        locale.length > 40 || Intl.getCanonicalLocales(locale)[0] !== locale ||
        (direction !== 'ltr' && direction !== 'rtl') ||
        typeof name !== 'string' || !name.trim() || name.length > 100 || /[<>\r\n]/.test(name)
    ) {
        throw Error('Invalid language metadata for ' + locale)
    }

    const folder = 'locales/' + locale + '/'
    const files = readdirSync(folder)
    for (const file of files) {
        if (!scopes.some((scope) => file === scope + '.json')) throw Error('Unexpected file ' + folder + file)
    }

    const totals: number[] = []
    for (const scope of scopes) {
        const path = folder + scope + '.json'
        const messages = locale === 'en' || files.includes(scope + '.json') ? await read(path) : {}
        const count = Object.keys(messages).length
        if (locale === 'en' && !count) throw Error('Empty reference ' + path)

        for (const [key, text] of Object.entries(messages)) {
            const location = path + ' → ' + key
            if (!key.startsWith(scope + '.') || !/^[a-zA-Z0-9_-]+(\.[a-zA-Z0-9_-]+)+$/.test(key)) throw Error('Invalid key ' + location)

            const params = placeholders(text, location)
            const base = reference.has(key) ? key : key.replace(/\.(one|two|few|many|zero)$/, '.other')
            if (locale === 'en') reference.set(key, params)
            else if (!reference.has(base)) throw Error('Unknown key ' + location)
            else if (params !== reference.get(base)) throw Error(location + ' expected placeholders [' + reference.get(base) + '], received [' + params + ']')
        }
        totals.push(Object.keys(messages).filter((key) => reference.has(key)).length)
    }

    if (!totals.some(Boolean)) throw Error('No translations for ' + locale)
    rows.push({ locale, totals })
}

console.log('| Language | ' + scopes.join(' | ') + ' |')
console.log('|' + ' --- |'.repeat(scopes.length + 1))
for (const { locale, totals } of rows) {
    console.log('| ' + locale + ' | ' + totals.map((count, i) => count + '/' + rows[0].totals[i]).join(' | ') + ' |')
}
