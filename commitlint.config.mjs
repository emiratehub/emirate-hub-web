// ADR-0017: Conventional Commits, with these scopes.
const config = {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'scope-enum': [2, 'always', ['cms', 'web', 'crm', 'access', 'db', 'ci', 'docs', 'deps', 'repo']],
  },
  // Dependabot's commit bodies have long lines. Its PR title is still checked,
  // and that is what lands on main.
  ignores: [(message) => /^Signed-off-by: dependabot\[bot\]/m.test(message)],
}

export default config
