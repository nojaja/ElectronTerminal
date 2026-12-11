<template>
  <div class="console" id="terminal"></div>
</template>

<script>
import { Terminal } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'
import { WebLinksAddon } from '@xterm/addon-web-links'
import '@xterm/xterm/css/xterm.css'

// IPC to the main process, exposed by src/preload.cjs
const ipc = window.terminalApi || { send () {}, on () {} }

const defaultTheme = {
  foreground: '#2c3e50',
  background: '#fff',
  cursor: 'rgba(0, 0, 0, .4)',
  selectionBackground: 'rgba(0, 0, 0, 0.3)',
  black: '#000000',
  red: '#e83030',
  brightRed: '#e83030',
  green: '#42b983',
  brightGreen: '#42b983',
  brightYellow: '#ea6e00',
  yellow: '#ea6e00',
  magenta: '#e83030',
  brightMagenta: '#e83030',
  cyan: '#03c2e6',
  brightBlue: '#03c2e6',
  brightCyan: '#03c2e6',
  blue: '#03c2e6',
  white: '#d0d0d0',
  brightBlack: '#808080',
  brightWhite: '#ffffff'
}

const darkTheme = {
  ...defaultTheme,
  foreground: '#fff',
  background: '#1d2935',
  cursor: 'rgba(255, 255, 255, .4)',
  selectionBackground: 'rgba(255, 255, 255, 0.3)',
  magenta: '#e83030',
  brightMagenta: '#e83030'
}

export default {
  // eslint-disable-next-line vue/multi-word-component-names
  name: 'Console',
  props: {
    terminal: {
      type: Object,
      default: () => ({})
    },
    msg: String,
    cols: {
      type: Number,
      required: true
    },
    rows: {
      type: Number,
      required: true
    },
    content: {
      type: String,
      default: undefined
    },
    autoSize: {
      type: Boolean,
      default: false
    },
    options: {
      type: Object,
      default: () => ({})
    },

    title: {
      type: String,
      default: null
    },

    openLinks: {
      type: Boolean,
      default: false
    }
  },
  data () {
    return {
      term: null,
      terminalSocket: null
    }
  },
  computed: {
    theme () {
      if (this.darkMode) {
        return darkTheme
      } else {
        return defaultTheme
      }
    }
  },
/*
  created : function () {
    console.log('---created----');
    if (typeof this.term === 'undefined') {
       this.initTerminal()
    }
  },
*/
  watch: {
    cols (c) {
      this.term.resize(c, this.rows)
    },
    rows (r) {
      this.term.resize(this.cols, r)
    },
    content: 'setContent',

    darkMode (value, oldValue) {
      if (typeof oldValue === 'undefined') {
        this.initTerminal()
      } else if (this.term) {
        this.term.options.theme = this.theme
      }
    }

  },

  mounted () {
    console.log('-------');
    console.log('initTerminal');
    console.log('pid : ' + this.terminal.pid + ' is on ready')
    let terminalContainer = document.getElementById('terminal')
    let term = this.term = new Terminal({
        cols: this.cols,
        rows: this.rows,
        theme: this.theme,
        ...this.options
    })
    this.fitAddon = new FitAddon()
    this.term.loadAddon(this.fitAddon)
    this.term.loadAddon(new WebLinksAddon(this.handleLink))
    this.term.open(terminalContainer)
    console.log('mounted is going on')
    this.fitAddon.fit()



    this.term.prompt = () => {
        this.term.write('\r\n$ ');
    };

    this.term.writeln('Welcome to xterm.js');
    this.term.writeln('This is a local terminal emulation, without a real terminal in the back-end.');
    this.term.writeln('Type some keys and commands to play around.');
    this.term.writeln('');
    this.term.prompt();
    //キー入力
    this.term.onKey(({ key, domEvent: ev }) => {
      if (ev.keyCode === 8) {
          // Do not delete the prompt
          if (term.buffer.active.cursorX > 2) {
              term.write('\b \b');
              ipc.send('terminal', JSON.stringify({key:key, ev:ev}));
          }
          return false;
      }else{
        ipc.send('terminal', JSON.stringify({key:key, ev:ev}));
        term.write(key);
      }

//      else if (printable) {
//          term.write(key);
//      }

    });

    //貼り付け
    term.element.addEventListener('paste', (e) => {
        term.write(e.clipboardData.getData('text'));
    });

    //受信
    ipc.on('terminal', (arg) => {
      console.log(arg);
      term.write(arg);
    })


    term.textarea.addEventListener('blur', () => this.$emit('blur'))
    term.textarea.addEventListener('focus', () => this.$emit('focus'))

  },

  emits: ['blur', 'focus', 'link'],

  beforeUnmount () {
    console.log('-------');
    console.log(this);
    this.term.dispose()
  },
  methods: {
    setContent (value, ln = true) {
      if (value.indexOf('\n') !== -1) {
        value.split('\n').forEach(
          t => this.setContent(t)
        )
        return
      }
      if (typeof value === 'string') {
        this.term[ln ? 'writeln' : 'write'](value)
      } else {
        this.term.writeln('')
      }
    },

    addLog (log) {
      this.setContent(log.text, log.type === 'stdout')
    },

    clear () {
      this.term.clear()
    },

    scrollToBottom () {
      this.term.scrollToBottom()
    },

    handleLink (event, uri) {
      if (this.openLinks) {
        window.open(uri, '_blank')
      }
      this.$emit('link', uri)
    },

    async fit () {
      let term = this.term
      term.element.style.display = 'none'

      await this.$nextTick()

      this.fitAddon.fit()
      term.element.style.display = ''
      term.refresh(0, term.rows - 1)
    },

    focus () {
      this.term.focus()
    },

    blur () {
      this.term.blur()
    }
  }
}
</script>


<!--
<style lang="stylus" scoped>
.terminal-view
  v-box()
  align-items stretch

  .view
    flex 100% 1 1
    height 0
    position relative
    padding-left $padding-item

  .xterm-render
    width 100%
    height 100%
    >>> .xterm
      .xterm-cursor-layer
        display none
</style>
-->