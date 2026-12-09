const fs = require('fs')

function patch(path, pairs) {
  let text = fs.readFileSync(path, 'utf8')
  const crlf = text.includes('\r\n')
  let out = text.replace(/\r\n/g, '\n')
  for (const [from, to] of pairs) {
    if (out.split(from).length - 1 === 0) throw new Error(`${path}: missing ${JSON.stringify(from.slice(0, 80))}`)
    out = out.split(from).join(to)
  }
  fs.writeFileSync(path, crlf ? out.replace(/\n/g, '\r\n') : out)
  console.log('patched', path)
}

// The layer hands the ink to the engine on every mount and on every change.
patch('src/client/theme-layer.ts', [
  [
    ['  /** Mount or drop the particle whale to match enabled + the whale flag. */',
      '  private syncWhale(): void {',
      '    if (this.enabled && this.settings.whale) {',
      '      if (this.whaleHandle !== undefined) return'].join('\n'),
    ['  /** Mount or drop the particle whale to match enabled + the whale flag. */',
      '  private syncWhale(): void {',
      '    if (this.enabled && this.settings.whale) {',
      '      if (this.whaleHandle !== undefined) {',
      '        // Already mounted: only the ink can have changed.',
      '        this.applyWhaleInk()',
      '        return',
      '      }'].join('\n'),
  ],
  [
    ['      this.whaleHandle = mountWhale(this.ambientScene(), this.dark)'].join('\n'),
    ['      this.whaleHandle = mountWhale(this.ambientScene(), this.dark)'].join('\n'),
  ],
])

// The helper itself, right after syncWhale.
patch('src/client/theme-layer.ts', [
  [
    ['  /** Mount or drop the interactive mesh to match enabled + the mesh flag. */'].join('\n'),
    ['  /**',
      '   * Push the ink to the mounted whale.',
      '   *',
      '   * `scheme` mode passes nulls, which is the engine\\'s own per-scheme pair —',
      '   * the appearance the theme has always shipped. `custom` passes both colours,',
      '   * because one colour cannot read on both boards either.',
      '   */',
      '  private applyWhaleInk(): void {',
      '    if (this.whaleHandle === undefined) return',
      '    if (this.settings.whaleInk === \\'custom\\') {',
      '      this.whaleHandle.setInk(this.settings.whaleInkLight, this.settings.whaleInkDark)',
      '    } else {',
      '      this.whaleHandle.setInk(null, null)',
      '    }',
      '  }',
      '',
      '  /** Mount or drop the interactive mesh to match enabled + the mesh flag. */'].join('\n'),
  ],
])

console.log('done')
