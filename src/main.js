import { createApp } from 'vue'
import App from './App.vue'

createApp(App).mount('#app')

const api = window.terminalApi

if (api) {
  console.log(api.sendSync('synchronous-message', 'ping')) // prints "pong"

  api.on('asynchronous-reply', (arg) => {
    console.log(arg) // prints "pong"
  })
  api.send('asynchronous-message', 'ping')

  api.on('terminal', (arg) => {
    console.log(arg) // prints "pong"
  })
}
