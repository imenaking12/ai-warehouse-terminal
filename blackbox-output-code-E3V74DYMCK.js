class AITerminal {
    constructor() {
        this.term = null;
        this.commandHistory = [];
        this.historyIndex = -1;
        this.currentAgent = 'gemini';
        this.initTerminal();
        this.loadSettings();
        this.showWelcome();
    }

    initTerminal() {
        this.term = new Terminal({
            cursorBlink: true,
            theme: {
                background: '#0a0a0a',
                foreground: '#00ff41',
                cursor: '#00ff41',
                selection: '#ffffff40'
            },
            fontFamily: '"Courier New", monospace',
            fontSize: 16,
            rows: 30
        });
        
        this.term.open(document.getElementById('terminal'));
        this.term.textarea.addEventListener('keydown', (e) => this.handleKeydown(e));
        this.term.onData((data) => this.handleData(data));
    }

    showWelcome() {
        const welcome = `
${this.sheepArt()}
Type 'help' for commands or 'ai setup' to configure FREE APIs
        `;
        this.term.write(welcome + '\r\n\r\n$ ');
        document.getElementById('current-agent').textContent = '🐑 AI Warehouse Ready';
    }

    sheepArt() {
        return String.raw`
  .-"""-.
 /       \
: ,     , :
: :     : :
:  '._.'  :
 \   ^   /
  '-----'
🐑 AI Warehouse Terminal v2.0
        `;
    }

    handleKeydown(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            this.executeCommand();
        }
    }

    handleData(data) {
        // Handle special keys
        if (data === '\r') return;
        if (data === '\u007F') { // Backspace
            if (this.term.buffer.active.cursorX > 2) {
                this.term.write('\b \b');
            }
            return;
        }
        // Printable characters
        if (data.charCodeAt(0) > 31 && data.charCodeAt(0) < 127) {
            this.term.write(data);
        }
    }

    async executeCommand() {
        const line = this.term.buffer.active.getLine(
            this.term.buffer.active.baseY + this.term.buffer.active.cursorY
        ).translateToString(true, true);
        
        this.commandHistory.push(line);
        this.historyIndex = this.commandHistory.length;
        
        this.term.write('\r\n');
        await this.processCommand(line.trim());
        this.term.write('$ ');
    }

    async processCommand(cmd) {
        const parts = cmd.toLowerCase().split(' ');
        const action = parts[0];

        switch (action) {
            case 'help':
                this.showHelp();
                break;
            case 'clear':
            case 'cls':
                this.term.clear();
                this.showWelcome();
                break;
            case 'ai':
                await this.handleAICommand(parts.slice(1).join(' '));
                break;
            case 'exit':
                this.term.write('🐑 Baa! Come back soon!\r\n');
                break;
            default:
                this.term.write(`❌ Unknown command: ${cmd}\r\n`);
                this.term.write('Type "help" for available commands\r\n');
        }
    }

    showHelp() {
        const help = `
🐑 AI Warehouse Commands:

  ai list           - List all agents
  ai use [name]     - Switch agent (gemini/deepseek)
  ai chat [message] - Send message to current agent
  ai keys           - Show API key status
  ai setup          - Setup API keys
  ai history        - Show chat history
  clear/cls         - Clear terminal
  help              - Show this help

FREE Agents Available:
  - Gemini 1.5 Flash (Google)
  - DeepSeek R1 (DeepSeek)
        `;
        this.term.write(help + '\r\n');
    }

    async handleAICommand(subcmd) {
        const parts = subcmd.split(' ');
        
        switch (parts[0]) {
            case 'list':
                this.listAgents();
                break;
            case 'use':
                this.switchAgent(parts[1]);
                break;
            case 'chat':
                await AIAgents.chat(this.currentAgent, parts.slice(1).join(' '), this);
                break;
            case 'keys':
                this.showAPIKeys();
                break;
            case 'setup':
                this.setupAPIKeys();
                break;
            case 'history':
                this.showHistory();
                break;
            default:
                this.term.write('❌ ai [list|use|chat|keys|setup|history]\r\n');
        }
    }

    listAgents() {
        this.term.write('Available FREE Agents:\r\n');
        Object.entries(AIAgents.agents).forEach(([key, agent]) => {
            const status = agent.hasKey ? '<span class="success">✓ READY</span>' : '<span class="error">⚠️ KEY NEEDED</span>';
            this.term.write(`  [${key}] ${agent.name} ${status}\r\n`);
        });
        this.term.write('\r\nGet FREE keys:\r\n');
        this.term.write('  Gemini: aistudio.google.com/app/apikey\r\n');
        this.term.write('  DeepSeek: platform.deepseek.com\r\n');
    }

    switchAgent(name) {
        if (AIAgents.agents[name]) {
            this.currentAgent = name;
            document.getElementById('current-agent').textContent = `🐑 ${AIAgents.agents[name].name}`;
            this.term.write(`<span class="success">✓ Switched to ${AIAgents.agents[name].name}</span>\r\n`);
        } else {
            this.term.write(`<span class="error">❌ Agent "${name}" not found</span>\r\n`);
        }
    }

    showAPIKeys() {
        this.term.write('API Key Status:\r\n');
        Object.entries(AIAgents.agents).forEach(([key, agent]) => {
            this.term.write(`  ${key}: ${agent.hasKey ? '✓ Configured' : '❌ Missing'}\r\n`);
        });
        this.term.write('\r\nSetup with: "ai setup"\r\n');
    }

    setupAPIKeys() {
        this.term.write(`
🐑 API Key Setup (stored locally):

1. Gemini (Recommended FREE):
   Get key: https://aistudio.google.com/app/apikey
   Paste here: `);
        
        // Simple key input (in production, use secure input)
        this.term.write('\r\nOpen Console (F12) and run:\r\n');
        this.term.write(`localStorage.setItem('aiKeys', JSON.stringify({
  "gemini": "paste-your-gemini-key-here",
  "deepseek": "paste-your-deepseek-key-here"
}));\r\n`);
        this.term.write('Then refresh! ✓\r\n');
    }

    showHistory() {
        const history = JSON.parse(localStorage.getItem('aiHistory') || '[]');
        if (history.length === 0) {
            this.term.write('No chat history yet.\r\n');
            return;
        }
        this.term.write('Recent chats:\r\n');
        history.slice(-5).forEach((chat, i) => {
            this.term.write(`[${i+1}] ${chat.agent}: ${chat.message.substring(0, 50)}...\r\n`);
        });
    }

    loadSettings() {
        const keys = JSON.parse(localStorage.getItem('aiKeys') || '{}');
        Object.keys(AIAgents.agents).forEach(agent => {
            AIAgents.agents[agent].apiKey = keys[agent] || '';
            AIAgents.agents[agent].hasKey = !!keys[agent];
        });
    }

    write(text, className = '') {
        this.term.write(`<span class="${className}">${text}</span>\r\n`);
    }
}

// Initialize when page loads
window.addEventListener('DOMContentLoaded', () => {
    window.terminal = new AITerminal();
});