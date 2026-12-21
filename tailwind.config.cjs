module.exports = {
  content: ['./index.html', './src/**/*.{vue,js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: 'var(--color-paper)',
        'paper-soft': 'var(--color-paper-soft)',
        'paper-warm': 'var(--color-paper-warm)',
        'paper-tint': 'var(--color-paper-tint)',
        surface: 'var(--color-surface)',
        'surface-elevated': 'var(--color-surface-elevated)',
        ink: 'var(--color-ink)',
        'ink-soft': 'var(--color-ink-soft)',
        'ink-muted': 'var(--color-ink-muted)',
        'ink-subtle': 'var(--color-ink-subtle)',
        jade: 'var(--color-jade)',
        'jade-hover': 'var(--color-jade-hover)',
        'jade-soft': 'var(--color-jade-soft)',
        cinnabar: 'var(--color-cinnabar)',
        'cinnabar-hover': 'var(--color-cinnabar-hover)',
        gold: 'var(--color-gold)',
        'gold-ink': 'var(--color-gold-ink)',
        'gold-soft': 'var(--color-gold-soft)',
        line: 'var(--color-line)',
        'line-strong': 'var(--color-line-strong)',
        primary: 'var(--color-jade)',
        secondary: 'var(--color-surface)'
      },
      fontFamily: {
        display: 'var(--font-display)',
        body: 'var(--font-body)',
        mono: 'var(--font-mono)'
      },
      borderRadius: {
        xs: 'var(--radius-xs)',
        sm: 'var(--radius-sm)',
        md: 'var(--radius-md)',
        lg: 'var(--radius-lg)',
        xl: 'var(--radius-xl)',
        pill: 'var(--radius-pill)'
      },
      boxShadow: {
        xs: 'var(--shadow-xs)',
        sm: 'var(--shadow-sm)',
        md: 'var(--shadow-md)',
        lg: 'var(--shadow-lg)',
        focus: 'var(--shadow-focus)'
      }
    }
  },
  plugins: []
}
