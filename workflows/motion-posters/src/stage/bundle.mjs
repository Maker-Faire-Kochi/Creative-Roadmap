// Bundles the 3D stage (src/stage/entry.ts + the website's three.js scenes + design-system/3d + the official Makey) into build/stage.js, one ES module
// the render page imports. The website's sound and vue imports are replaced by the stubs in ./stubs.
import { build } from 'esbuild'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const here = p => fileURLToPath(new URL(p, import.meta.url))
// One copy of three for everything: the website's scenes, our sets and the design system's 3D (design-system/3d,
// which has its own node_modules) all resolve three from this package.
const oneThree = {
  name: 'one-three',
  setup(b) {
    b.onResolve({ filter: /^three(\/.*)?$/ }, a => a.pluginData?.oneThree
      ? undefined
      : b.resolve(a.path, { resolveDir: here('../..'), kind: a.kind, pluginData: { oneThree: true } }))
  },
}
const stubs = {
  name: 'stubs',
  setup(b) {
    b.onResolve({ filter: /composables\/usePanelSound$/ }, () => ({ path: here('./stubs/usePanelSound.js') }))
    b.onResolve({ filter: /^vue$/ }, () => ({ path: here('./stubs/vue.js') }))
  },
}
// The official Makey (workflows/make-with-makey-fusion/src/makey/makeyMake.js) is written for a page that serves three at
// /three/ and turns colour management off for itself; here it shares this bundle's three, whose colours stay managed.
const officialMakey = {
  name: 'official-makey',
  setup(b) {
    const own = (path, a) => b.resolve(path, { resolveDir: here('../..'), kind: a.kind, pluginData: { oneThree: true } })
    b.onResolve({ filter: /^\/three\/build\/three\.module\.js$/ }, a => own('three', a))
    b.onResolve({ filter: /^\/three\/examples\// }, a => own(a.path.slice(1), a))
    b.onLoad({ filter: /make-with-makey-fusion\/src\/makey\/makeyMake\.js$/ }, async (a) => {
      const line = 'THREE.ColorManagement.enabled = false;', src = await readFile(a.path, 'utf8')
      if (!src.includes(line)) throw new Error('makeyMake.js no longer sets ColorManagement: check src/stage/makey.ts screenColours()')
      return { contents: src.replace(line, ''), loader: 'js' }
    })
  },
}
await build({
  entryPoints: [here('./entry.ts')],
  outfile: here('../../build/stage.js'),
  bundle: true,
  format: 'esm',
  target: 'chrome120',
  define: { 'import.meta.dev': 'false' },
  plugins: [officialMakey, oneThree, stubs],
  logLevel: 'warning',
})
console.log('build/stage.js')
