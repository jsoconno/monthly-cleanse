// Writes public/THIRD-PARTY-NOTICES.txt, deployed with the site, holding the
// credits and license texts that bundled works require.
//
// Usage (see README): build into a new empty folder with --sourcemap, then
//   node scripts/third-party-notices.mjs "$dir" [--force]
//
// Bundled npm packages come from the build's source maps. CSS-only packages
// are added explicitly because the CSS map does not name them. Licenses with
// no notice requirement (0BSD) are left out. Identical license texts are
// printed once with every package that uses them.
import {readFileSync, readdirSync, writeFileSync, existsSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'

export const OUT = 'public/THIRD-PARTY-NOTICES.txt'
export const CSS_ONLY = ['tailwindcss', 'tw-animate-css', '@fontsource-variable/dm-sans']
export const NO_NOTICE = new Set(['0BSD'])

// Every npm package in the build: source-mapped JS packages plus CSS-only ones.
export function inventory(buildDir) {
  if (!buildDir || !existsSync(join(buildDir, 'assets'))) throw new Error('Pass a build directory made with --sourcemap')
  const maps = readdirSync(join(buildDir, 'assets')).filter(f => f.endsWith('.map'))
  if (!maps.length) throw new Error('No source maps in ' + buildDir + '. Build with --sourcemap.')
  // Map each source to its innermost package directory, so a nested copy
  // (node_modules/a/node_modules/b) is read from its own folder and version.
  const dirs = new Set(CSS_ONLY.map(n => 'node_modules/' + n))
  for (const f of maps)
    for (const s of JSON.parse(readFileSync(join(buildDir, 'assets', f), 'utf8')).sources) {
      const m = s.match(/(node_modules\/(?:(?:@[^/]+\/)?[^/]+\/node_modules\/)*(?:@[^/]+\/)?[^/]+)/)
      if (m) dirs.add(m[1])
    }
  return [...dirs].sort().map(dir => {
    if (!existsSync(join(dir, 'package.json'))) throw new Error('No package.json for bundled source folder ' + dir)
    const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
    const files = readdirSync(dir).filter(f => /^(licen[cs]e|copying|notice)/i.test(f)).sort()
    return {name: pkg.name, dir, version: pkg.version, license: pkg.license, files, text: files.map(f => readFileSync(join(dir, f), 'utf8').trim()).join('\n\n')}
  }).sort((a, b) => a.name.localeCompare(b.name) || a.dir.localeCompare(b.dir))
}

export function buildNotices(buildDir) {
  const groups = new Map()
  for (const p of inventory(buildDir)) {
    if (NO_NOTICE.has(p.license)) continue
    if (!p.files.some(f => /^(licen[cs]e|copying)/i.test(f))) throw new Error(`No license file in ${p.name}`)
    const key = p.license + '\n' + p.text
    if (!groups.has(key)) groups.set(key, {license: p.license, text: p.text, packages: []})
    groups.get(key).packages.push(`${p.name}@${p.version}`)
  }
  const rule = '-'.repeat(72)
  const out = [
    'Monthly Cleanse third-party notices', '',
    'Credits and license texts required by works included in this site.', '',
    rule, '3D MODELS (CC BY 3.0, https://creativecommons.org/licenses/by/3.0/)', rule, '',
    readFileSync('3d-source/salad-attribution.txt', 'utf8').trim(), '',
    readFileSync('3d-source/smoothie-attribution.txt', 'utf8').trim(), '',
    readFileSync('3d-source/juice-attribution.txt', 'utf8').trim(), '',
    rule, 'shadcn/ui components (copied into src/ui)', rule, '',
    readFileSync('SHADCN-LICENSE.md', 'utf8').trim(), '',
  ]
  for (const g of groups.values()) out.push(rule, `${g.packages.join(', ')} (${g.license})`, rule, '', g.text, '')
  return {text: out.join('\n'), packages: [...groups.values()].reduce((n, g) => n + g.packages.length, 0), groups: groups.size}
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [buildDir, force] = [process.argv[2], process.argv.includes('--force')]
  if (existsSync(OUT) && !force) throw new Error(OUT + ' exists. Re-run with --force to replace it on purpose.')
  const n = buildNotices(buildDir)
  writeFileSync(OUT, n.text)
  console.log(`Wrote ${OUT}: ${n.packages} packages in ${n.groups} license groups`)
}
