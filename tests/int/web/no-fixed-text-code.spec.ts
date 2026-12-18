import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

import ts from 'typescript'
import { expect, it } from 'vitest'

/**
 * REQ-066 (#198, ADR-0029 Q5, Q78, Q80): the website's code holds no words a visitor reads or hears.
 * This reads the code itself, so it also covers states a browser test never opens (an empty blog,
 * a search with no results, a failed send).
 */
const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return name === '(payload)' || name === 'api' ? [] : files(path)
    return /\.tsx$/.test(name) ? [path] : []
  })

/**
 * Q80: the try-again pages show when no content can be read, so their words stay in code. The
 * preview bar is seen only by signed-in editors, like the admin itself.
 */
const EXCEPTIONS = ['components/common/TryAgain.tsx', 'app/global-error.tsx', 'components/common/PreviewBar.tsx']

const READ_ATTRIBUTES = new Set(['aria-label', 'title', 'placeholder', 'alt', 'aria-description'])
const hasWord = (text: string) => /[A-Za-z]{2,}/.test(text)
/** A stand-in after `||` or `??` that reads as words ("Our team…"), not a path or class names. */
const looksLikeWords = (text: string) => /^[A-Z][a-z']*([ ,.!?]|$)/.test(text) && !/^[A-Z][a-z]+$/.test(text.trim()) || /^[A-Z][a-z]+ [a-z]/.test(text)

const fixedText = (path: string): string[] => {
  const source = ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const found: string[] = []
  const where = (node: ts.Node) => `${path}:${source.getLineAndCharacterOfPosition(node.getStart()).line + 1}`
  const visit = (node: ts.Node) => {
    if (ts.isJsxText(node) && hasWord(node.text.replace(/&[a-z]+;/g, ''))) found.push(`${where(node)} ${node.text.trim()}`)
    if (ts.isJsxAttribute(node) && READ_ATTRIBUTES.has(node.name.getText()) && node.initializer) {
      const value = ts.isStringLiteral(node.initializer) ? node.initializer : ts.isJsxExpression(node.initializer) && node.initializer.expression && ts.isStringLiteralLike(node.initializer.expression) ? node.initializer.expression : null
      if (value && hasWord(value.text)) found.push(`${where(node)} ${node.name.getText()}="${value.text}"`)
    }
    if (ts.isBinaryExpression(node) && [ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken].includes(node.operatorToken.kind)) {
      const right = node.right
      if ((ts.isStringLiteralLike(right) || ts.isTemplateExpression(right)) && looksLikeWords(right.getText().slice(1, -1))) found.push(`${where(node)} stand-in "${right.getText().slice(1, -1)}"`)
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
  return found
}

it('REQ-066 (#198, Q78): no component or page writes words a visitor reads or hears', () => {
  const found = ['components', 'app'].flatMap(files).filter((path) => !EXCEPTIONS.includes(path)).flatMap(fixedText)
  expect(found).toEqual([])
})

<<<<<<< HEAD
/** #199: in the code that shapes content for the components, words a visitor reads (labels, headings, buttons). */
const SHOWN_KEYS = new Set(['label', 'parentLabel', 'title', 'text', 'description', 'buttonText', 'badge', 'heading'])
const shapedText = (path: string): string[] => {
  const source = ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true)
  const found: string[] = []
  const visit = (node: ts.Node) => {
    if (ts.isPropertyAssignment(node) && SHOWN_KEYS.has(node.name.getText()) && ts.isStringLiteralLike(node.initializer) && hasWord(node.initializer.text)) {
      found.push(`${path}:${source.getLineAndCharacterOfPosition(node.getStart()).line + 1} ${node.getText()}`)
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
  return found
}

it('REQ-066 (#199, Q78): the code that shapes content writes no labels, headings or buttons of its own', () => {
  // brand.ts names the colours for the admin's colour boxes; visitors never see them.
  const shaping = readdirSync('src/web').filter((name) => /\.tsx?$/.test(name) && name !== 'brand.ts').map((name) => join('src/web', name))
  expect(shaping.flatMap(shapedText)).toEqual([])
})

=======
>>>>>>> origin/main
it('REQ-066 (#198, Q80): the try-again pages are the only exception, and they exist', () => {
  for (const path of EXCEPTIONS) expect(fixedText(path).length).toBeGreaterThan(0)
})
