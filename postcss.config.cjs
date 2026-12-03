module.exports = {
  plugins: {
    '@csstools/postcss-cascade-layers': {},
    'postcss-preset-env': {
      browsers: ['chrome >= 30', 'android >= 4.4'],
      stage: 0,
      features: {
        'custom-properties': false,
        'cascade-layers': false,
      },
    },
    'postcss-custom-properties': {
      preserve: false,
    },
    autoprefixer: {
      overrideBrowserslist: ['chrome >= 30', 'android >= 4.4'],
    },
  },
}
