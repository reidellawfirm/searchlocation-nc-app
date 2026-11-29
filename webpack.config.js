const path = require('path')
const webpackConfig = require('@nextcloud/webpack-vue-config')

webpackConfig.entry = {
    'global-search': path.join(__dirname, 'src', 'global-search.js'),
    'files-search': path.join(__dirname, 'src', 'files-search.js'),
}

webpackConfig.module.rules.push({
    test: /\.m?js$/,
    include: /node_modules/,
    resolve: { fullySpecified: false },
})

// Work under both apps/ and custom_apps/, including a Nextcloud subdirectory.
webpackConfig.output = {
    ...webpackConfig.output,
    publicPath: 'auto',
}

module.exports = webpackConfig
