module.exports = {
  configureWebpack: {
    resolve: {
      // webpack 5 no longer polyfills Node core modules. The renderer imports
      // 'electron', whose index.js needs these; in the Electron build the
      // renderer target handles them, so the plain web build just stubs them out.
      fallback: {
        fs: false,
        path: false
      }
    }
  },
  pluginOptions: {
    electronBuilder: {
      builderOptions: {
        // options placed here will be merged with default configuration and passed to electron-builder
        "productName": "terminal",
        "appId": "local.terminal.app1",
        "copyright": "Copyright © 2020 ${author}",
        "mac": {
        "category": "terminal",
        "target": "dmg"
        },
        "dmg": {
            "contents": [
                {
                    "x": 130,
                    "y": 220
                },
                {
                    "x": 410,
                    "y": 220,
                    "type": "link",
                    "path": "/Applications"
                }
            ]
        },
        "win": {
            "target": {
                "target": "zip",
                "arch": ["x64"]
            }
        },
        "linux": {
            "category": "terminal"
        }
      }
    }
  }
}