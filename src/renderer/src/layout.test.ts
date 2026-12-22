import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(resolve(__dirname, 'styles.css'), 'utf8')

describe('window layout at small sizes', () => {
  it('keeps a sidebar track and a content track at every breakpoint', () => {
    const rules = [...css.matchAll(/(?:^|[}{\s])\.shell\{([^}]*)\}/g)]
      .map((match) => match[1].match(/grid-template-columns:([^;]+)/)?.[1])
      .filter((value): value is string => Boolean(value))
    expect(rules.length).toBeGreaterThanOrEqual(3)
    for (const columns of rules) expect(columns, columns).toMatch(/^\d+px minmax\(0,1fr\)$/)
  })

  it('never forces the page wider than a 1024px remote desktop', () => {
    expect(css).toMatch(/body\{margin:0;min-width:0;min-height:0/)
  })
})
