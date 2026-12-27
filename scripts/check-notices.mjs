// Checks public/THIRD-PARTY-NOTICES.txt against a fresh build's full package
// inventory (source maps plus CSS-only packages). Reports any package whose
// name, version, license or license/NOTICE text is missing, then requires the
// file to match a fresh generation exactly. Exits non-zero on any difference.
//
// Usage: node scripts/check-notices.mjs "$dir"   (dir built with --sourcemap)
import {readFileSync} from 'node:fs'
import {OUT, NO_NOTICE, inventory, buildNotices} from './third-party-notices.mjs'

const buildDir = process.argv[2]
const file = readFileSync(OUT, 'utf8')
const problems = []
const all = inventory(buildDir)
for (const p of all) {
  if (NO_NOTICE.has(p.license)) {
    if (file.includes(`${p.name}@`)) problems.push(`${p.name} (${p.license}) needs no notice but is listed`)
    continue
  }
  const header = file.split('\n').find(l => l.includes(`${p.name}@${p.version}`) && l.endsWith(`(${p.license})`))
  if (!header) problems.push(`${p.name}@${p.version} (${p.license}) missing from a license heading`)
  for (const f of p.files) {
    const text = readFileSync(`${p.dir}/${f}`, 'utf8').trim()
    if (!file.includes(text)) problems.push(`${p.name}: ${f} text missing`)
  }
}
const fresh = buildNotices(buildDir).text
if (fresh !== file) problems.push('file differs from a fresh generation; regenerate with --force')
const required = all.filter(p => !NO_NOTICE.has(p.license))
console.log(`Checked ${all.length} bundled packages (${required.length} need notices, ${all.length - required.length} exempt: ${all.filter(p => NO_NOTICE.has(p.license)).map(p => p.name + ' ' + p.license).join(', ') || 'none'})`)
if (problems.length) { console.error(problems.join('\n')); process.exit(1) }
console.log('Notices match the build exactly')
