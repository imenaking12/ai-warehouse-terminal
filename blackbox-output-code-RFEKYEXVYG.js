const AIAgents = {
    agents: {
        gemini: {
            name: 'Gemini 1.5 Flash ✓ FREE',
            apiKey: '',
            hasKey: false,
            endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent',
            maxTokens: 2048
        },
        deepseek: {
            name: 'DeepSeek R1 ✓ FREE',
            apiKey: '',
            hasKey: false,
            endpoint: 'https://api.deepseek.com/v1/chat/completions',
            maxTokens: 4096
        }
    },

    async chat(agentName, message, terminal) {
        const agent = this.agents[agentName];
        if (!agent.hasKey) {
            terminal.write('❌ API key missing! Run "ai setup"', 'error');
            return;
        }

        terminal.write(`🐑 You: ${message}`, 'agent-active');
        terminal.write('🤖 AI typing');

        try {
            let response;
            
            if (agentName === 'gemini') {
                response = await fetch(`${agent.endpoint}?key=${agent.apiKey}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        contents: [{
                            parts: [{ text: message }]
                        }],
                        generationConfig: {
                            temperature: 0.7,
                            maxOutputTokens: agent.maxTokens
                        }
                    })
                });
            } else if (agentName === 'deepseek') {
                response = await fetch(agent.endpoint, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${agent.apiKey}`
                    },
                    body: JSON.stringify({
                        model: 'deepseek-chat',
                        messages: [{ role: 'user', content: message }],
                        max_tokens: agent.maxTokens,
                        temperature: 0.7
                    })
                });
            }

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            let aiResponse;

            if (agentName === 'gemini') {
                aiResponse = data.candidates[0].content.parts[0].text;
            } else {
                aiResponse = data.choices[0].message.content;
            }

            // Save to history
            this.saveHistory(agentName, message, aiResponse);
            
            terminal.term.write('\r\n');
            terminal.write(`🤖 ${agent.name}: ${aiResponse.replace(/\n/g, '\r\n')}`, 'success');
            document.getElementById('token-count').textContent = `${Math.floor(aiResponse.length/4)} tokens`;

        } catch (error) {
            terminal.write(`❌ Error: ${error.message}`, 'error');
            terminal.write('Check API key or try "ai setup"', 'error');
        }
    },

    saveHistory(agent, userMsg, aiMsg) {
        const history = JSON.parse(localStorage.getItem('aiHistory') || '[]');
        history.push({ agent, user: userMsg, ai: aiMsg, timestamp: new Date().toISOString() });
        localStorage.setItem('aiHistory', JSON.stringify(history.slice(-50))); // Keep last 50
    }
};